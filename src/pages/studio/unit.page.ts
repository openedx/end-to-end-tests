import {
  errors,
  type Dialog,
  type Frame,
  type Locator,
  type Page,
  type Response,
} from '@playwright/test';

import {
  COURSE_LIBRARY_SYNC_SELECTORS,
  LEGACY_EDITOR_SELECTORS,
  componentTemplateOption,
  STUDIO_EDITOR_SELECTORS,
  STUDIO_UNIT_PAGE_SELECTORS,
  TIMEOUTS,
  unitComponentDisplayName,
  type AppConfig,
} from '../../config';
import { ApiError, CLIPBOARD_PATH, XBLOCK_PATH, studioOrigin } from '../../api';
import { waitForWrite } from './wait-for-write';

/** The usage key in a `/container/<vertical>/…` URL, or undefined if none. */
function unitKeyFromUrl(url: string): string | undefined {
  return /container\/(block-v1:[^/?#]*type@vertical[^/?#]+)/.exec(url)?.[1];
}

/**
 * The unit (container) page in the authoring MFE — where an author works on one
 * unit: previews it, publishes it, sets its visibility, navigates to siblings,
 * and copies it to the clipboard.
 *
 * Locators and single-surface actions; the spec asserts, against `xblock/outline`
 * / `container_handler` (author side) and the learner's readings. New-tab actions
 * (Preview, View live) return the opened `Page` for the spec to judge its URL.
 * Several header controls carry no test id, so they are anchored by position in a
 * known button group (see the selector comments).
 */
export class StudioUnitPage {
  private readonly s = STUDIO_UNIT_PAGE_SELECTORS;
  readonly header: Locator;
  readonly componentIframe: Locator;
  readonly publishButton: Locator;

  constructor(
    private readonly page: Page,
    private readonly config: AppConfig,
  ) {
    this.header = page.locator(this.s.unitHeaderTitle);
    this.componentIframe = page.locator(this.s.componentIframe);
    this.publishButton = page.locator(this.s.publishButton);
  }

  /** The Studio URL for a unit; the platform redirects it to the MFE. */
  url(unitUsageKey: string): string {
    return `${studioOrigin(this.config)}/container/${unitUsageKey}`;
  }

  async goto(unitUsageKey: string): Promise<void> {
    await this.page.goto(this.url(unitUsageKey));
    await this.page.waitForURL((u) => u.pathname.includes(`/container/${unitUsageKey}`));
    await this.header.waitFor();
    // The components render in a legacy iframe the MFE frames after the header.
    // Attached, not visible: an empty unit's iframe can stay zero-height
    // ("0 xBlocks inside the frame") for the whole wait.
    await this.componentIframe.waitFor({ state: 'attached' });
  }

  // --- New-tab actions -----------------------------------------------------

  /** Clicks "Preview" and returns the learning-MFE preview tab it opens. */
  async preview(): Promise<Page> {
    return this.openInNewTab(this.previewViewLive().first());
  }

  /**
   * Clicks "View live version" and returns the LMS tab it opens. The button is
   * disabled until the unit is published, so publish first.
   */
  async viewLive(): Promise<Page> {
    return this.openInNewTab(this.previewViewLive().nth(1));
  }

  private previewViewLive(): Locator {
    return this.page.locator(this.s.previewViewLiveGroup).locator('button');
  }

  private async openInNewTab(button: Locator): Promise<Page> {
    const [tab] = await Promise.all([this.page.context().waitForEvent('page'), button.click()]);
    await tab.waitForLoadState('domcontentloaded');
    return tab;
  }

  // --- Publish and visibility ---------------------------------------------

  /** Publishes the unit through the sidebar Publish button, waiting for the write. */
  async publish(): Promise<void> {
    await waitForWrite(
      this.page,
      {
        method: ['POST', 'PATCH'],
        urlIncludes: `${XBLOCK_PATH}block-v1:`,
        timeout: TIMEOUTS.studioSettingsSave,
      },
      () => this.publishButton.click(),
    );
  }

  /** Opens the sidebar's Settings tab (holds visibility, group access, discussion). */
  async openSettings(): Promise<void> {
    await this.page.locator(this.s.sidebarSettingsTab).click();
  }

  /**
   * Sets "Hide from learners" via the Settings tab's Student Visible / Staff Only
   * toggle, waiting for the republish it triggers. Student Visible is the first
   * button in the toggle group, Staff Only the second.
   */
  async setStaffOnly(staffOnly: boolean): Promise<void> {
    await this.openSettings();
    const toggle = this.page.locator(this.s.visibilityToggleGroup).locator('button');
    await waitForWrite(
      this.page,
      {
        method: ['POST', 'PATCH'],
        urlIncludes: `${XBLOCK_PATH}block-v1:`,
        timeout: TIMEOUTS.studioSettingsSave,
      },
      () => toggle.nth(staffOnly ? 1 : 0).click(),
    );
  }

  // --- Navigation ----------------------------------------------------------

  /**
   * Clicks "New unit" (the first sequence-navigation action button); the MFE
   * navigates to the new unit's page. Returns its usage key from the URL.
   */
  async addUnit(): Promise<string> {
    const button = this.page.locator(this.s.sequenceActionButton).first();
    return this.clickAndReadUnit(button);
  }

  /**
   * Clicks "Paste as new unit" (the second sequence-navigation action button,
   * shown while the clipboard holds a unit); the MFE navigates to the pasted
   * unit. Returns its usage key.
   */
  async pasteAsNewUnit(): Promise<string> {
    const button = this.page.locator(this.s.sequenceActionButton).nth(1);
    // The paste button renders off the MFE's clipboard state. After "Copy to
    // Clipboard" the MFE does not re-fetch the clipboard (measured: only the
    // initial GET and the copy's POST), it updates state from the POST — which
    // lands late or not at all on a slow target (verawood CI waited 30s for
    // nothing). Give it a moment, then reload: a fresh page load issues the
    // clipboard GET, and the button follows deterministically.
    const appeared = await button
      .waitFor({ state: 'visible', timeout: TIMEOUTS.optionalOverlay })
      .then(() => true)
      .catch(() => false);
    if (!appeared) {
      await Promise.all([
        this.page.waitForResponse(
          (r) => r.url().endsWith(CLIPBOARD_PATH) && r.request().method() === 'GET',
          { timeout: TIMEOUTS.navigation },
        ),
        this.page.reload(),
      ]);
      await this.header.waitFor();
      await button.waitFor({ state: 'visible', timeout: TIMEOUTS.navigation });
    }
    return this.clickAndReadUnit(button);
  }

  /** Clicks "Next"/"Previous" and returns the sibling unit's usage key from the URL. */
  async next(): Promise<string> {
    return this.clickAndReadUnit(this.page.locator(this.s.nextUnitButton));
  }

  async previous(): Promise<string> {
    return this.clickAndReadUnit(this.page.locator(this.s.previousUnitButton));
  }

  private async clickAndReadUnit(button: Locator): Promise<string> {
    const before = unitKeyFromUrl(this.page.url());
    await button.click();
    await this.page.waitForURL((u) => {
      const key = unitKeyFromUrl(u.href);
      return key !== undefined && key !== before;
    });
    const key = unitKeyFromUrl(this.page.url());
    if (key === undefined) {
      throw new Error(`Expected a unit URL after navigation, got ${this.page.url()}`);
    }
    await this.header.waitFor();
    return key;
  }

  /**
   * Enables or disables the unit's discussion through the Settings tab's "Enable
   * discussion" checkbox, waiting for the republish it triggers.
   */
  async setDiscussionEnabled(enabled: boolean): Promise<void> {
    await this.openSettings();
    const checkbox = this.page.locator(this.s.discussionCheckbox);
    if ((await checkbox.isChecked()) === enabled) return;
    await waitForWrite(
      this.page,
      {
        method: ['POST', 'PATCH'],
        urlIncludes: `${XBLOCK_PATH}block-v1:`,
        timeout: TIMEOUTS.studioSettingsSave,
      },
      () => checkbox.setChecked(enabled),
    );
  }

  // --- Components ----------------------------------------------------------

  /** The "Add component" tiles, in the platform's `component_templates` order. */
  addComponentTiles(): Locator {
    return this.page.locator(this.s.addComponentButton);
  }

  /**
   * Clicks the "Add component" tile at `index` (the type's position in the
   * platform's `component_templates`, from `availableComponentTypes`). What
   * follows depends on the type: a template modal (text), a type picker (problem),
   * or an inline editor (video).
   */
  async openAddComponent(index: number): Promise<void> {
    await this.addComponentTiles().nth(index).click();
  }

  /**
   * Adds a component through the "Advanced" tile: opens the picker (the tile at
   * `advancedTileIndex`, from `availableComponentTypes`), chooses `category` by
   * its radio's value and selects it, waiting for the create it causes
   * (`POST /xblock/`). Returns the new block's usage key.
   */
  async addAdvancedComponent(advancedTileIndex: number, category: string): Promise<string> {
    return this.addComponentFromTemplate(advancedTileIndex, category);
  }

  /**
   * Adds a component through a tile that opens a template picker (Advanced,
   * Open Response): opens the tile at `tileIndex` (from
   * `availableComponentTypes`), chooses the template whose radio `value` is
   * `template` (its boilerplate name, else its category) and selects it,
   * waiting for the create (`POST /xblock/`). Returns the new block's usage key.
   */
  async addComponentFromTemplate(tileIndex: number, template: string): Promise<string> {
    await this.openAddComponent(tileIndex);
    const picker = this.page.locator(this.s.templatePickerDialog);
    await picker.locator(componentTemplateOption(template)).check();
    return this.createdBlockKey(template, () =>
      picker.locator(this.s.templatePickerSelect).click(),
    );
  }

  /**
   * Adds a component through a single-template tile (Drag and Drop), which
   * creates the block on click — no picker, no editor. Waits for the create
   * (`POST /xblock/`) and returns the new block's usage key.
   */
  async addComponentFromTile(tileIndex: number): Promise<string> {
    return this.createdBlockKey(`tile ${tileIndex}`, () => this.openAddComponent(tileIndex));
  }

  /** Runs `action`, waits for the `POST /xblock/` it causes, and returns the new block's key. */
  private async createdBlockKey(what: string, action: () => Promise<unknown>): Promise<string> {
    const response = await waitForWrite(
      this.page,
      {
        method: 'POST',
        predicate: (r) => new URL(r.url()).pathname === XBLOCK_PATH,
        timeout: TIMEOUTS.studioSettingsSave,
      },
      action,
    );
    const body = (await response.json()) as { locator?: string };
    if (!response.ok() || body.locator === undefined) {
      throw new ApiError(`Adding a component (${what}) failed (HTTP ${response.status()}).`, {
        status: response.status(),
        url: response.url(),
        body: JSON.stringify(body).slice(0, 500),
      });
    }
    return body.locator;
  }

  /**
   * Pastes the clipboard's component into this unit via the "Paste Component"
   * button (shown while the clipboard holds a component), waiting for the write.
   * Returns nothing — the caller re-reads the unit's children.
   */
  async pasteComponent(): Promise<void> {
    const paste = this.page.locator(this.s.pasteComponentButton);
    await paste.waitFor({ state: 'visible', timeout: TIMEOUTS.navigation });
    await waitForWrite(
      this.page,
      {
        method: 'POST',
        predicate: (r) => r.url().endsWith(XBLOCK_PATH),
        // A paste re-stages the copied OLX under this unit — heavier than a plain
        // create on a busy CMS, so use the roomier content-write budget.
        timeout: TIMEOUTS.contentWrite,
      },
      () => paste.click(),
    );
  }

  // --- Library content -----------------------------------------------------

  /**
   * The "Update available" action in the header of an upstream-linked block
   * inside the components iframe (present only while the library item has a
   * newer published version). Clicking it opens the preview-changes modal in
   * this page. Anchored inside the iframe's block wrapper for `usageKey`.
   */
  iframeUpdateAvailableButton(usageKey: string): Locator {
    return this.page
      .frameLocator(this.s.componentIframe)
      .locator(`[data-usage-id="${usageKey}"]`)
      .locator(COURSE_LIBRARY_SYNC_SELECTORS.iframeUpdateAvailableButton)
      .first();
  }

  /**
   * A component's rendered preview inside the unit's iframe, by its usage key —
   * the block's own `div.xblock`, not its card header (which carries the same
   * `data-usage-id`).
   */
  component(usageKey: string): Locator {
    return this.page
      .frameLocator(this.s.componentIframe)
      .locator(`div.xblock[data-usage-id="${usageKey}"]`);
  }

  /** A component's display name in its iframe header, by its usage key. */
  componentDisplayName(usageKey: string): Locator {
    return this.page
      .frameLocator(this.s.componentIframe)
      .locator(unitComponentDisplayName(usageKey));
  }

  /**
   * Selects a component card inside the unit's iframe by clicking its header —
   * the Verawood interaction that shows the component's Info in the unit-page
   * sidebar (with a Back button and the component's own overflow menu). The
   * header is server-rendered inside the legacy container iframe and carries the
   * block's `data-usage-id` (our own key, not localized copy).
   */
  async selectComponent(usageKey: string): Promise<void> {
    await this.page
      .frameLocator(this.s.componentIframe)
      .locator(this.s.componentHeader(usageKey))
      .first()
      .click();
  }

  /**
   * "Edit" in a component's iframe header — opens the MFE's editor dialog for
   * that component (the text editor for an html block), the way an author
   * overrides a library-sourced component's content in the course.
   *
   * The click is retried because of what Studio does when an editor closes: it
   * hides the whole component list while it reloads, and the iframe can end up
   * off screen. Playwright then fails to scroll the button into view, ignores
   * that, and waits for it to be stable. That wait never ends, because Chromium
   * runs no animation frames in an off-screen cross-origin iframe. A new click
   * scrolls again.
   */
  async editComponentInIframe(usageKey: string): Promise<void> {
    const editButton = this.page
      .frameLocator(this.s.componentIframe)
      .locator(`[data-usage-id="${usageKey}"]`)
      .locator(COURSE_LIBRARY_SYNC_SELECTORS.iframeEditButton)
      .first();
    for (let attempt = 0; ; attempt += 1) {
      await editButton.waitFor({ state: 'visible', timeout: TIMEOUTS.navigation });
      try {
        await editButton.click({ timeout: TIMEOUTS.iframeClickAttempt });
        break;
      } catch (error) {
        if (!(error instanceof errors.TimeoutError) || attempt === 2) throw error;
      }
    }
    await this.page.locator(STUDIO_EDITOR_SELECTORS.editorDialog).last().waitFor();
  }

  /**
   * "Edit" on a component whose editor is its own XBlock `studio_view` (poll,
   * Google calendar, recommender, ORA, …): the MFE opens a dialog holding the
   * editor in an iframe. Returns that frame once it has loaded.
   */
  async openLegacyEditor(usageKey: string): Promise<Frame> {
    await this.page
      .frameLocator(this.s.componentIframe)
      .locator(`[data-usage-id="${usageKey}"]`)
      .locator(COURSE_LIBRARY_SYNC_SELECTORS.iframeEditButton)
      .first()
      .click();
    const element = this.page.locator(LEGACY_EDITOR_SELECTORS.frame);
    await element.waitFor({ timeout: TIMEOUTS.navigation });
    const handle = await element.elementHandle();
    const frame = await handle?.contentFrame();
    await handle?.dispose();
    if (frame === null || frame === undefined) {
      throw new Error(`The editor for ${usageKey} opened no frame.`);
    }
    await frame.waitForLoadState('load', { timeout: TIMEOUTS.navigation });
    return frame;
  }

  /**
   * Clicks a legacy editor's save control and waits for the Studio handler it
   * posts to (`POST /xblock/<key>/handler/<handler>`), then — unless the editor
   * stays open after a save, as the recommender's does — for the dialog to
   * close. Returns the handler's response.
   */
  async saveLegacyEditor(
    frame: Frame,
    saveSelector: string,
    { handler = 'studio_submit', closes = true }: { handler?: string; closes?: boolean } = {},
  ): Promise<Response> {
    const response = await waitForWrite(
      this.page,
      {
        method: 'POST',
        predicate: (r) => new URL(r.url()).pathname.endsWith(`/handler/${handler}`),
        timeout: TIMEOUTS.studioSettingsSave,
      },
      () => frame.locator(saveSelector).click(),
    );
    if (closes) await this.legacyEditorClosed();
    return response;
  }

  /**
   * Opens an ORA's editor on its Settings tab, returning the editor's frame once
   * the tab has rendered its settings.
   */
  async openOraSettings(usageKey: string): Promise<Frame> {
    const editor = await this.openLegacyEditor(usageKey);
    // The MFE dialog's expand button sits over the tab's right side.
    await editor
      .locator(LEGACY_EDITOR_SELECTORS.oraSettingsTab)
      .click({ position: { x: 8, y: 8 } });
    await editor.locator(LEGACY_EDITOR_SELECTORS.oraSettingsLoaded).waitFor();
    return editor;
  }

  /**
   * Saves an ORA's editor (`update_editor_context`). A released ORA asks the
   * author to confirm first (a native dialog: changes affect only new
   * submissions); the author confirms, as they must for the save to happen.
   */
  async saveOraEditor(frame: Frame): Promise<Response> {
    const confirm = (dialog: Dialog) => void dialog.accept();
    this.page.on('dialog', confirm);
    try {
      return await this.saveLegacyEditor(frame, LEGACY_EDITOR_SELECTORS.oraSave, {
        handler: 'update_editor_context',
      });
    } finally {
      this.page.off('dialog', confirm);
    }
  }

  /** Closes a legacy editor without saving, through its own cancel control. */
  async closeLegacyEditor(frame: Frame): Promise<void> {
    await frame.locator(LEGACY_EDITOR_SELECTORS.close).first().click();
    await this.legacyEditorClosed();
  }

  private async legacyEditorClosed(): Promise<void> {
    await this.page
      .locator(LEGACY_EDITOR_SELECTORS.frame)
      .waitFor({ state: 'detached', timeout: TIMEOUTS.navigation });
  }

  async openUpdateAvailable(usageKey: string): Promise<void> {
    await this.iframeUpdateAvailableButton(usageKey).click();
    await this.page.locator(COURSE_LIBRARY_SYNC_SELECTORS.previewModal).waitFor();
  }

  // --- Clipboard -----------------------------------------------------------

  /**
   * Copies one component to the clipboard from its own three-dot menu inside the
   * component iframe ("Copy to Clipboard"), waiting for the content-staging write
   * the authoring MFE makes when the iframe reports the copy. Returns that
   * write's response — its body is the staged clipboard. `STUDIO-013`: the menu
   * is intermittently clipped by the iframe, and its items cannot be clicked.
   */
  async copyComponentToClipboard(usageKey: string): Promise<Response> {
    const header = this.page
      .frameLocator(this.s.componentIframe)
      .locator(this.s.componentHeader(usageKey))
      .first();
    await header.locator(this.s.componentActionsMenuButton).click();
    return waitForWrite(
      this.page,
      {
        method: 'POST',
        predicate: (r) => r.url().endsWith(CLIPBOARD_PATH),
        timeout: TIMEOUTS.studioSettingsSave,
      },
      () => header.locator(this.s.componentCopyItem).click(),
    );
  }

  /**
   * Opens an LTI 1.3 block's deep-linking launch ("Deep Linking Launch - Configure
   * tool") from its preview, and returns the window it opens on the tool. The
   * link is located by its target — the block's tool login URL (`oidcUrl`) —
   * not its text.
   */
  async openLtiDeepLinking(usageKey: string, oidcUrl: string): Promise<Page> {
    const link = this.component(usageKey).locator(this.s.linkTo(oidcUrl));
    const popup = this.page.context().waitForEvent('page', { timeout: TIMEOUTS.navigation });
    await link.click();
    const window = await popup;
    await window.waitForLoadState('load', { timeout: TIMEOUTS.navigation });
    return window;
  }

  /**
   * Duplicates one component in place from its own three-dot menu inside the
   * component iframe ("Duplicate"), waiting for the create it causes
   * (`POST /xblock/` with a `duplicate_source_locator`). Returns the copy's
   * usage key.
   */
  async duplicateComponent(usageKey: string): Promise<string> {
    const header = this.page
      .frameLocator(this.s.componentIframe)
      .locator(this.s.componentHeader(usageKey))
      .first();
    const item = header.locator(this.s.componentDuplicateItem);
    // The menu is the container page script's: until the component has
    // initialized, a click on its button opens nothing.
    await this.page
      .frameLocator(this.s.componentIframe)
      .locator(`${this.s.componentInitialized}[data-usage-id="${usageKey}"]`)
      .waitFor({ timeout: TIMEOUTS.navigation });
    const menuButton = header.locator(this.s.componentActionsMenuButton);
    await menuButton.click();
    if (!(await item.isVisible())) {
      // A click that landed while the script was still binding: open it again.
      await item.waitFor({ timeout: TIMEOUTS.expect }).catch(async (error: unknown) => {
        if (!(error instanceof errors.TimeoutError)) throw error;
        await menuButton.click();
      });
    }
    return this.createdBlockKey(`a duplicate of ${usageKey}`, () => item.click());
  }

  // --- Unit tabs, title and breadcrumbs -------------------------------------

  /** A sibling unit's tab above the unit: its `href` carries the key, its `title` the unit's name. */
  unitTab(unitUsageKey: string): Locator {
    return this.page.locator(`${this.s.unitTab}[href*="${unitUsageKey}"]`);
  }

  /** Clicks a sibling unit's tab — an in-app route — and waits for that unit's page. */
  async openUnitTab(unitUsageKey: string): Promise<void> {
    await this.unitTab(unitUsageKey).click();
    await this.page.waitForURL((u) => u.pathname.includes(`/container/${unitUsageKey}`));
    await this.header.waitFor();
  }

  /**
   * Renames the unit from its title: the title's edit button, the new name, and
   * Enter, waiting for the write to the unit (`PATCH /xblock/<unit>`).
   */
  async renameUnit(unitUsageKey: string, name: string): Promise<Response> {
    // The edit button shows while the title is hovered.
    await this.header.hover();
    await this.page.locator(this.s.unitTitleEditButton).click();
    const input = this.page.locator(this.s.unitTitleInput);
    await input.fill(name);
    return waitForWrite(
      this.page,
      {
        method: ['POST', 'PATCH'],
        urlIncludes: `${XBLOCK_PATH}${unitUsageKey}`,
        timeout: TIMEOUTS.studioSettingsSave,
      },
      () => input.press('Enter'),
    );
  }

  /** The status bar under the unit's title (publish badges, group access, discussions). */
  get statusBar(): Locator {
    return this.page.locator(this.s.statusBar);
  }

  /**
   * Restricts the unit to `groupId` of the group configuration named
   * `configurationName` (the test's own) from the Info sidebar's Settings tab,
   * and saves, waiting for the write to the unit (`POST /xblock/<unit>`).
   */
  async restrictUnitAccess(
    unitUsageKey: string,
    configurationName: string,
    groupId: number,
  ): Promise<Response> {
    await this.openSettings();
    await this.page.locator(this.s.groupTypeSelect).selectOption({ label: configurationName });
    await this.page.locator(this.s.settingsGroupCheckbox(groupId)).check();
    return waitForWrite(
      this.page,
      {
        method: ['POST', 'PATCH'],
        urlIncludes: `${XBLOCK_PATH}${unitUsageKey}`,
        timeout: TIMEOUTS.studioSettingsSave,
      },
      () => this.page.locator(this.s.settingsAccessSaveButton).click(),
    );
  }

  /** The sidebar's "Discard changes" (present while a published unit has unpublished changes). */
  get discardChangesButton(): Locator {
    return this.page.locator(this.s.discardChangesButton);
  }

  /**
   * Discards the unit's unpublished changes: "Discard changes", then the
   * confirmation's own, waiting for the write it fires (`discard_changes`).
   */
  async discardChanges(): Promise<Response> {
    await this.discardChangesButton.click();
    return waitForWrite(
      this.page,
      {
        method: ['POST', 'PATCH'],
        urlIncludes: `${XBLOCK_PATH}block-v1:`,
        timeout: TIMEOUTS.studioSettingsSave,
      },
      () => this.page.locator(this.s.discardConfirmButton).click(),
    );
  }

  /**
   * Copies this unit to the clipboard through the sidebar Item Menu's "Copy to
   * Clipboard" item (the first, non-danger item), waiting for the content-staging
   * write.
   */
  async copyToClipboard(): Promise<void> {
    await this.page.locator(this.s.itemMenuButton).click();
    await waitForWrite(
      this.page,
      {
        method: 'POST',
        predicate: (r) => r.url().endsWith(CLIPBOARD_PATH),
        timeout: TIMEOUTS.studioSettingsSave,
      },
      () => this.page.locator(this.s.itemMenuCopyItem).first().click(),
    );
  }
}
