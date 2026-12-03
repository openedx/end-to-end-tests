import type { Locator, Response } from '@playwright/test';

import { STUDIO_EDITOR_SELECTORS, TIMEOUTS } from '../../../config';
import { XBLOCK_PATH } from '../../../api';
import { waitForWrite } from '../wait-for-write';
import { StudioBlockEditor } from './block-editor';

/**
 * The text (TinyMCE) component editor the MFE opens after the "Text"
 * add-component tile picks a template.
 *
 * TinyMCE's toolbar buttons carry only localized labels, so formatting is applied
 * with TinyMCE's default keyboard shortcuts — bold, italic, underline, headings —
 * whose markup lands in the saved OLX (measured; the alignment shortcuts do
 * nothing in this editor) — the spec asserts on that HTML, never on the toolbar.
 *
 * The title, Cancel and its prompt come from {@link StudioBlockEditor}.
 */
export class StudioTextEditor extends StudioBlockEditor {
  private readonly s = STUDIO_EDITOR_SELECTORS;

  /**
   * Picks the text-component template (e.g. `html` for the rich-text editor),
   * opens it, and places the caret in the editor body. Type and formatting calls
   * after this must not re-click the body — that would reset the caret and cancel
   * an active bold/italic run.
   */
  async chooseTemplate(value: string): Promise<void> {
    await this.page.locator(this.s.textTemplateRadio(value)).check();
    await this.page.locator(this.s.textTemplateSelect).first().click();
    await this.body().waitFor();
    await this.body().click();
  }

  private body() {
    return this.page.frameLocator(this.s.tinyMceFrame).locator('body');
  }

  /**
   * Places the caret in an editor that opened without the template picker (the
   * library MFE opens the rich-text editor directly). Same caret rule as
   * {@link chooseTemplate}: do not click the body again afterwards.
   */
  async focus(): Promise<void> {
    await this.body().waitFor();
    await this.body().click();
  }

  /** Renames the component through the editor header's title control (committed with Enter). */
  async setTitle(title: string): Promise<void> {
    await this.page.locator(this.s.editorTitleEditButton).first().click();
    const input = this.page.locator(this.s.editorTitleInput).first();
    await input.fill(title);
    await input.press('Enter');
  }

  /** Types `text` at the caret (does not move the caret — {@link chooseTemplate} placed it). */
  async type(text: string): Promise<void> {
    await this.page.keyboard.type(text);
  }

  /** Wraps subsequently typed text in bold (`<strong>`) via Ctrl+B. */
  async bold(): Promise<void> {
    await this.page.keyboard.press('Control+b');
  }

  /** Wraps subsequently typed text in italic (`<em>`) via Ctrl+I. */
  async italic(): Promise<void> {
    await this.page.keyboard.press('Control+i');
  }

  /** Underlines subsequently typed text via Ctrl+U (a `text-decoration: underline` span). */
  async underline(): Promise<void> {
    await this.page.keyboard.press('Control+u');
  }

  /** Turns the caret's block into a heading of `level` via Alt+Shift+<level> (`<h1>`–`<h6>`). */
  async heading(level: 1 | 2 | 3 | 4 | 5 | 6): Promise<void> {
    await this.page.keyboard.press(`Alt+Shift+${level}`);
  }

  /**
   * Clicks a toolbar button by TinyMCE's command name (`aligncenter`,
   * `bullist`, `blockquote`, `forecolor`, …), opening the toolbar's overflow
   * first when the button sits there. The click leaves the caret where it was,
   * so typing continues with the format applied.
   */
  async toolbar(name: string): Promise<void> {
    const button = this.page.locator(this.s.tinyMceToolbarButton(name)).first();
    if (!(await button.isVisible())) {
      await this.page.locator(this.s.tinyMceToolbarButton('overflow-button')).first().click();
    }
    await button.click();
  }

  /**
   * Inserts a link at the caret through the toolbar's link dialog: its URL and
   * the text to display.
   */
  async insertLink(url: string, text: string): Promise<void> {
    await this.toolbar('link');
    await this.page.locator(this.s.tinyMceLinkUrl).fill(url);
    await this.page.locator(this.s.tinyMceLinkText).fill(text);
    await this.page.locator(this.s.tinyMceDialogPrimary).click();
    await this.page.locator(this.s.tinyMceDialog).waitFor({ state: 'hidden' });
  }

