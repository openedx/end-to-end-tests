import type { Locator, Page, Response } from '@playwright/test';

import {
  BLOCK_EDITOR_SELECTORS,
  STUDIO_EDITOR_SELECTORS,
  TIMEOUTS,
  type AppConfig,
} from '../../../config';
import { XBLOCK_PATH } from '../../../api';
import { waitForWrite } from '../wait-for-write';

/**
 * What every block editor dialog shares, whichever block it edits and wherever
 * it opens (over a course unit or a v2 library): the header's title, Cancel
 * with its "Exit the editor?" prompt, and Save. The text, problem and video
 * editors extend it with their own fields.
 *
 * Actions only; the spec asserts. A library save goes through `LibraryPage`
 * (`saveNewComponent` / `saveEditor`), which waits for the library's own write.
 */
export class StudioBlockEditor {
  protected readonly es = STUDIO_EDITOR_SELECTORS;
  protected readonly bs = BLOCK_EDITOR_SELECTORS;

  constructor(
    protected readonly page: Page,
    protected readonly config: AppConfig,
  ) {}

  /** The editor dialog itself. */
  get dialog(): Locator {
    return this.page.locator(this.es.editorDialog);
  }

  /**
   * The header's title. Its `title` attribute is the block's whole display name
   * (the visible text is truncated), so a spec reads it with `toHaveAttribute`.
   */
  get title(): Locator {
    return this.page.locator(this.bs.title).first();
  }

  /**
   * A raw code editor's content: the problem editor's advanced (OLX) editor
   * (`xml`) or the text editor's raw HTML editor (`html`).
   */
  codeEditor(language: 'xml' | 'html'): Locator {
    return this.page.locator(this.bs.codeEditor(language));
  }

  /** The "Exit the editor?" prompt the editor's Cancel raises over unsaved changes. */
  get exitPrompt(): Locator {
    return this.page.locator(this.es.exitPrompt);
  }

  /**
   * Renames the block through the header: the pencil, the new title, then the
   * input's own "Save" (check) button. Returns once the header shows the new
   * title again — nothing is written until the editor itself is saved.
   */
  async rename(title: string): Promise<void> {
    await this.page.locator(this.es.editorTitleEditButton).first().click();
    const input = this.page.locator(this.es.editorTitleInput).first();
    await input.fill(title);
    await this.page.locator(this.bs.titleCommit).first().click();
    await this.page.locator(`${this.bs.title}[title="${title.replace(/"/g, '\\"')}"]`).waitFor();
  }

  /** Clicks the editor's Cancel over unsaved changes, which asks before discarding. */
  async cancel(): Promise<void> {
    await this.page.locator(this.es.editorCancel).click();
    await this.exitPrompt.waitFor();
  }

  /**
   * Clicks the editor's Cancel and reports what it did: `closed` when the editor
   * went away at once (nothing to lose), `prompted` when it asked first.
   */
  async cancelAndReport(): Promise<'closed' | 'prompted'> {
    await this.page.locator(this.es.editorCancel).click();
    return Promise.race([
      this.exitPrompt.waitFor().then(() => 'prompted' as const),
      this.dialog.waitFor({ state: 'hidden' }).then(() => 'closed' as const),
    ]);
  }

  /** Answers the exit prompt with "Keep Editing". */
  async keepEditing(): Promise<void> {
    await this.page.locator(this.es.exitPromptKeepEditing).click();
    await this.exitPrompt.waitFor({ state: 'hidden' });
  }

  /** Answers the exit prompt with "Discard Changes and Exit", closing the editor. */
  async discard(): Promise<void> {
    await this.page.locator(this.es.exitPromptDiscard).click();
    await this.dialog.waitFor({ state: 'hidden' });
  }

  /**
   * Saves a course block's editor: Save, the `POST /xblock/<block>` carrying
   * the content, then the editor closing. Returns that write.
   */
  async saveAndClose(): Promise<Response> {
    const response = await this.saveWrite(() => this.page.locator(this.bs.save).click());
    await this.dialog.waitFor({ state: 'hidden', timeout: TIMEOUTS.navigation });
    return response;
  }

  /** Runs `action` and waits for the course block write (`POST /xblock/block-v1:…`) it causes. */
  protected async saveWrite(action: () => Promise<unknown>): Promise<Response> {
    return waitForWrite(
      this.page,
      {
        method: 'POST',
        urlIncludes: `${XBLOCK_PATH}block-v1:`,
        timeout: TIMEOUTS.xblockEditorSave,
      },
      action,
    );
  }

  /**
   * The editable body of a TinyMCE field, by its iframe selector (the text
   * editor's one field, each problem field).
   */
  protected frameBody(frameSelector: string): Locator {
    return this.page.frameLocator(frameSelector).locator('body');
  }

  /** Clicks into a TinyMCE field and types at the end of what it holds. */
  protected async typeInFrame(frameSelector: string, text: string): Promise<void> {
    const body = this.frameBody(frameSelector);
    await body.waitFor();
    await body.click();
    await this.page.keyboard.press('Control+End');
    await this.page.keyboard.type(text);
  }

  /**
   * Replaces everything in a raw code editor (CodeMirror) with `text`. Inserted
   * as one input, not typed key by key: typing would let the editor
   * auto-close tags as they are written.
   */
  protected async replaceCode(language: 'xml' | 'html', text: string): Promise<void> {
    const editor = this.page.locator(this.bs.codeEditor(language));
    await editor.click();
    await this.page.keyboard.press('Control+a');
    await this.page.keyboard.insertText(text);
  }
}
