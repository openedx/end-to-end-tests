import { expect, test } from '../../../src/fixtures';
import { TIMEOUTS } from '../../../src/config';
import { authorHtml, fetchAssets, fetchXBlock, updateXBlock, uploadAsset } from '../../../src/api';
import { buildUnit } from './component-helpers';
import { pngBytes, runSuffix } from './editor-helpers';

/**
 * The text editor's image gallery and its raw HTML mode, on a course unit.
 *
 * The gallery lists the course's images (seeded through the Files API with the
 * test's own names), including one added behind the page's back once the editor
 * is opened again; a picked image is inserted, and a new one can be uploaded
 * from the gallery. A text block set to the raw HTML editor opens in the code
 * editor and saves from it. The saved block (`GET /xblock/<html>`) and the
 * course's assets decide what was kept. The gallery's cards are told apart by
 * their asset keys, never by copy.
 *
 * The gallery opens from the toolbar's image button, found by TinyMCE's command
 * name, so its two cases are gated on `editor-toolbar-names`.
 */
test.describe(
  'Studio text editor: images and raw HTML',
  { tag: ['@regression', '@studio', '@author', '@mfe-authoring'] },
  () => {
    test.describe.configure({ timeout: TIMEOUTS.contentTest });

    test(
      'the image gallery lists the course images, including one added since, and inserts the one picked',
      {
        tag: '@editor-toolbar-names',
      },
      async (
        { page, config, authoringCourse, studioAuthorSession, studioUnitPage, studioTextEditor },
        testInfo,
      ) => {
        void studioAuthorSession;
        const request = page.request;
        const { courseKey } = authoringCourse;
        const suffix = runSuffix(testInfo);
        // The course's images are its own (a course of this test's own), seeded.
        const upload = (name: string) =>
          uploadAsset(request, config, courseKey, {
            name,
            mimeType: 'image/png',
            buffer: pngBytes(),
          });
        const seeded = [
          await upload(`e2e-one-${suffix}.png`),
          await upload(`e2e-two-${suffix}.png`),
        ];
        const unitKey = await buildUnit(request, config, courseKey, { label: `images ${suffix}` });
        const htmlKey = await authorHtml(
          request,
          config,
          unitKey,
          `E2E text ${suffix}`,
          `<p>E2E text ${suffix}</p>`,
        );
        const alt = `E2E alt ${suffix}`;

        await studioUnitPage.goto(unitKey);
        await studioUnitPage.editComponentInIframe(htmlKey);
        await studioTextEditor.focus();
        await studioTextEditor.openImageGallery();
        for (const asset of seeded) {
          await expect(studioTextEditor.imageGalleryCard(asset.id)).toBeVisible();
        }
        await expect
          .poll(() => studioTextEditor.imageGalleryAssetIds())
          .toHaveLength(seeded.length);

        await studioTextEditor.pickImage(seeded[1]!.id);
        await studioTextEditor.insertImage(alt);
        expect((await studioTextEditor.saveAndClose()).ok()).toBe(true);
        const data = (await fetchXBlock(request, config, htmlKey)).data ?? '';
        expect(data).toMatch(new RegExp(`<img[^>]*src="[^"]*${seeded[1]!.display_name}"`));
        expect(data).toContain(`alt="${alt}"`);

        // An image added behind the page's back is listed once the editor opens
        // again, without leaving the unit.
        const added = await upload(`e2e-three-${suffix}.png`);
        await studioUnitPage.editComponentInIframe(htmlKey);
        await studioTextEditor.focus();
        await studioTextEditor.openImageGallery();
        await expect(studioTextEditor.imageGalleryCard(added.id)).toBeVisible();
        await expect.poll(() => studioTextEditor.imageGalleryAssetIds()).toHaveLength(3);
      },
    );

    test(
      'an image uploaded from the gallery is added to the course and inserted',
      {
        tag: '@editor-toolbar-names',
      },
      async (
        { page, config, authoringCourse, studioAuthorSession, studioUnitPage, studioTextEditor },
        testInfo,
      ) => {
        void studioAuthorSession;
        const request = page.request;
        const { courseKey } = authoringCourse;
        const suffix = runSuffix(testInfo);
        const unitKey = await buildUnit(request, config, courseKey, { label: `upload ${suffix}` });
        const htmlKey = await authorHtml(
          request,
          config,
          unitKey,
          `E2E text ${suffix}`,
          `<p>E2E text ${suffix}</p>`,
        );
        const name = `e2e-uploaded-${suffix}.png`;
        const alt = `E2E alt ${suffix}`;

        await studioUnitPage.goto(unitKey);
        await studioUnitPage.editComponentInIframe(htmlKey);
        await studioTextEditor.focus();
        await studioTextEditor.openImageGallery();
        const uploaded = await studioTextEditor.uploadImageFromGallery({
          name,
          buffer: pngBytes(),
        });
        expect(uploaded.ok()).toBe(true);
        await studioTextEditor.insertImage(alt);
        expect((await studioTextEditor.saveAndClose()).ok()).toBe(true);

        const assets = await fetchAssets(request, config, courseKey, { textSearch: name });
        expect(assets.assets.map((a) => a.display_name)).toEqual([name]);
        const data = (await fetchXBlock(request, config, htmlKey)).data ?? '';
        expect(data).toMatch(new RegExp(`<img[^>]*src="[^"]*${name}"`));
        expect(data).toContain(`alt="${alt}"`);
      },
    );

    test('a text block set to the raw HTML editor opens in it and saves from it', async ({
      page,
      config,
      contentCourse,
      studioAuthorSession,
      studioUnitPage,
      studioTextEditor,
    }, testInfo) => {
      void studioAuthorSession;
      const request = page.request;
      const suffix = runSuffix(testInfo);
      const unitKey = await buildUnit(request, config, contentCourse.courseKey, {
        label: `raw-html ${suffix}`,
      });
      const before = `E2E raw before ${suffix}`;
      const after = `E2E raw after ${suffix}`;
      const htmlKey = await authorHtml(
        request,
        config,
        unitKey,
        `E2E raw ${suffix}`,
        `<p>${before}</p>`,
      );
      await updateXBlock(request, config, htmlKey, { metadata: { editor: 'raw' } });

      await studioUnitPage.goto(unitKey);
      await studioUnitPage.editComponentInIframe(htmlKey);
      await expect(studioTextEditor.codeEditor('html')).toContainText(before);
      await expect(studioTextEditor.richTextFrame).toHaveCount(0);

      await studioTextEditor.replaceRawHtml(`<section><p>${after}</p></section>`);
      expect((await studioTextEditor.saveAndClose()).ok()).toBe(true);
      const saved = await fetchXBlock(request, config, htmlKey);
      expect(saved.data ?? '').toContain(`<p>${after}</p>`);
      expect(saved.data ?? '').not.toContain(before);
      expect(saved.metadata['editor']).toBe('raw');
    });
  },
);
