import type { APIRequestContext } from '@playwright/test';

import type { AppConfig } from '../config';
import { ApiError } from './errors';
import { lmsGet, lmsWrite } from './lms-json';
import { createXBlock, publishXBlock, updateXBlock } from './xblock';

/**
 * Open Response Assessments (edx-ora2) as the notification cases drive them: a
 * staff-graded ORA in a unit, a learner's submission through the block's own
 * handlers, and a staff grade through its `staff_assess` handler — the two
 * events behind `ora_staff_notifications` (to course staff) and
 * `ora_grade_assigned` (to the learner). Measured on ora2 7.1.1; no MFE is
 * involved, so the grading MFE's enablement is irrelevant here.
 */

/**
 * The default rubric of a new ORA: "Ideas" (Poor 0 / Fair 3 / Good 5) and
 * "Content" (Poor / Fair / Good / Excellent), ten points in all. These option
 * names are the block's own OLX, not platform copy.
 */
const ORA_FULL_MARKS: Readonly<Record<string, string>> = {
  Ideas: 'Good',
  Content: 'Excellent',
};
export const ORA_POINTS_POSSIBLE = 10;

/**
 * Adds an ORA to a unit whose only assessment step is a required staff
 * assessment, and publishes the unit. Returns the ORA's usage key.
 */
export async function authorStaffGradedOra(
  request: APIRequestContext,
  config: AppConfig,
  unitUsageKey: string,
  displayName: string,
): Promise<string> {
  const usageKey = await createXBlock(request, config, {
    parentLocator: unitUsageKey,
    category: 'openassessment',
    displayName,
  });
  await updateXBlock(request, config, usageKey, {
    fields: {
      rubric_assessments: [{ name: 'staff-assessment', required: true, start: null, due: null }],
    },
  });
  await publishXBlock(request, config, unitUsageKey);
  return usageKey;
}

const handlerUrl = (config: AppConfig, courseKey: string, usageKey: string, handler: string) =>
  `${config.baseUrls.lms}/courses/${courseKey}/xblock/${usageKey}/handler/${handler}`;

/** Saves and submits a learner's text response, as the ORA's Submit does. */
export async function submitOraResponse(
  request: APIRequestContext,
  config: AppConfig,
  courseKey: string,
  usageKey: string,
  text: string,
): Promise<void> {
  const data = { submission: [text] };
  await lmsWrite(
    request,
    config,
    'POST',
    handlerUrl(config, courseKey, usageKey, 'save_submission'),
    `Saving an ORA response in ${usageKey}`,
    { data },
  );
  const url = handlerUrl(config, courseKey, usageKey, 'submit');
  const result = await lmsWrite<readonly unknown[]>(
    request,
    config,
    'POST',
    url,
    `Submitting an ORA response in ${usageKey}`,
    { data },
  );
  // `[true, <status>, <attempt>]` on success; `[false, <error code>, <message>]` otherwise.
  if (result[0] !== true) {
    throw new ApiError(`The ORA refused the submission: ${JSON.stringify(result)}.`, {
      status: 200,
      url,
      body: JSON.stringify(result),
    });
  }
}

/** A staff grade's points, as the staff grader reports them. */
export interface OraScore {
  readonly pointsEarned: number;
  readonly pointsPossible: number;
}

/**
 * A submission's lock, **as the caller sees it**: `in-progress` is a lock the
 * caller holds, `locked` one another staff member holds.
 */
export type OraLockStatus = 'unlocked' | 'locked' | 'in-progress';

/** Whether a submission has a staff grade. */
export type OraGradeStatus = 'graded' | 'ungraded';

/** One submission as the staff grader lists it. */
export interface OraSubmission {
  readonly submissionUUID: string;
  readonly username: string;
  readonly gradeStatus: OraGradeStatus;
  readonly lockStatus: OraLockStatus;
  /** `null` until graded. */
  readonly score: OraScore | null;
}

const staffGraderUrl = (config: AppConfig, path: string, params: Record<string, string>) =>
  `${config.baseUrls.lms}/api/ora_staff_grader/${path}?${new URLSearchParams(params).toString()}`;

/** The staff grader's `initialize` answer, as much of it as the suite reads. */
export interface OraGradingInit {
  readonly submissions: Readonly<Record<string, OraSubmission>>;
  /**
   * Whether the platform lets the grading MFE grade this ORA: the course waffle
   * flag `openresponseassessment.enhanced_staff_grader`, and not a team ORA.
   * Without it the legacy MFE runs in a read-only demo mode.
   */
  readonly isEnabled: boolean;
}

