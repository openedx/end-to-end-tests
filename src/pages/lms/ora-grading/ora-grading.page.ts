import type { Locator, Page, Response } from '@playwright/test';

import {
  ORA_GRADING_SELECTORS,
  escapeRegExp,
  mfeMountPath,
  oraGradingPath,
  type AppConfig,
  type OraGradingBadgeStatus,
} from '../../../config';
import { OraReviewDialog, badgeStatus, isStaffGraderCall } from './review.dialog';

/**
 * The ORA staff grading MFE's submissions list for one ORA
 * (`{ORA_GRADING_MFE}/<ORA usage key>`), and the review modal it opens
 * ({@link OraReviewDialog}).
 *
 * Reached by URL, never through the page chrome (the header and footer are the
 * frontend-base shell's after the MFE's conversion). A row is found by the
 * learner's username, which the test itself registered; its status is read
 * from its badge's variant, never its localized text. Opening the review waits
 * for the submission fetch it causes, so a spec can read which submission came
 * up from the request as well as from the screen.
 */
export class OraGradingPage {
  private readonly s = ORA_GRADING_SELECTORS;
  readonly table: Locator;
  readonly rows: Locator;
  readonly viewAllButton: Locator;
  readonly viewSelectedButton: Locator;
  readonly review: OraReviewDialog;

  constructor(
    private readonly page: Page,
    private readonly config: AppConfig,
  ) {
    this.table = page.locator(this.s.submissionsTable);
    this.rows = this.table.locator(this.s.tableRow);
    this.viewAllButton = page.locator(this.s.viewAllButton);
    this.viewSelectedButton = page.locator(this.s.viewSelectedButton);
    this.review = new OraReviewDialog(page, config);
  }

  url(oraUsageKey: string): string {
    const mfe = this.config.mfeUrls.oraGrading;
    return `${new URL(mfe).origin}${oraGradingPath(oraUsageKey, mfeMountPath(mfe))}`;
  }

  /**
   * Opens one ORA's submissions list and waits for the MFE's `initialize`
   * request, returning its response, then for the list itself.
   */
  async goto(oraUsageKey: string): Promise<Response> {
    const [response] = await Promise.all([
      this.page.waitForResponse(isStaffGraderCall(this.config, 'GET', 'initialize')),
      this.page.goto(this.url(oraUsageKey)),
    ]);
    await this.table.waitFor();
    return response;
  }

  /** The list row of one learner's submission. */
  row(username: string): Locator {
    return this.rows.filter({
      has: this.page.locator('td', { hasText: new RegExp(`^${escapeRegExp(username)}$`) }),
    });
  }

  /** The status a row's badge shows, or `undefined` for a badge the MFE does not map. */
  async rowStatus(username: string): Promise<OraGradingBadgeStatus | undefined> {
    return badgeStatus(this.row(username).locator(this.s.statusBadge));
  }

  /** Ticks one row's selection checkbox. */
  async select(username: string): Promise<void> {
    await this.row(username).locator(this.s.rowCheckbox).check();
  }

  /**
   * "View selected responses": opens the review on the selected rows, waiting
   * for the first submission's fetch, which it returns.
   */
  async viewSelected(): Promise<Response> {
    return this.review.whileFetchingSubmission(() => this.viewSelectedButton.click());
  }

  /** "View all responses": opens the review on every row of the list. */
  async viewAll(): Promise<Response> {
    return this.review.whileFetchingSubmission(() => this.viewAllButton.click());
  }

  /** Opens the review on one learner's submission alone. */
  async openSubmission(username: string): Promise<Response> {
    await this.select(username);
    return this.viewSelected();
  }
}
