import { expect, test } from '../../../src/fixtures';
import { TIMEOUTS } from '../../../src/config';
import {
  authorVideo,
  downloadVideoTranscript,
  fetchXBlock,
  updateXBlock,
  uploadAsset,
} from '../../../src/api';
import { buildUnit } from './component-helpers';
import { runSuffix } from './editor-helpers';

/** A minimal PDF document, for a handout: the bytes are the test's own. */
const pdfBytes = (label: string) =>
  Buffer.from(`%PDF-1.4\n% ${label}\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n`);

/**
 * The video editor's settings on a course video: an existing video opens with
 * the values saved on the block (fallback sources, start and stop times, the
 * handout, the license, downloads), and changes to the fallbacks, the license
 * and the handout survive a save and a reopen.
 *
 * The block is set up through the API with the test's own values; the saved
 * metadata (`GET /xblock/<video>`) decides what was kept. Sources are
 * `media.invalid` URLs — nothing is played. Transcripts on a course video are
 * not covered here: see `video.spec.ts` (TC-00214).
 */
test.describe(
  'Studio video editor settings',
  { tag: ['@regression', '@studio', '@author', '@mfe-authoring'] },
  () => {
    test.describe.configure({ timeout: TIMEOUTS.contentTest });

    test('an existing video opens with its saved fallbacks, times, handout, license and downloads', async ({
      page,
      config,
      contentCourse,
      studioAuthorSession,
      studioUnitPage,
      studioVideoEditor,
    }, testInfo) => {
      void studioAuthorSession;
      const request = page.request;
      const suffix = runSuffix(testInfo);
      const { courseKey } = contentCourse;
      const unitKey = await buildUnit(request, config, courseKey, {
        label: `video-saved ${suffix}`,
      });
      const handoutName = `e2e-handout-${suffix}.pdf`;
      const handout = await uploadAsset(request, config, courseKey, {
        name: handoutName,
        mimeType: 'application/pdf',
        buffer: pdfBytes(suffix),
      });
      const fallbacks = [
        `https://media.invalid/e2e-${suffix}-a.mp4`,
        `https://media.invalid/e2e-${suffix}-b.webm`,
      ];
      const videoKey = await authorVideo(request, config, unitKey, `E2E video ${suffix}`);
      await updateXBlock(request, config, videoKey, {
        metadata: {
          html5_sources: fallbacks,
          start_time: '00:00:05',
          end_time: '00:00:30',
          handout: handout.url,
          license: 'creative-commons: ver=4.0 BY NC',
          download_video: true,
        },
      });

      await studioUnitPage.goto(unitKey);
      await studioUnitPage.editComponentInIframe(videoKey);
      // The YouTube source is the URL; the HTML5 sources are its fallbacks.
      await expect.poll(() => studioVideoEditor.fallbackUrls()).toEqual(fallbacks);
      await expect(studioVideoEditor.durationInputs.nth(0)).toHaveValue('00:00:05');
      await expect(studioVideoEditor.durationInputs.nth(1)).toHaveValue('00:00:30');
      await expect(studioVideoEditor.downloadCheckbox).toBeChecked();
      // The handout's file name (the test's own) is shown in its widget.
      await expect(studioVideoEditor.dialog).toContainText(handoutName);
      // Creative Commons with Attribution and Noncommercial, nothing else.
      await expect(studioVideoEditor.licenseSelect).toHaveValue('creative-commons');
      const details = studioVideoEditor.licenseDetails;
      await expect(details).toHaveCount(4);
      await expect(details.nth(0)).toBeChecked();
      await expect(details.nth(1)).toBeChecked();
      await expect(details.nth(2)).not.toBeChecked();
      await expect(details.nth(3)).not.toBeChecked();
    });

    test('changed fallbacks, license and handout survive save and reopen', async ({
      page,
      config,
      contentCourse,
      studioAuthorSession,
      studioUnitPage,
      studioVideoEditor,
    }, testInfo) => {
      void studioAuthorSession;
      const request = page.request;
      const suffix = runSuffix(testInfo);
      const unitKey = await buildUnit(request, config, contentCourse.courseKey, {
        label: `video-change ${suffix}`,
      });
      const videoKey = await authorVideo(request, config, unitKey, `E2E video ${suffix}`);
      await updateXBlock(request, config, videoKey, {
        metadata: {
          html5_sources: [`https://media.invalid/e2e-${suffix}-old.mp4`],
          license: 'creative-commons: ver=4.0 BY',
        },
      });
      const fallbacks = [
        `https://media.invalid/e2e-${suffix}-new.mp4`,
        `https://media.invalid/e2e-${suffix}-added.webm`,
      ];
      const handoutName = `e2e-handout-${suffix}.pdf`;

      await studioUnitPage.goto(unitKey);
      await studioUnitPage.editComponentInIframe(videoKey);
      await expect(studioVideoEditor.licenseSelect).toHaveValue('creative-commons');
      await studioVideoEditor.setFallback(0, fallbacks[0]!);
      await studioVideoEditor.addFallback(fallbacks[1]!);
      await studioVideoEditor.setLicense('all-rights-reserved');
      const upload = await studioVideoEditor.uploadHandout({
        name: handoutName,
        mimeType: 'application/pdf',
        buffer: pdfBytes(suffix),
      });
      expect(upload.ok()).toBe(true);
      await expect(studioVideoEditor.dialog).toContainText(handoutName);
      const saved = await studioVideoEditor.saveAndClose();
      expect(saved.ok()).toBe(true);

      const metadata = (await fetchXBlock(request, config, videoKey)).metadata;
      expect(metadata['html5_sources']).toEqual(fallbacks);
      expect(String(metadata['handout'])).toContain(handoutName);
      // `license` is a content-scoped field the xblock API does not return: what
      // the editor sent is read from its save, and what was kept from the
      // reopened editor below (which reads it back from the block's own view).
      const sent = saved.request().postDataJSON() as { metadata?: { license?: string } };
      expect(sent.metadata?.license).toBe('all-rights-reserved');

      // Reopened, the editor shows what was saved.
      await studioUnitPage.editComponentInIframe(videoKey);
      await expect.poll(() => studioVideoEditor.fallbackUrls()).toEqual(fallbacks);
      await expect(studioVideoEditor.licenseSelect).toHaveValue('all-rights-reserved');
      await expect(studioVideoEditor.dialog).toContainText(handoutName);
    });

    test('a transcript on a course video can be uploaded, replaced and deleted', async ({
      page,
      config,
      contentCourse,
      studioAuthorSession,
      studioUnitPage,
      studioVideoEditor,
    }, testInfo) => {
      void studioAuthorSession;
      const request = page.request;
      const suffix = runSuffix(testInfo);
      const unitKey = await buildUnit(request, config, contentCourse.courseKey, {
        label: `transcripts ${suffix}`,
      });
      const videoKey = await authorVideo(request, config, unitKey, `E2E video ${suffix}`);
      const srt = (line: string) => `1\n00:00:00,000 --> 00:00:02,000\n${line}\n`;
      const firstLine = `E2E first transcript ${suffix}`;
      const secondLine = `E2E second transcript ${suffix}`;
      // The languages the block holds transcripts in (its `transcripts` metadata).
      const languages = async () =>
        Object.keys((await fetchXBlock(request, config, videoKey)).metadata['transcripts'] ?? {});

      // Upload: in a language picked from the row's dropdown (the first offered).
      await studioUnitPage.goto(unitKey);
      await studioUnitPage.editComponentInIframe(videoKey);
      await expect(studioVideoEditor.transcriptRows).toHaveCount(0);
      const uploaded = await studioVideoEditor.addTranscriptInFirstLanguage({
        name: `e2e-${suffix}.srt`,
        srt: srt(firstLine),
      });
      expect(uploaded.ok()).toBe(true);
      expect((await studioVideoEditor.saveAndClose()).ok()).toBe(true);
      const stored = await languages();
      expect(stored).toHaveLength(1);
      const language = stored[0]!;
      expect(language).not.toBe('');
      const first = await downloadVideoTranscript(request, config, videoKey, language);
      expect(first.status).toBe(200);
      expect(first.text).toContain(firstLine);

      // Replace: the reopened editor lists the transcript; a new file takes its place.
      await studioUnitPage.editComponentInIframe(videoKey);
      await expect(studioVideoEditor.transcriptRows).toHaveCount(1);
      expect(
        (
          await studioVideoEditor.replaceTranscript(0, {
            name: `e2e-${suffix}-2.srt`,
            srt: srt(secondLine),
          })
        ).ok(),
      ).toBe(true);
      expect((await studioVideoEditor.saveAndClose()).ok()).toBe(true);
      expect(await languages()).toEqual([language]);
      const second = await downloadVideoTranscript(request, config, videoKey, language);
      expect(second.text).toContain(secondLine);
      expect(second.text).not.toContain(firstLine);

      // Delete: after its confirmation, the block holds no transcript.
      await studioUnitPage.editComponentInIframe(videoKey);
      await expect(studioVideoEditor.transcriptRows).toHaveCount(1);
      expect((await studioVideoEditor.deleteTranscript(0)).ok()).toBe(true);
      await expect(studioVideoEditor.transcriptRows).toHaveCount(0);
      expect((await studioVideoEditor.saveAndClose()).ok()).toBe(true);
      expect(await languages()).toEqual([]);
      expect((await downloadVideoTranscript(request, config, videoKey, language)).status).toBe(404);
    });
  },
);
