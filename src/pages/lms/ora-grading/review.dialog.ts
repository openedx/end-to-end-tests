import type { Locator, Page, Response } from '@playwright/test';

import {
  ORA_GRADING_SELECTORS,
  ORA_GRADING_STATUS_BY_BADGE,
  type AppConfig,
  type OraGradingBadgeStatus,
} from '../../../config';
import { waitForWrite } from '../../studio/wait-for-write';

/**
 * The grading status a `StatusBadge` stands for, read from its Paragon variant
 * class (see {@link ORA_GRADING_STATUS_BY_BADGE}).
 */
export async function badgeStatus(badge: Locator): Promise<OraGradingBadgeStatus | undefined> {
  const classes = ((await badge.getAttribute('class')) ?? '').split(/\s+/);
  for (const [variant, status] of Object.entries(ORA_GRADING_STATUS_BY_BADGE)) {
    if (classes.includes(variant)) return status;
  }
  return undefined;
}

/** A staff grader endpoint, under `/api/ora_staff_grader/`. */
type StaffGraderEndpoint =
  'initialize' | 'submission' | 'submission/lock' | 'submission/grade' | 'submission/batch/unlock';

/** Matches the MFE's call to one staff grader endpoint with one method. */
export function isStaffGraderCall(
  config: AppConfig,
  method: string,
  endpoint: StaffGraderEndpoint,
): (response: Response) => boolean {
  return (response) => {
    const url = new URL(response.url());
    return (
      response.request().method() === method &&
      url.origin === config.baseUrls.lms &&
      url.pathname === `/api/ora_staff_grader/${endpoint}`
    );
  };
}

/** What a grade sets: one option per criterion, plus any feedback. */
export interface OraGradeInput {
  /** The option to select, by criterion name (both from the ORA's OLX). */
  readonly options: Readonly<Record<string, string>>;
  /** Feedback per criterion, for the criteria that take it. */
  readonly criterionFeedback?: Readonly<Record<string, string>>;
  readonly overallFeedback?: string;
}

/**
 * The review modal of the ORA staff grading MFE: one submission at a time out
 * of the ones the list opened it on, with its response, its rubric and the
 * grading actions.
 *
 * Every action waits for the staff grader request it must cause and returns
 * its response: the lock claim or release, the grade, the next submission's
 * fetch, the batch unlock on close. The confirmation dialogs the MFE puts in
 * front of some of them (stop grading, override, close while grading) are
 * confirmed by their primary button, never by their localized label.
 */
export class OraReviewDialog {
  private readonly s = ORA_GRADING_SELECTORS;
  readonly root: Locator;
  readonly closeButton: Locator;
  readonly actions: Locator;
  readonly user: Locator;
  readonly statusBadge: Locator;
  readonly gradingButton: Locator;
  readonly rubricToggle: Locator;
  readonly previousButton: Locator;
  readonly nextButton: Locator;
  readonly responseText: Locator;
  readonly rubric: Locator;
  readonly overallFeedback: Locator;
  readonly submitGradeButton: Locator;
  readonly confirmDialog: Locator;

  constructor(
    private readonly page: Page,
    private readonly config: AppConfig,
  ) {
    this.root = page.locator(this.s.reviewModal);
    this.closeButton = this.root.locator(this.s.reviewClose);
    this.actions = this.root.locator(this.s.reviewActions);
    this.user = this.actions.locator(this.s.reviewUser);
    this.statusBadge = this.actions.locator(this.s.reviewStatus);
    this.gradingButton = this.actions.locator(this.s.gradingButton);
    this.rubricToggle = this.actions.locator(this.s.rubricToggle);
    this.previousButton = this.actions.locator(this.s.previousButton);
    this.nextButton = this.actions.locator(this.s.nextButton);
    this.responseText = this.root.locator(this.s.responseText);
    this.rubric = this.root.locator(this.s.rubric);
    this.overallFeedback = this.rubric.locator(this.s.overallFeedback);
    this.submitGradeButton = this.rubric.locator(this.s.submitGradeButton);
    this.confirmDialog = page.locator(this.s.confirmDialog);
  }

  /** One rubric option, by criterion and option name. */
  criterionOption(criterion: string, option: string): Locator {
    return this.rubric.locator(this.s.criterionOption(criterion, option));
  }

