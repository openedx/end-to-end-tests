import { expect, test } from '../../../src/fixtures';
import { TIMEOUTS } from '../../../src/config';
import { ApiError, claimOraSubmissionLock, fetchOraSubmissionStatus } from '../../../src/api';
import { ORA_GRADING_TAGS } from './helpers';

/**
 * The grading lock in the ORA staff grading MFE: starting to grade a
 * submission locks it to the grader, and giving up — "Stop grading", or
 * closing the review with a grade in progress — releases it without grading.
 * A submission another staff member is grading shows as locked and offers no
 * way to grade it.
 *
 * The lock is read from the staff grader's `submission/status`, which reports
 * it as the caller sees it: `in-progress` for the caller's own lock, `locked`
 * for someone else's. The second grader is a separate course staff account on
 * its own browser context.
 */
test.describe('ORA staff grading: locks', { tag: ['@regression', ...ORA_GRADING_TAGS] }, () => {
  test.describe.configure({ timeout: TIMEOUTS.contentTest });

  test('stopping grading releases the lock without grading', async ({
    page,
    config,
    oraSubmissions,
    oraGradingPage,
    studioAuthorSession,
  }) => {
    void studioAuthorSession;
    const { ora, submitters } = await oraSubmissions(1);
    const learner = submitters[0]!;
    const status = () =>
      fetchOraSubmissionStatus(page.request, config, ora.oraUsageKey, learner.submissionUUID);

    await oraGradingPage.goto(ora.oraUsageKey);
    await oraGradingPage.openSubmission(learner.identity.username);
    const { review } = oraGradingPage;
    await review.startGrading();
    expect((await status()).lockStatus).toBe('in-progress');
    await expect.poll(() => review.status()).toBe('in-progress');
    await review.fillGrade({ options: { Ideas: 'Good', Content: 'Good' } });

    const released = await review.stopGrading();
    expect(released.status()).toBe(200);

    const after = await status();
    expect(after.lockStatus).toBe('unlocked');
    expect(after.gradeStatus).toBe('ungraded');
    await expect.poll(() => review.status()).toBe('ungraded');
    // The rubric is back to read-only: no options to choose.
    await expect(review.rubric).toBeVisible();
    await expect(review.criterionOption('Ideas', 'Good')).toHaveCount(0);
  });

  test('closing the review while grading releases the lock without grading', async ({
    page,
    config,
    oraSubmissions,
    oraGradingPage,
    studioAuthorSession,
  }) => {
    void studioAuthorSession;
    const { ora, submitters } = await oraSubmissions(1);
    const learner = submitters[0]!;
    const status = () =>
      fetchOraSubmissionStatus(page.request, config, ora.oraUsageKey, learner.submissionUUID);

    await oraGradingPage.goto(ora.oraUsageKey);
    await oraGradingPage.openSubmission(learner.identity.username);
    const { review } = oraGradingPage;
    await review.startGrading();
    expect((await status()).lockStatus).toBe('in-progress');
    await review.fillGrade({ options: { Ideas: 'Fair' } });

    // The MFE warns that the grade in progress is lost; confirming closes the
    // review and releases the locks of the submissions it was opened on.
    const unlocked = await review.closeDiscardingGrade();
    expect(unlocked.status()).toBe(200);

    const after = await status();
    expect(after.lockStatus).toBe('unlocked');
    expect(after.gradeStatus).toBe('ungraded');
    await expect.poll(() => oraGradingPage.rowStatus(learner.identity.username)).toBe('ungraded');
  });

  test('a submission another staff member is grading shows as locked and cannot be graded', async ({
    page,
    config,
    oraSubmissions,
    oraGradingPage,
    oraSecondGrader,
    studioAuthorSession,
  }) => {
    void studioAuthorSession;
    const { ora, submitters } = await oraSubmissions(1);
    const learner = submitters[0]!;

    // The other grader starts grading in their own browser.
    const other = oraSecondGrader.gradingPage;
    await other.goto(ora.oraUsageKey);
    await other.openSubmission(learner.identity.username);
    const taken = await other.review.startGrading();
    expect(taken.status()).toBe(200);
    expect(
      (
        await fetchOraSubmissionStatus(
          oraSecondGrader.member.request,
          config,
          ora.oraUsageKey,
          learner.submissionUUID,
        )
      ).lockStatus,
    ).toBe('in-progress');

    // To this grader it is someone else's lock.
    expect(
      (
        await fetchOraSubmissionStatus(
          page.request,
          config,
          ora.oraUsageKey,
          learner.submissionUUID,
        )
      ).lockStatus,
    ).toBe('locked');
    await oraGradingPage.goto(ora.oraUsageKey);
    await expect.poll(() => oraGradingPage.rowStatus(learner.identity.username)).toBe('locked');
    await oraGradingPage.openSubmission(learner.identity.username);
    const { review } = oraGradingPage;
    await expect.poll(() => review.status()).toBe('locked');
    await expect(review.responseText).toContainText(learner.response);
    // No way to start grading it, and the platform refuses the lock outright.
    await expect(review.gradingButton).toHaveCount(0);
    const refused = await claimOraSubmissionLock(
      page.request,
      config,
      ora.oraUsageKey,
      learner.submissionUUID,
    ).then(
      () => undefined,
      (error: unknown) => error,
    );
    expect(refused).toBeInstanceOf(ApiError);
    expect((refused as ApiError).status).toBe(409);
  });
});
