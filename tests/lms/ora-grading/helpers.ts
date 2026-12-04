import type { APIRequestContext } from '@playwright/test';

import type { CourseProgress } from '../../../src/api';
import type { AppConfig } from '../../../src/config';
import { waitForLearnerProgress } from '../../../src/steps';

/**
 * Every ORA staff grading spec runs in the `studio-author` project: the worker
 * author builds the ORA in the content course and, as the course's staff, is
 * the grader. Gated on `ora-grading` (the MFE is deployed and may grade), on
 * `ora`, which it requires, and on `studio`, which the worker author needs;
 * `@mfe-ora-grading` filters the suite to this MFE. Specs add their tier.
 */
export const ORA_GRADING_TAGS: string[] = [
  '@studio',
  '@author',
  '@ora',
  '@ora-grading',
  '@mfe-ora-grading',
];

/** An ORA's score in its subsection, on a learner's progress. */
function oraScoreIn(
  progress: CourseProgress,
  sequentialId: string,
): { readonly earned: number; readonly possible: number } | undefined {
  return progress.subsections.find((subsection) => subsection.block_key === sequentialId)
    ?.problem_scores[0];
}

/**
 * The learner-side reading of an ORA grade: the ORA's score in its subsection
 * on the learner's own progress (`problem_scores`; the subsection holds the ORA
 * alone), polled until it reads `earned` points. Grades are recalculated on a
 * task after the staff grade, and the subsection is listed only once the block
 * structure has been rebuilt after the ORA's publish, so this polls under
 * `timeoutMs`. Returns the last score read, for the spec to assert.
 */
export async function learnerOraScore(
  learner: APIRequestContext,
  config: AppConfig,
  courseKey: string,
  sequentialId: string,
  earned: number,
  timeoutMs: number,
): Promise<{ readonly earned: number; readonly possible: number } | undefined> {
  const outcome = await waitForLearnerProgress(
    learner,
    config,
    courseKey,
    (progress) => oraScoreIn(progress, sequentialId)?.earned === earned,
    timeoutMs,
  );
  return oraScoreIn(outcome.last, sequentialId);
}