  /** One criterion's feedback box. */
  criterionFeedback(criterion: string): Locator {
    return this.rubric.locator(this.s.criterionFeedback(criterion));
  }

  /** The status the review header's badge shows. */
  async status(): Promise<OraGradingBadgeStatus | undefined> {
    return badgeStatus(this.statusBadge);
  }

  /**
   * Runs `action` and waits for the submission fetch it causes (`GET
   * submission`), returning it. The fetched submission is the request's
   * `submissionUUID` parameter.
   */
  async whileFetchingSubmission(action: () => Promise<unknown>): Promise<Response> {
    const [response] = await Promise.all([
      this.page.waitForResponse(isStaffGraderCall(this.config, 'GET', 'submission')),
      action(),
    ]);
    return response;
  }

  /** "Load next submission". */
  async next(): Promise<Response> {
    return this.whileFetchingSubmission(() => this.nextButton.click());
  }

  /** "Load previous submission". */
  async previous(): Promise<Response> {
    return this.whileFetchingSubmission(() => this.previousButton.click());
  }

  /** "Start grading": claims the submission's lock (`POST submission/lock`). */
  async startGrading(): Promise<Response> {
    return waitForWrite(
      this.page,
      { predicate: isStaffGraderCall(this.config, 'POST', 'submission/lock') },
      () => this.gradingButton.click(),
    );
  }

  /**
   * "Override grade" on a graded submission: confirms the MFE's warning, which
   * claims the lock (`POST submission/lock`).
   */
  async overrideGrade(): Promise<Response> {
    await this.gradingButton.click();
    return waitForWrite(
      this.page,
      { predicate: isStaffGraderCall(this.config, 'POST', 'submission/lock') },
      () => this.confirm(),
    );
  }

  /**
   * "Stop grading": confirms the MFE's warning, which drops the draft and
   * releases the lock (`DELETE submission/lock`).
   */
  async stopGrading(): Promise<Response> {
    await this.gradingButton.click();
    return waitForWrite(
      this.page,
      { predicate: isStaffGraderCall(this.config, 'DELETE', 'submission/lock') },
      () => this.confirm(),
    );
  }

  /** Fills the rubric with `grade`; the submission must be in progress. */
  async fillGrade(grade: OraGradeInput): Promise<void> {
    for (const [criterion, option] of Object.entries(grade.options)) {
      await this.criterionOption(criterion, option).check();
    }
    for (const [criterion, feedback] of Object.entries(grade.criterionFeedback ?? {})) {
      await this.criterionFeedback(criterion).fill(feedback);
    }
    if (grade.overallFeedback !== undefined) {
      await this.overallFeedback.fill(grade.overallFeedback);
    }
  }

  /** "Submit grade" (`POST submission/grade`), which also releases the lock. */
  async submitGrade(): Promise<Response> {
    return waitForWrite(
      this.page,
      { predicate: isStaffGraderCall(this.config, 'POST', 'submission/grade') },
      () => this.submitGradeButton.click(),
    );
  }

  /** Fills the rubric and submits it. */
  async grade(grade: OraGradeInput): Promise<Response> {
    await this.fillGrade(grade);
    return this.submitGrade();
  }

  /**
   * Closes the review with nothing in progress. The MFE releases any lock the
   * user holds on the reviewed submissions (`POST submission/batch/unlock`) and
   * reloads the list, whose `initialize` this waits for too.
   */
  async close(): Promise<Response> {
    return this.closeVia(() => this.closeButton.click());
  }

  /**
   * Closes the review while a grade is in progress: confirms the MFE's warning
   * that the draft is lost, then waits as {@link close} does.
   */
  async closeDiscardingGrade(): Promise<Response> {
    await this.closeButton.click();
    return this.closeVia(() => this.confirm());
  }

  private async closeVia(action: () => Promise<void>): Promise<Response> {
    const [unlock] = await Promise.all([
      this.page.waitForResponse(isStaffGraderCall(this.config, 'POST', 'submission/batch/unlock')),
      this.page.waitForResponse(isStaffGraderCall(this.config, 'GET', 'initialize')),
      action(),
    ]);
    await this.root.waitFor({ state: 'hidden' });
    return unlock;
  }

  /** Confirms the open confirmation dialog by its primary button. */
  private async confirm(): Promise<void> {
    await this.confirmDialog.locator(this.s.confirmButton).click();
  }
}
