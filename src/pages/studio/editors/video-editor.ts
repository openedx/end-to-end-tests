import type { Locator, Response } from '@playwright/test';

import { STUDIO_EDITOR_SELECTORS, TIMEOUTS } from '../../../config';
import { waitForWrite } from '../wait-for-write';
import { StudioBlockEditor } from './block-editor';

/**
 * The video component editor the MFE opens after the "Video" add-component tile.
 * Single-surface actions only; the spec asserts on the saved block metadata.
 *
 * Its widgets (source and fallbacks, transcripts, duration, handout, license)
 * all open expanded. The title, Cancel and its prompt come from
 * {@link StudioBlockEditor}.
 */
export class StudioVideoEditor extends StudioBlockEditor {
  private readonly s = STUDIO_EDITOR_SELECTORS;

  /** Sets the video's source URL (e.g. a YouTube watch URL) in the Video source field. */
  async setVideoUrl(url: string): Promise<void> {
    const inputs = this.page.locator(this.s.videoUrlInput);
    await inputs.first().waitFor();
    // "Video ID" is the first field, "Video URL" the second; fill the URL one.
    const urlField = (await inputs.count()) > 1 ? inputs.nth(1) : inputs.first();
    await urlField.fill(url);
    await urlField.press('Tab');
  }

  /** Toggles "Allow video downloads" (an advanced setting). */
  async setAllowDownloads(allow: boolean): Promise<void> {
    const checkbox = this.page.locator(this.s.videoDownloadCheckbox).first();
    if ((await checkbox.isChecked()) !== allow) await checkbox.setChecked(allow);
  }

  /** Saves the editor, waiting for the `POST /xblock/<video>` it triggers. */
  async save(): Promise<void> {
    await this.saveWrite(() => this.saveButton().click());
  }

  saveButton(): Locator {
    return this.page.locator(this.s.saveButton);
  }

  /** Sets the Duration widget's start and stop times (`hh:mm:ss`). */
  async setStartAndStopTimes(start: string, stop: string): Promise<void> {
    const inputs = this.durationInputs;
    await inputs.first().waitFor();
    await inputs.nth(0).fill(start);
    await inputs.nth(0).press('Tab');
    await inputs.nth(1).fill(stop);
    await inputs.nth(1).press('Tab');
  }

  /** The Duration widget's "Start time" and "Stop time" fields (`hh:mm:ss`). */
  get durationInputs(): Locator {
    return this.page.locator(this.s.videoDurationInput);
  }

  /**
   * Adds a transcript through the Transcripts widget: "Add a transcript", then
   * the `.srt` file input it reveals. The file is handed over as a buffer, so
   * no fixture file is needed.
   */
  async addTranscript(fileName: string, srt: string): Promise<void> {
    await this.page.locator(this.s.videoAddTranscriptButton).first().click();
    const input = this.page.locator(this.s.videoTranscriptFileInput).first();
    await input.waitFor({ state: 'attached' });
    await input.setInputFiles({
      name: fileName,
      mimeType: 'application/x-subrip',
      buffer: Buffer.from(srt),
    });
  }

  // --- source and fallbacks ------------------------------------------------------

  private sourceCard(): Locator {
    return this.page.locator(this.bs.videoSourceCard).first();
  }

  /** The Video Source widget's "Video URL" field (the second, after "Video ID"). */
  get videoUrlField(): Locator {
    return this.sourceCard().locator(this.bs.videoSourceField).nth(1);
  }

  /** The "Fallback video URL" fields, in order. */
  get fallbackInputs(): Locator {
    return this.sourceCard().locator(this.bs.videoFallbackInput);
  }

  /** "Allow video downloads". */
  get downloadCheckbox(): Locator {
    return this.sourceCard().locator(this.bs.videoSourceCheckbox).first();
  }

  /** The fallback URLs the editor holds, in order. */
  async fallbackUrls(): Promise<string[]> {
    await this.sourceCard().waitFor();
    return this.fallbackInputs.evaluateAll((inputs) =>
      inputs.map((input) => (input as HTMLInputElement).value),
    );
  }

  /** Replaces the fallback URL at `index` (committed when the field loses focus). */
  async setFallback(index: number, url: string): Promise<void> {
    const field = this.fallbackInputs.nth(index);
    await field.fill(url);
    await field.press('Tab');
  }

  /** Adds a fallback source ("Add a video URL") and writes its URL. */
  async addFallback(url: string): Promise<void> {
    const before = await this.fallbackInputs.count();
    await this.sourceCard().locator(this.bs.videoAddFallback).last().click();
    await this.fallbackInputs.nth(before).waitFor();
    await this.setFallback(before, url);
  }

