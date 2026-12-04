import { expect, test } from '../../../src/fixtures';
import { TIMEOUTS } from '../../../src/config';
import { ORA_POINTS_POSSIBLE, fetchOraSubmissionStatus, staffAssessOra } from '../../../src/api';
import { checkA11y } from '../../../src/a11y';
import { testId } from '../../../src/reporting';
import { ORA_GRADING_TAGS, learnerOraScore } from './helpers';

/**
 * Grading in the ORA staff grading MFE: course staff open a learner's
 * submission, take the grading lock, fill the rubric and submit it, or
 * override a grade the submission already has.
 *
 * The UI drives; the platform decides. The staff grader's `submission/status`
 * is the record of what was graded (options, feedback, score, lock), and the
 * learner's own progress is the learner-side reading of the score. The MFE's
 * rendering is asserted only where it is the case — the rubric becoming
 * editable, the submission's badge — and structurally: the option radios'
 * `name`/`value` are the ORA's own criterion and option names, and a badge is
 * read by its variant.
 *
 * The ORA is the content course's default rubric: "Ideas" (Poor 0 / Fair 3 /
 * Good 5, with optional feedback) and "Content" (Poor 0 / Fair 1 / Good 3 /
 * Excellent 5, no feedback).
 */
test.describe('ORA staff grading', { tag: ['@regression', ...ORA_GRADING_TAGS] }, () => {
  test.describe.configure({ timeout: TIMEOUTS.contentTest });

  test(
    'grades a submission from the rubric, and the learner gets the grade',
    { annotation: testId('TC-00221') },
    async ({ page, config, oraSubmissions, oraGradingPage, studioAuthorSession }) => {
      void studioAuthorSession;
      const { ora, submitters } = await oraSubmissions(1);
      const learner = submitters[0]!;
      const grade = {
        options: { Ideas: 'Good', Content: 'Good' },
        criterionFeedback: { Ideas: `Ideas feedback for ${learner.identity.username}` },
        overallFeedback: `Overall feedback for ${learner.identity.username}`,
      };
      const status = () =>
        fetchOraSubmissionStatus(page.request, config, ora.oraUsageKey, learner.submissionUUID);

      await oraGradingPage.goto(ora.oraUsageKey);
      await oraGradingPage.openSubmission(learner.identity.username);
      const { review } = oraGradingPage;
      // Before grading starts the rubric is hidden; shown, it offers nothing
      // to choose.
      await review.rubricToggle.click();
      await expect(review.rubric).toBeVisible();
      await expect(review.criterionOption('Ideas', 'Good')).toHaveCount(0);

      // Start grading: the submission is locked to this grader, and the rubric
      // becomes editable.
      const lock = await review.startGrading();
      expect(lock.status()).toBe(200);
      expect((await status()).lockStatus).toBe('in-progress');
      await expect(review.criterionOption('Ideas', 'Good')).toBeEnabled();
      await expect(review.criterionFeedback('Ideas')).toBeEditable();
      await expect(review.overallFeedback).toBeEditable();
      await checkA11y(page, { label: 'ora-grading-rubric', include: '.review-modal' });

      const submitted = await review.grade(grade);
      expect(submitted.status()).toBe(200);

      // The platform's record: graded, with what the grader chose and wrote,
      // and the lock released.
      const graded = await status();
      expect(graded.gradeStatus).toBe('graded');
      expect(graded.lockStatus).toBe('unlocked');
      expect(graded.gradeData.score).toEqual({
        pointsEarned: 8,
        pointsPossible: ORA_POINTS_POSSIBLE,
      });
      expect(graded.gradeData.overallFeedback).toBe(grade.overallFeedback);
      expect(
        Object.fromEntries(
          (graded.gradeData.criteria ?? []).map((c) => [c.name, c.selectedOption]),
        ),
      ).toEqual(grade.options);
      expect(graded.gradeData.criteria?.find((c) => c.name === 'Ideas')?.feedback).toBe(
        grade.criterionFeedback.Ideas,
      );

      // The MFE shows it graded, in the review and, once closed, in the list.
      await expect.poll(() => review.status()).toBe('graded');
      await review.close();
      await expect.poll(() => oraGradingPage.rowStatus(learner.identity.username)).toBe('graded');

      // The learner's own progress carries the score.
      const score = await learnerOraScore(
        learner.request,
        config,
        ora.courseKey,
        ora.sequentialId,
        8,
        TIMEOUTS.contentPublish,
      );
      expect(score).toEqual({ earned: 8, possible: ORA_POINTS_POSSIBLE });
    },
  );

  test('overrides the grade of a graded submission', async ({
    page,
    config,
    oraSubmissions,
    oraGradingPage,
    studioAuthorSession,
  }) => {
    void studioAuthorSession;
    const { ora, submitters } = await oraSubmissions(1);
    const learner = submitters[0]!;
    // Graded already, with full marks, through the block's own handler.
    await staffAssessOra(
      page.request,
      config,
      ora.courseKey,
      ora.oraUsageKey,
      learner.submissionUUID,
    );
    const status = () =>
      fetchOraSubmissionStatus(page.request, config, ora.oraUsageKey, learner.submissionUUID);

    await oraGradingPage.goto(ora.oraUsageKey);
    await expect.poll(() => oraGradingPage.rowStatus(learner.identity.username)).toBe('graded');
    await oraGradingPage.openSubmission(learner.identity.username);
    const { review } = oraGradingPage;
    await expect.poll(() => review.status()).toBe('graded');

    // Override: the MFE warns first; confirming takes the lock and opens the
    // rubric for editing.
    const lock = await review.overrideGrade();
    expect(lock.status()).toBe(200);
    expect((await status()).lockStatus).toBe('in-progress');
    await expect(review.criterionOption('Ideas', 'Fair')).toBeEnabled();

    const submitted = await review.grade({ options: { Ideas: 'Fair', Content: 'Fair' } });
    expect(submitted.status()).toBe(200);

    const overridden = await status();
    expect(overridden.gradeStatus).toBe('graded');
    expect(overridden.lockStatus).toBe('unlocked');
    expect(overridden.gradeData.score).toEqual({
      pointsEarned: 4,
      pointsPossible: ORA_POINTS_POSSIBLE,
    });

    const score = await learnerOraScore(
      learner.request,
      config,
      ora.courseKey,
      ora.sequentialId,
      4,
      TIMEOUTS.contentPublish,
    );
    expect(score).toEqual({ earned: 4, possible: ORA_POINTS_POSSIBLE });
  });
});