/**
 * The staff grader's `initialize` for one ORA, as course staff read it. A
 * learner is answered 500, not 403 (`NOTIF-002`,
 * https://github.com/openedx/edx-ora2/issues/2460).
 */
export async function fetchOraGradingInit(
  request: APIRequestContext,
  config: AppConfig,
  usageKey: string,
): Promise<OraGradingInit> {
  return lmsGet<OraGradingInit>(
    request,
    staffGraderUrl(config, 'initialize', { oraLocation: usageKey }),
    `Initializing the staff grader for ${usageKey}`,
  );
}

/** The ORA's submissions as course staff see them, for the uuid a grade needs. */
export async function listOraSubmissions(
  request: APIRequestContext,
  config: AppConfig,
  usageKey: string,
): Promise<readonly OraSubmission[]> {
  return Object.values((await fetchOraGradingInit(request, config, usageKey)).submissions);
}

/** One criterion of a staff grade, as the staff grader reports it. */
export interface OraGradedCriterion {
  readonly name: string;
  readonly selectedOption: string;
  readonly points: number;
  readonly feedback: string;
}

/** A submission's grade and lock, as the caller sees them (`submission/status`). */
export interface OraSubmissionStatus {
  readonly gradeStatus: OraGradeStatus;
  readonly lockStatus: OraLockStatus;
  /** Empty until graded. */
  readonly gradeData: {
    readonly score?: OraScore | null;
    readonly overallFeedback?: string;
    readonly criteria?: readonly OraGradedCriterion[];
  };
}

/** Reads one submission's grade and lock status as course staff. */
export async function fetchOraSubmissionStatus(
  request: APIRequestContext,
  config: AppConfig,
  usageKey: string,
  submissionUUID: string,
): Promise<OraSubmissionStatus> {
  return lmsGet<OraSubmissionStatus>(
    request,
    staffGraderUrl(config, 'submission/status', { oraLocation: usageKey, submissionUUID }),
    `Reading the grading status of ${submissionUUID} in ${usageKey}`,
  );
}

/**
 * Claims a submission's grading lock as course staff (`POST submission/lock`),
 * returning the lock status the platform answers with. A lock another staff
 * member holds is a 409, raised as an {@link ApiError}.
 */
export async function claimOraSubmissionLock(
  request: APIRequestContext,
  config: AppConfig,
  usageKey: string,
  submissionUUID: string,
): Promise<OraLockStatus> {
  const body = await lmsWrite<{ readonly lockStatus: OraLockStatus }>(
    request,
    config,
    'POST',
    staffGraderUrl(config, 'submission/lock', { oraLocation: usageKey, submissionUUID }),
    `Claiming the grading lock on ${submissionUUID} in ${usageKey}`,
  );
  return body.lockStatus;
}

/** Releases a grading lock the caller holds (`DELETE submission/lock`). */
export async function releaseOraSubmissionLock(
  request: APIRequestContext,
  config: AppConfig,
  usageKey: string,
  submissionUUID: string,
): Promise<OraLockStatus> {
  const body = await lmsWrite<{ readonly lockStatus: OraLockStatus }>(
    request,
    config,
    'DELETE',
    staffGraderUrl(config, 'submission/lock', { oraLocation: usageKey, submissionUUID }),
    `Releasing the grading lock on ${submissionUUID} in ${usageKey}`,
  );
  return body.lockStatus;
}

/** Grades one submission as staff (a full grade), through the block's `staff_assess` handler. */
export async function staffAssessOra(
  request: APIRequestContext,
  config: AppConfig,
  courseKey: string,
  usageKey: string,
  submissionUUID: string,
  optionsSelected: Readonly<Record<string, string>> = ORA_FULL_MARKS,
): Promise<void> {
  const url = handlerUrl(config, courseKey, usageKey, 'staff_assess');
  const result = await lmsWrite<{ readonly success: boolean; readonly msg: string }>(
    request,
    config,
    'POST',
    url,
    `Staff-grading ${submissionUUID} in ${usageKey}`,
    {
      data: {
        submission_uuid: submissionUUID,
        options_selected: optionsSelected,
        criterion_feedback: {},
        overall_feedback: '',
        assess_type: 'full-grade',
      },
    },
  );
  if (!result.success) {
    throw new ApiError(`The ORA refused the staff grade: ${result.msg}`, {
      status: 200,
      url,
      body: JSON.stringify(result),
    });
  }
}
