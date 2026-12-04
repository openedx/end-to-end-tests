import { expect, test } from '../../../src/fixtures';
import { TIMEOUTS } from '../../../src/config';
import {
  availableComponentTypes,
  fetchContainer,
  fetchXBlock,
  updateAdvancedSettings,
} from '../../../src/api';
import { buildUnit } from './component-helpers';
import { authorProblemOlx, rawOnlyOlx, runSuffix, singleSelectOlx } from './editor-helpers';

/**
 * The problem editor in depth, on a course unit: the course's default settings
 * a new problem starts from (and follows when they change), answer feedback and
 * hints, the settings cards, the advanced (OLX) editor, a problem only the
 * advanced editor can show, and a save with no correct answer.
 *
 * The editor drives every change; the saved block (`GET /xblock/<problem>`)
 * decides what was kept, and reopening the editor shows that the editor reads
 * it back. Problems are authored through the API from the test's own OLX.
 */
test.describe(
  'Studio problem editor',
  { tag: ['@regression', '@studio', '@author', '@mfe-authoring'] },
  () => {
    test.describe.configure({ timeout: TIMEOUTS.contentTest });

    test("a new problem starts from the course's default attempts and show-answer, and follows a change to them", async ({
      page,
      config,
      authoringCourse,
      studioAuthorSession,
      studioUnitPage,
      studioProblemEditor,
    }, testInfo) => {
      void studioAuthorSession;
      const request = page.request;
      const { courseKey } = authoringCourse;
      const suffix = runSuffix(testInfo);
      // Course-level defaults, so this case takes a course of its own.
      await updateAdvancedSettings(request, config, courseKey, {
        max_attempts: 5,
        showanswer: 'attempted',
      });
      const unitKey = await buildUnit(request, config, courseKey, { label: `defaults ${suffix}` });
      const tile = availableComponentTypes(await fetchContainer(request, config, unitKey)).indexOf(
        'problem',
      );

      // A new problem from the tile: its Show Answer card shows `showAnswer` (the
      // course default), and it is saved untouched apart from its content.
      const addAndSave = async (label: string, showAnswer: string) => {
        const usageKey = await studioUnitPage.addComponentFromTile(tile);
        await studioProblemEditor.chooseType('multiplechoiceresponse');
        await studioProblemEditor.openAllSettings();
        await expect(studioProblemEditor.showAnswerSelect).toHaveValue(showAnswer);
        await studioProblemEditor.setQuestion(`E2E ${label} ${suffix}`);
        await studioProblemEditor.setAnswer('A', `E2E right ${suffix}`, 'rich');
        await studioProblemEditor.markCorrect('A');
        expect((await studioProblemEditor.saveAndClose()).ok()).toBe(true);
        return usageKey;
      };

      await studioUnitPage.goto(unitKey);
      const first = await addAndSave('first', 'attempted');
      // The editor saved both course defaults with the block.
      const firstSaved = (await fetchXBlock(request, config, first)).metadata;
      expect(firstSaved['max_attempts']).toBe(5);
      expect(firstSaved['showanswer']).toBe('attempted');

      // The defaults change behind the page's back; the next new problem, added
      // without leaving the page, starts from the new ones.
      await updateAdvancedSettings(request, config, courseKey, {
        max_attempts: 7,
        showanswer: 'always',
      });
      const second = await addAndSave('second', 'always');
      const secondSaved = (await fetchXBlock(request, config, second)).metadata;
      expect(secondSaved['max_attempts']).toBe(7);
      expect(secondSaved['showanswer']).toBe('always');
    });

    test('answer feedback, a hint and a removed answer survive save and reopen', async ({
      page,
      config,
      contentCourse,
      studioAuthorSession,
      studioUnitPage,
      studioProblemEditor,
    }, testInfo) => {
      void studioAuthorSession;
      const request = page.request;
      const suffix = runSuffix(testInfo);
      const unitKey = await buildUnit(request, config, contentCourse.courseKey, {
        label: `feedback ${suffix}`,
      });
      const choices = [`E2E keep A ${suffix}`, `E2E keep B ${suffix}`, `E2E drop C ${suffix}`];
      const problemKey = await authorProblemOlx(
        request,
        config,
        unitKey,
        `E2E problem ${suffix}`,
        singleSelectOlx(`E2E question ${suffix}`, choices, 1),
      );
      const feedback = `E2E feedback ${suffix}`;
      const hint = `E2E hint ${suffix}`;

      await studioUnitPage.goto(unitKey);
      await studioUnitPage.editComponentInIframe(problemKey);
      await expect(studioProblemEditor.answers).toHaveCount(3);
      await studioProblemEditor.setFeedback('A', feedback);
      await studioProblemEditor.addHint(hint);
      await studioProblemEditor.deleteAnswer('C');
      expect((await studioProblemEditor.saveAndClose()).ok()).toBe(true);

      const data = (await fetchXBlock(request, config, problemKey)).data ?? '';
      expect(data).toContain(choices[0]);
      expect(data).toContain(choices[1]);
      expect(data).not.toContain(choices[2]);
      expect(data).toMatch(new RegExp(`<choicehint[^>]*>(<[^>]+>)*${feedback}`));
      expect(data).toMatch(new RegExp(`<hint[^>]*>(<[^>]+>)*${hint}`));

      // Reopened, the editor reads all of it back.
      await studioUnitPage.editComponentInIframe(problemKey);
      await expect(studioProblemEditor.answers).toHaveCount(2);
      await expect(studioProblemEditor.answerBody('A')).toContainText(choices[0]!);
      await studioProblemEditor.openFeedback('A');
      await expect(studioProblemEditor.feedbackBody('A')).toContainText(feedback);
      await expect(studioProblemEditor.hints).toHaveCount(1);
      await expect(studioProblemEditor.hintBody(0)).toContainText(hint);
    });

    test('the scoring, show answer, reset and timer settings survive save and reopen', async ({
      page,
      config,
      contentCourse,
      studioAuthorSession,
      studioUnitPage,
      studioProblemEditor,
    }, testInfo) => {
      void studioAuthorSession;
      const request = page.request;
      const suffix = runSuffix(testInfo);
      const unitKey = await buildUnit(request, config, contentCourse.courseKey, {
        label: `settings ${suffix}`,
      });
      const problemKey = await authorProblemOlx(
        request,
        config,
        unitKey,
        `E2E problem ${suffix}`,
        singleSelectOlx(`E2E question ${suffix}`, [`E2E yes ${suffix}`, `E2E no ${suffix}`]),
      );

      await studioUnitPage.goto(unitKey);
      await studioUnitPage.editComponentInIframe(problemKey);
      await studioProblemEditor.openAllSettings();
      await studioProblemEditor.setWeight(3);
      await studioProblemEditor.setAttempts(4);
      await studioProblemEditor.setShowAnswer('always');
      await studioProblemEditor.setResetTrue();
      await studioProblemEditor.setTimer(30);
      expect((await studioProblemEditor.saveAndClose()).ok()).toBe(true);

      const metadata = (await fetchXBlock(request, config, problemKey)).metadata;
      expect(metadata).toMatchObject({
        weight: 3,
        max_attempts: 4,
        showanswer: 'always',
        show_reset_button: true,
        submission_wait_seconds: 30,
      });

      await studioUnitPage.editComponentInIframe(problemKey);
      await studioProblemEditor.openAllSettings();
      await expect(studioProblemEditor.weightInput).toHaveValue('3');
      await expect(studioProblemEditor.attemptsInput).toHaveValue('4');
      await expect(studioProblemEditor.showAnswerSelect).toHaveValue('always');
      await expect(studioProblemEditor.resetTrueButton).toHaveClass(/\bbtn-primary\b/);
      await expect(studioProblemEditor.timerInput).toHaveValue('30');
    });

    test('the advanced editor shows the OLX of what the visual editor holds, and saves it', async ({
      page,
      config,
      contentCourse,
      studioAuthorSession,
      studioUnitPage,
      studioProblemEditor,
    }, testInfo) => {
      void studioAuthorSession;
      const request = page.request;
      const suffix = runSuffix(testInfo);
      const unitKey = await buildUnit(request, config, contentCourse.courseKey, {
        label: `advanced ${suffix}`,
      });
      const question = `E2E question ${suffix}`;
      const choices = [`E2E wrong ${suffix}`, `E2E right ${suffix}`];
      const hint = `E2E hint ${suffix}`;
      const problemKey = await authorProblemOlx(
        request,
        config,
        unitKey,
        `E2E problem ${suffix}`,
        singleSelectOlx(question, choices, 1),
      );
      // The right answer, marked correct, whatever markup wraps its text.
      const correctChoice = new RegExp(`<choice correct="true">\\s*(<[^>]+>\\s*)*${choices[1]}`);

      await studioUnitPage.goto(unitKey);
      await studioUnitPage.editComponentInIframe(problemKey);
      // An edit made in the visual editor, then the switch.
      await studioProblemEditor.addHint(hint);
      await studioProblemEditor.switchToAdvancedEditor();
      await expect(studioProblemEditor.questionField).toHaveCount(0);
      const olx = studioProblemEditor.codeEditor('xml');
      for (const text of [question, ...choices, hint]) await expect(olx).toContainText(text);
      await expect(olx).toContainText(correctChoice);

      expect((await studioProblemEditor.saveAndClose()).ok()).toBe(true);
      const data = (await fetchXBlock(request, config, problemKey)).data ?? '';
      for (const text of [question, ...choices, hint]) expect(data).toContain(text);
      expect(data).toMatch(correctChoice);

      // Reopened, the saved problem shows its question and the hint again.
      await studioUnitPage.editComponentInIframe(problemKey);
      await expect(studioProblemEditor.question).toContainText(question);
      await expect(studioProblemEditor.hintBody(0)).toContainText(hint);
    });

    test('a problem only OLX can express opens straight in the advanced editor and saves from it', async ({
      page,
      config,
      contentCourse,
      studioAuthorSession,
      studioUnitPage,
      studioProblemEditor,
    }, testInfo) => {
      void studioAuthorSession;
      const request = page.request;
      const suffix = runSuffix(testInfo);
      const unitKey = await buildUnit(request, config, contentCourse.courseKey, {
        label: `raw-olx ${suffix}`,
      });
      const question = `E2E raw question ${suffix}`;
      const problemKey = await authorProblemOlx(
        request,
        config,
        unitKey,
        `E2E problem ${suffix}`,
        rawOnlyOlx(question),
      );
      const edited = `E2E edited question ${suffix}`;

      await studioUnitPage.goto(unitKey);
      await studioUnitPage.editComponentInIframe(problemKey);
      await expect(studioProblemEditor.codeEditor('xml')).toContainText(question);
      await expect(studioProblemEditor.questionField).toHaveCount(0);

      await studioProblemEditor.replaceOlx(rawOnlyOlx(edited));
      expect((await studioProblemEditor.saveAndClose()).ok()).toBe(true);
      const data = (await fetchXBlock(request, config, problemKey)).data ?? '';
      expect(data).toContain(edited);
      expect(data).not.toContain(question);
    });

    test('saving with no correct answer warns first: Cancel keeps editing, Ok saves anyway', async ({
      page,
      config,
      contentCourse,
      studioAuthorSession,
      studioUnitPage,
      studioProblemEditor,
    }, testInfo) => {
      void studioAuthorSession;
      const request = page.request;
      const suffix = runSuffix(testInfo);
      const unitKey = await buildUnit(request, config, contentCourse.courseKey, {
        label: `no-correct ${suffix}`,
      });
      const question = `E2E no correct ${suffix}`;
      const answer = `E2E only answer ${suffix}`;

      await studioUnitPage.goto(unitKey);
      const tile = availableComponentTypes(await fetchContainer(request, config, unitKey)).indexOf(
        'problem',
      );
      const problemKey = await studioUnitPage.addComponentFromTile(tile);
      await studioProblemEditor.chooseType('multiplechoiceresponse');
      await studioProblemEditor.setQuestion(question);
      // The answer marked correct when the editor opens (A) stays empty: no
      // answer with text is correct.
      await studioProblemEditor.setAnswer('B', answer, 'rich');

      await studioProblemEditor.saveExpectingWarning();
      await studioProblemEditor.dismissWarning();
      await expect(studioProblemEditor.dialog).toBeVisible();
      expect((await fetchXBlock(request, config, problemKey)).data ?? '').not.toContain(question);

      await studioProblemEditor.saveExpectingWarning();
      expect((await studioProblemEditor.saveAnyway()).ok()).toBe(true);
      await expect(studioProblemEditor.dialog).toBeHidden();
      const data = (await fetchXBlock(request, config, problemKey)).data ?? '';
      expect(data).toContain(question);
      expect(data).toContain(answer);
      expect(data).not.toContain('correct="true"');
    });
  },
);
