import { expect, test } from '../../../src/fixtures';
import { TIMEOUTS } from '../../../src/config';
import { staffAssessOra } from '../../../src/api';
import { checkA11y } from '../../../src/a11y';
import { ORA_GRADING_TAGS } from './helpers';

/**
 * The ORA staff grading MFE's submissions list and review modal, before any
 * grading: the list a staff member lands on from an ORA's usage key, opening a
 * learner's submission, and stepping through several.
 *
 * Rows and the review header are matched by the learners' usernames, which the
 * test registered, and a submission's grading status by its badge's variant,
 * never by copy. Which submission the review opened is read from the request
 * the MFE makes for it (`GET submission?submissionUUID=…`) as well as from the
 * header. The page chrome (course title, Help link) is not read at all: the
 * frontend-base shell replaces it.
 */
test.describe(
  'ORA staff grading: submissions',
  { tag: ['@regression', ...ORA_GRADING_TAGS] },
  () => {
    test.describe.configure({ timeout: TIMEOUTS.contentTest });

    test("lists every learner's submission with its grading status", async ({
      page,
      config,
      oraSubmissions,
      oraGradingPage,
      studioAuthorSession,
    }) => {
      void studioAuthorSession;
      const { ora, submitters } = await oraSubmissions(2);
      const [ungraded, graded] = [submitters[0]!, submitters[1]!];
      await staffAssessOra(
        page.request,
        config,
        ora.courseKey,
        ora.oraUsageKey,
        graded.submissionUUID,
      );

      const init = await oraGradingPage.goto(ora.oraUsageKey);
      expect(init.status()).toBe(200);

      await expect(oraGradingPage.rows).toHaveCount(submitters.length);
      for (const { identity } of submitters) {
        await expect(oraGradingPage.row(identity.username)).toHaveCount(1);
      }
      await expect
        .poll(() => oraGradingPage.rowStatus(ungraded.identity.username))
        .toBe('ungraded');
      await expect.poll(() => oraGradingPage.rowStatus(graded.identity.username)).toBe('graded');
      // `ORA-001`: the icon link beside the ORA's name is unnamed. `link-name` is
      // baselined on this scan only.
      await checkA11y(page, {
        label: 'ora-grading-list',
        include: 'main',
        additionalBaseline: ['link-name'],
      });
    });

    test("opens a learner's submission and shows the response", async ({
      page,
      oraSubmissions,
      oraGradingPage,
      studioAuthorSession,
    }) => {
      void studioAuthorSession;
      const { ora, submitters } = await oraSubmissions(1);
      const learner = submitters[0]!;

      await oraGradingPage.goto(ora.oraUsageKey);
      const fetched = await oraGradingPage.openSubmission(learner.identity.username);
      expect(fetched.status()).toBe(200);
      expect(new URL(fetched.url()).searchParams.get('submissionUUID')).toBe(
        learner.submissionUUID,
      );

      const { review } = oraGradingPage;
      await expect(review.root).toBeVisible();
      await expect(review.user).toHaveText(learner.identity.username);
      await expect.poll(() => review.status()).toBe('ungraded');
      await expect(review.responseText).toContainText(learner.response);
      // Nothing is locked until grading starts, and the rubric is hidden.
      await expect(review.gradingButton).toBeEnabled();
      await expect(review.rubric).toBeHidden();
      await checkA11y(page, { label: 'ora-grading-review', include: '.review-modal' });

      await review.close();
      await expect(review.root).toBeHidden();
    });

    test('steps through the selected submissions with next and previous', async ({
      oraSubmissions,
      oraGradingPage,
      studioAuthorSession,
    }) => {
      void studioAuthorSession;
      const { ora, submitters } = await oraSubmissions(3);
      const usernameOf = new Map(
        submitters.map((submitter) => [submitter.submissionUUID, submitter.identity.username]),
      );
      const fetchedUuid = (response: { url: () => string }) =>
        new URL(response.url()).searchParams.get('submissionUUID') ?? '';

      await oraGradingPage.goto(ora.oraUsageKey);
      for (const { identity } of submitters) {
        await oraGradingPage.select(identity.username);
      }
      const { review } = oraGradingPage;
      const seen = [fetchedUuid(await oraGradingPage.viewSelected())];
      await expect(review.user).toHaveText(usernameOf.get(seen[0]!) ?? seen[0]!);
      await expect(review.previousButton).toBeDisabled();

      // Forward through the selection: each step loads another of the three.
      for (let step = 1; step < submitters.length; step += 1) {
        await expect(review.nextButton).toBeEnabled();
        const uuid = fetchedUuid(await review.next());
        seen.push(uuid);
        await expect(review.user).toHaveText(usernameOf.get(uuid) ?? uuid);
      }
      expect([...seen].sort()).toEqual([...usernameOf.keys()].sort());
      await expect(review.nextButton).toBeDisabled();

      // And back: previous loads the one before.
      const back = fetchedUuid(await review.previous());
      expect(back).toBe(seen[seen.length - 2]);
      await expect(review.user).toHaveText(usernameOf.get(back) ?? back);
      await expect(review.nextButton).toBeEnabled();
    });
  },
);
