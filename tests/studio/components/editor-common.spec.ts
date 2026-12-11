import { expect, test } from '../../../src/fixtures';
import { TIMEOUTS } from '../../../src/config';
import { SAMPLE_YOUTUBE_ID, authorHtml, authorVideo, fetchXBlock } from '../../../src/api';
import { buildUnit } from './component-helpers';
import { authorProblemOlx, runSuffix, singleSelectOlx, textInputOlx } from './editor-helpers';

/**
 * What the text, problem and video editors share, on a course unit: each opens
 * on its block's saved title and content, a title changed in the editor's header
 * is what the unit page shows after saving, Cancel over changes asks before
 * discarding, and an editor opened after another holds nothing of the first —
 * neither its content nor its unsaved edits nor its "dirty" state, across two
 * blocks of one type and across types.
 *
 * Each block is authored through the API, so what the editor must show is the
 * test's own data; the API decides what was saved. The text editor's own Cancel
 * case is `text.spec.ts`'s.
 */
test.describe(
  'Studio block editors: common behaviour',
  { tag: ['@regression', '@studio', '@author', '@mfe-authoring'] },
  () => {
    test.describe.configure({ timeout: TIMEOUTS.contentTest });

    test('the text editor opens on the saved title and content, and a new title reaches the unit page', async ({
      page,
      config,
      contentCourse,
      studioAuthorSession,
      studioUnitPage,
      studioTextEditor,
    }, testInfo) => {
      void studioAuthorSession;
      const suffix = runSuffix(testInfo);
      const unitKey = await buildUnit(page.request, config, contentCourse.courseKey, {
        label: `text-title ${suffix}`,
      });
      const title = `E2E text ${suffix}`;
      const body = `E2E saved text ${suffix}`;
      const htmlKey = await authorHtml(page.request, config, unitKey, title, `<p>${body}</p>`);

      await studioUnitPage.goto(unitKey);
      await studioUnitPage.editComponentInIframe(htmlKey);
      await expect(studioTextEditor.title).toHaveAttribute('title', title);
      await expect(studioTextEditor.content).toContainText(body);

      const renamed = `${title} renamed`;
      await studioTextEditor.rename(renamed);
      expect((await studioTextEditor.saveAndClose()).ok()).toBe(true);

      expect((await fetchXBlock(page.request, config, htmlKey)).display_name).toBe(renamed);
      await expect(studioUnitPage.componentDisplayName(htmlKey)).toHaveText(renamed);
    });

    test('the problem editor opens on the saved title and content, and a new title reaches the unit page', async ({
      page,
      config,
      contentCourse,
      studioAuthorSession,
      studioUnitPage,
      studioProblemEditor,
    }, testInfo) => {
      void studioAuthorSession;
      const suffix = runSuffix(testInfo);
      const unitKey = await buildUnit(page.request, config, contentCourse.courseKey, {
        label: `problem-title ${suffix}`,
      });
      const title = `E2E problem ${suffix}`;
      const question = `E2E question ${suffix}`;
      const choices = [`E2E first ${suffix}`, `E2E second ${suffix}`, `E2E third ${suffix}`];
      const problemKey = await authorProblemOlx(
        page.request,
        config,
        unitKey,
        title,
        singleSelectOlx(question, choices, 1),
      );

      await studioUnitPage.goto(unitKey);
      await studioUnitPage.editComponentInIframe(problemKey);
      await expect(studioProblemEditor.title).toHaveAttribute('title', title);
      await expect(studioProblemEditor.question).toContainText(question);
      await expect(studioProblemEditor.answers).toHaveCount(choices.length);
      for (const [i, key] of ['A', 'B', 'C'].entries()) {
        await expect(studioProblemEditor.answerBody(key)).toContainText(choices[i]!);
      }

      const renamed = `${title} renamed`;
      await studioProblemEditor.rename(renamed);
      expect((await studioProblemEditor.saveAndClose()).ok()).toBe(true);

      expect((await fetchXBlock(page.request, config, problemKey)).display_name).toBe(renamed);
      await expect(studioUnitPage.componentDisplayName(problemKey)).toHaveText(renamed);
    });

    test('the video editor opens on the saved title and source, and a new title reaches the unit page', async ({
      page,
      config,
      contentCourse,
      studioAuthorSession,
      studioUnitPage,
      studioVideoEditor,
    }, testInfo) => {
      void studioAuthorSession;
      const suffix = runSuffix(testInfo);
      const unitKey = await buildUnit(page.request, config, contentCourse.courseKey, {
        label: `video-title ${suffix}`,
      });
      const title = `E2E video ${suffix}`;
      const videoKey = await authorVideo(page.request, config, unitKey, title);

      await studioUnitPage.goto(unitKey);
      await studioUnitPage.editComponentInIframe(videoKey);
      await expect(studioVideoEditor.title).toHaveAttribute('title', title);
      await expect(studioVideoEditor.videoUrlField).toHaveValue(
        new RegExp(`${SAMPLE_YOUTUBE_ID}$`),
      );

      const renamed = `${title} renamed`;
      await studioVideoEditor.rename(renamed);
      expect((await studioVideoEditor.saveAndClose()).ok()).toBe(true);

      const saved = await fetchXBlock(page.request, config, videoKey);
      expect(saved.display_name).toBe(renamed);
      expect(saved.metadata['youtube_id_1_0']).toBe(SAMPLE_YOUTUBE_ID);
      await expect(studioUnitPage.componentDisplayName(videoKey)).toHaveText(renamed);
    });

    test('cancelling the problem editor over changes asks first, and discarding keeps the saved problem', async ({
      page,
      config,
      contentCourse,
      studioAuthorSession,
      studioUnitPage,
      studioProblemEditor,
    }, testInfo) => {
      void studioAuthorSession;
      const suffix = runSuffix(testInfo);
      const unitKey = await buildUnit(page.request, config, contentCourse.courseKey, {
        label: `problem-cancel ${suffix}`,
      });
      const question = `E2E question ${suffix}`;
      const olx = singleSelectOlx(question, [`E2E yes ${suffix}`, `E2E no ${suffix}`]);
      const problemKey = await authorProblemOlx(
        page.request,
        config,
        unitKey,
        `E2E problem ${suffix}`,
        olx,
      );
      const unsaved = `E2E unsaved ${suffix}`;

      await studioUnitPage.goto(unitKey);
      await studioUnitPage.editComponentInIframe(problemKey);
      await studioProblemEditor.addHint(unsaved);

      // Cancel asks; "Keep Editing" returns to the editor with the edit.
      await studioProblemEditor.cancel();
      await studioProblemEditor.keepEditing();
      await expect(studioProblemEditor.dialog).toBeVisible();
      await expect(studioProblemEditor.hintBody(0)).toContainText(unsaved);

      // Cancel again and discard: the editor closes and the block is as it was.
      await studioProblemEditor.cancel();
      await studioProblemEditor.discard();
      await expect(studioProblemEditor.dialog).toBeHidden();
      const data = (await fetchXBlock(page.request, config, problemKey)).data ?? '';
      expect(data).toContain(question);
      expect(data).not.toContain(unsaved);
    });

    test('cancelling the video editor over changes asks first, and discarding keeps the saved video', async ({
      page,
      config,
      contentCourse,
      studioAuthorSession,
      studioUnitPage,
      studioVideoEditor,
    }, testInfo) => {
      void studioAuthorSession;
      const suffix = runSuffix(testInfo);
      const unitKey = await buildUnit(page.request, config, contentCourse.courseKey, {
        label: `video-cancel ${suffix}`,
      });
      const title = `E2E video ${suffix}`;
      const videoKey = await authorVideo(page.request, config, unitKey, title);
      const fallback = `https://media.invalid/e2e-unsaved-${suffix}.mp4`;

      await studioUnitPage.goto(unitKey);
      await studioUnitPage.editComponentInIframe(videoKey);
      // The editor can show other values before the block's own data lands:
      // wait for it, or `addFallback` counts rows that are about to go.
      await expect(studioVideoEditor.title).toHaveAttribute('title', title);
      await expect(studioVideoEditor.videoUrlField).toHaveValue(
        new RegExp(`${SAMPLE_YOUTUBE_ID}$`),
      );
      await studioVideoEditor.addFallback(fallback);

      await studioVideoEditor.cancel();
      await studioVideoEditor.keepEditing();
      await expect(studioVideoEditor.dialog).toBeVisible();
      expect(await studioVideoEditor.fallbackUrls()).toEqual([fallback]);

      await studioVideoEditor.cancel();
      await studioVideoEditor.discard();
      await expect(studioVideoEditor.dialog).toBeHidden();
      const metadata = (await fetchXBlock(page.request, config, videoKey)).metadata;
      expect(metadata['html5_sources'] ?? []).not.toContain(fallback);
      expect(metadata['youtube_id_1_0']).toBe(SAMPLE_YOUTUBE_ID);
    });

    test('an editor opened after another shows nothing of the first, across blocks and block types', async ({
      page,
      config,
      contentCourse,
      studioAuthorSession,
      studioUnitPage,
      studioProblemEditor,
      studioTextEditor,
      studioVideoEditor,
    }, testInfo) => {
      void studioAuthorSession;
      const suffix = runSuffix(testInfo);
      const request = page.request;
      const unitKey = await buildUnit(request, config, contentCourse.courseKey, {
        label: `editor-leak ${suffix}`,
      });
      const first = {
        title: `E2E first problem ${suffix}`,
        question: `E2E first question ${suffix}`,
      };
      const second = {
        title: `E2E second problem ${suffix}`,
        question: `E2E second question ${suffix}`,
      };
      const text = { title: `E2E text ${suffix}`, body: `E2E text body ${suffix}` };
      const videoTitle = `E2E video ${suffix}`;
      const firstKey = await authorProblemOlx(
        request,
        config,
        unitKey,
        first.title,
        singleSelectOlx(first.question, [`E2E a ${suffix}`, `E2E b ${suffix}`, `E2E c ${suffix}`]),
      );
      const secondKey = await authorProblemOlx(
        request,
        config,
        unitKey,
        second.title,
        textInputOlx(second.question, 'openedx'),
      );
      const textKey = await authorHtml(request, config, unitKey, text.title, `<p>${text.body}</p>`);
      const videoKey = await authorVideo(request, config, unitKey, videoTitle);
      const unsaved = `E2E unsaved ${suffix}`;

      await studioUnitPage.goto(unitKey);

      // The first problem, edited and then discarded.
      await studioUnitPage.editComponentInIframe(firstKey);
      await expect(studioProblemEditor.title).toHaveAttribute('title', first.title);
      await expect(studioProblemEditor.question).toContainText(first.question);
      await studioProblemEditor.addHint(unsaved);
      await studioProblemEditor.cancel();
      await studioProblemEditor.discard();

      // A second problem, of another type: its own title, question, answers, no
      // hint — and nothing to discard, so Cancel closes without asking.
      await studioUnitPage.editComponentInIframe(secondKey);
      await expect(studioProblemEditor.title).toHaveAttribute('title', second.title);
      await expect(studioProblemEditor.question).toContainText(second.question);
      await expect(studioProblemEditor.question).not.toContainText(first.question);
      await expect(studioProblemEditor.answers).toHaveCount(1);
      await expect(studioProblemEditor.hints).toHaveCount(0);
      expect(await studioProblemEditor.cancelAndReport()).toBe('closed');

      // A text block after the problems.
      await studioUnitPage.editComponentInIframe(textKey);
      await expect(studioTextEditor.title).toHaveAttribute('title', text.title);
      await expect(studioTextEditor.content).toContainText(text.body);
      await expect(studioTextEditor.content).not.toContainText(second.question);
      expect(await studioTextEditor.cancelAndReport()).toBe('closed');

      // A video after the text: its own title and source, no fallbacks. The video
      // editor always asks on Cancel (it counts itself as changed), so discard.
      await studioUnitPage.editComponentInIframe(videoKey);
      await expect(studioVideoEditor.title).toHaveAttribute('title', videoTitle);
      await expect(studioVideoEditor.videoUrlField).toHaveValue(
        new RegExp(`${SAMPLE_YOUTUBE_ID}$`),
      );
      expect(await studioVideoEditor.fallbackUrls()).toEqual([]);
      await studioVideoEditor.cancel();
      await studioVideoEditor.discard();

      // Back to the first problem: as saved, without the discarded hint.
      await studioUnitPage.editComponentInIframe(firstKey);
      await expect(studioProblemEditor.title).toHaveAttribute('title', first.title);
      await expect(studioProblemEditor.question).toContainText(first.question);
      await expect(studioProblemEditor.answers).toHaveCount(3);
      await expect(studioProblemEditor.hints).toHaveCount(0);
      expect(await studioProblemEditor.cancelAndReport()).toBe('closed');
    });
  },
);