  /** Inserts an emoji at the caret from the toolbar's emoticons dialog. */
  async insertEmoji(emoji: string): Promise<void> {
    await this.toolbar('emoticons');
    await this.page.locator(this.s.tinyMceEmoji(emoji)).click();
    await this.page.locator(this.s.tinyMceDialog).waitFor({ state: 'hidden' });
  }

  /** Moves the caret one character back (into what was just typed or inserted). */
  async caretLeft(): Promise<void> {
    await this.page.keyboard.press('ArrowLeft');
  }

  /** Starts a new block at the caret (Enter). */
  async newParagraph(): Promise<void> {
    await this.page.keyboard.press('Enter');
  }

  /** The editable body, for reading back what the editor holds. */
  get content(): Locator {
    return this.body();
  }

  /** The rich-text (TinyMCE) field's frame — absent while the raw HTML editor shows. */
  get richTextFrame(): Locator {
    return this.page.locator(this.s.tinyMceFrame);
  }

  // --- image gallery -------------------------------------------------------

  /** The image gallery the toolbar's image button opens. */
  get imageGallery(): Locator {
    return this.page.locator(this.bs.imageGallery);
  }

  /** A gallery card, by the course asset's key. */
  imageGalleryCard(assetId: string): Locator {
    return this.page.locator(this.bs.imageGalleryCard(assetId));
  }

  /** The asset keys of the cards the gallery lists (its radios' values). */
  async imageGalleryAssetIds(): Promise<string[]> {
    return this.page
      .locator(this.bs.imageGalleryRadio)
      .evaluateAll((radios) => radios.map((radio) => (radio as HTMLInputElement).value));
  }

  /**
   * Opens the image gallery from the toolbar. The editor fetched the course's
   * images when it opened (`GET /assets/<course>/?asset_type=Images`), so the
   * spec waits for the cards it expects with a retrying assertion.
   */
  async openImageGallery(): Promise<void> {
    await this.toolbar('imageuploadbutton');
    await this.imageGallery.waitFor();
  }

  /** Picks a listed image and moves on to its settings ("Next"). */
  async pickImage(assetId: string): Promise<void> {
    await this.imageGalleryCard(assetId).click();
    await this.page.locator(this.bs.imageGalleryNext).click();
    await this.page.locator(this.bs.imageSettings).waitFor();
  }

  /**
   * Uploads a new image from the gallery ("Upload a new image"), waiting for the
   * course asset upload (`POST /assets/<course>/`) and for the settings step it
   * moves on to. Returns the upload.
   */
  async uploadImageFromGallery(file: { name: string; buffer: Buffer }): Promise<Response> {
    const input = this.page.locator(this.bs.imageGalleryUpload);
    await input.waitFor({ state: 'attached' });
    const response = await waitForWrite(
      this.page,
      { method: 'POST', urlIncludes: '/assets/', timeout: TIMEOUTS.contentWrite },
      () => input.setInputFiles({ ...file, mimeType: 'image/png' }),
    );
    await this.page.locator(this.bs.imageSettings).waitFor();
    return response;
  }

  /**
   * In the image settings step: writes the alt text and inserts the image (Save).
   * The step may open with the image marked decorative, which disables the alt
   * text field, so that mark is cleared first.
   */
  async insertImage(altText: string): Promise<void> {
    const decorative = this.page.locator(this.bs.imageDecorative);
    if (await decorative.isChecked()) await decorative.uncheck();
    await this.page.locator(this.bs.imageAltText).fill(altText);
    await this.page.locator(this.bs.imageSettingsSave).click();
    await this.page.locator(this.bs.imageSettings).waitFor({ state: 'hidden' });
  }

  // --- raw HTML editor -----------------------------------------------------

  /** Replaces the raw HTML editor's whole content (a block set to the raw editor). */
  async replaceRawHtml(html: string): Promise<void> {
    await this.replaceCode('html', html);
  }

  /** Saves the editor, waiting for the `POST /xblock/<html>` carrying the content. */
  async save(): Promise<void> {
    await waitForWrite(
      this.page,
      {
        method: 'POST',
        urlIncludes: `${XBLOCK_PATH}block-v1:`,
        timeout: TIMEOUTS.xblockEditorSave,
      },
      () => this.page.locator(this.s.saveButton).click(),
    );
  }
}