  // --- handout ---------------------------------------------------------------------

  /**
   * Uploads a handout through the Handout widget's file input, waiting for the
   * course asset upload (`POST /assets/<course>/`) it makes. Returns the upload.
   */
  async uploadHandout(file: { name: string; buffer: Buffer; mimeType: string }): Promise<Response> {
    const input = this.page.locator(this.bs.handoutFileInput).last();
    await input.waitFor({ state: 'attached' });
    return waitForWrite(
      this.page,
      { method: 'POST', urlIncludes: '/assets/', timeout: TIMEOUTS.contentWrite },
      () => input.setInputFiles(file),
    );
  }

  // --- transcripts -----------------------------------------------------------------

  private transcriptsCard(): Locator {
    return this.page.locator(this.bs.transcriptsCard).first();
  }

  /** One language dropdown per transcript row. */
  get transcriptRows(): Locator {
    return this.transcriptsCard().locator(this.bs.transcriptLanguageToggle);
  }

  /**
   * Adds a transcript the way an author does: "Add a transcript", then a language
   * from the new row's dropdown — the first one on offer, whichever it is in
   * this installation's language list — which opens the file picker for the
   * `.srt`. Waits for the upload (`POST …/handler/studio_transcript/translation`)
   * and returns it; the language the platform stored it under is the spec's to
   * read back from the block.
   */
  async addTranscriptInFirstLanguage(file: { name: string; srt: string }): Promise<Response> {
    const before = await this.transcriptRows.count();
    await this.transcriptsCard().locator(this.bs.transcriptAdd).click();
    const row = this.transcriptRows.nth(before);
    await row.click();
    return this.uploadThroughChooser(file, () =>
      this.page.locator(this.bs.openMenuEnabledItem).first().click(),
    );
  }

  /** Replaces the transcript of row `index` ("Replace" in its actions menu) with a new file. */
  async replaceTranscript(index: number, file: { name: string; srt: string }): Promise<Response> {
    await this.transcriptsCard().locator(this.bs.transcriptActionsToggle).nth(index).click();
    return this.uploadThroughChooser(file, () =>
      this.page.locator(this.bs.openMenuItem).nth(this.bs.transcriptActionIndex.replace).click(),
    );
  }

  /**
   * Deletes the transcript of row `index`: "Delete" in its actions menu, then the
   * confirmation. Waits for the `DELETE …/studio_transcript/translation`.
   */
  async deleteTranscript(index: number): Promise<Response> {
    await this.transcriptsCard().locator(this.bs.transcriptActionsToggle).nth(index).click();
    await this.page.locator(this.bs.openMenuItem).nth(this.bs.transcriptActionIndex.delete).click();
    return waitForWrite(
      this.page,
      {
        method: 'DELETE',
        urlIncludes: '/handler/studio_transcript/translation',
        timeout: TIMEOUTS.contentWrite,
      },
      () => this.transcriptsCard().locator(this.bs.transcriptDeleteConfirm).click(),
    );
  }

  /** Runs `action` (which opens the file picker), hands it the `.srt`, and waits for the upload. */
  private async uploadThroughChooser(
    file: { name: string; srt: string },
    action: () => Promise<unknown>,
  ): Promise<Response> {
    const [chooser] = await Promise.all([this.page.waitForEvent('filechooser'), action()]);
    return waitForWrite(
      this.page,
      {
        method: 'POST',
        urlIncludes: '/handler/studio_transcript/translation',
        timeout: TIMEOUTS.contentWrite,
      },
      () =>
        chooser.setFiles({
          name: file.name,
          mimeType: 'application/x-subrip',
          buffer: Buffer.from(file.srt),
        }),
    );
  }

  // --- license ---------------------------------------------------------------------

  /** "License Type": its value is the license key (`all-rights-reserved`, `creative-commons`). */
  get licenseSelect(): Locator {
    return this.page.locator(this.bs.licenseSelect);
  }

  /**
   * The Creative Commons "License Details" checkboxes, in order: Attribution,
   * Noncommercial, No Derivatives, Share Alike.
   */
  get licenseDetails(): Locator {
    return this.page.locator(this.bs.licenseDetailCheckbox);
  }

  /** Chooses the license type by its key. */
  async setLicense(type: 'all-rights-reserved' | 'creative-commons'): Promise<void> {
    await this.licenseSelect.selectOption(type);
  }
}
