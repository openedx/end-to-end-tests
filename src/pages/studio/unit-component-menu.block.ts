import {
  errors,
  type FrameLocator,
  type Locator,
  type Page,
  type Response,
} from '@playwright/test';

import {
  STUDIO_SIDEBAR_SELECTORS,
  STUDIO_UNIT_PAGE_SELECTORS,
  TIMEOUTS,
  type AppConfig,
} from '../../config';
import { ApiError, CLIPBOARD_PATH, XBLOCK_PATH } from '../../api';
import { waitForWrite } from './wait-for-write';

/**
 * A component's own three-dot "Actions" menu inside the unit page's component
 * iframe (the legacy `studio_xblock_wrapper.html` menu), and the authoring
 * MFE dialogs its items open: Duplicate, Copy to Clipboard, Move (the MFE's
 * move dialog and its "moved" alert with "Undo move"), Delete (the MFE's
 * confirmation), Manage Access (the MFE's access dialog), Unlink from Library.
 *
 * The sidebar's menu for a selected component is `AuthoringSidebar`'s; this is
 * the path through the iframe. Locators and single-surface actions; every
 * action waits for the write it causes and returns it.
 *
 * `STUDIO-013`: about half the time the opened menu stays clipped inside the
 * iframe (the MFE is never asked to grow it), and its items, while visible,
 * cannot be clicked: the header's own action list intercepts the pointer. An
 * item is therefore activated from the keyboard (Enter on the focused item),
 * which reaches it whichever way the menu rendered. The mouse path itself is
 * held by TC-00222's `fixme` (`components/clipboard.spec.ts`).
 */
export class UnitComponentMenu {
  private readonly s = STUDIO_UNIT_PAGE_SELECTORS;
  private readonly frame: FrameLocator;

  constructor(
    private readonly page: Page,
    config: AppConfig,
  ) {
    void config;
    this.frame = page.frameLocator(this.s.componentIframe);
  }

  /** One component's header in the iframe (its title, Edit and the menu). */
  private header(usageKey: string): Locator {
    return this.frame.locator(this.s.componentHeader(usageKey)).first();
  }

  /**
   * Opens a component's menu and activates one of its items. Waits for the
   * component's script to have initialized it first: until then a click on
   * the menu button opens nothing.
   */
  private async choose(usageKey: string, item: string): Promise<void> {
    await this.frame
      .locator(`${this.s.componentInitialized}[data-usage-id="${usageKey}"]`)
      .waitFor({ timeout: TIMEOUTS.navigation });
    const header = this.header(usageKey);
    const button = header.locator(this.s.componentActionsMenuButton);
    const menu = header.locator(this.s.componentActionsMenuOpen);
    await button.click();
    // A click that lands while the page script is still binding opens nothing:
    // open it again then (a second click on an open menu would close it).
    await menu.waitFor({ timeout: TIMEOUTS.optionalOverlay }).catch(async (error: unknown) => {
      if (!(error instanceof errors.TimeoutError)) throw error;
      await button.click();
      await menu.waitFor();
    });
    await menu.locator(item).press('Enter');
  }

  /** "Duplicate": waits for the create (`POST /xblock/`) and returns the copy's usage key. */
  async duplicate(usageKey: string): Promise<string> {
    const response = await waitForWrite(
      this.page,
      {
        method: 'POST',
        predicate: (r) => new URL(r.url()).pathname === XBLOCK_PATH,
        timeout: TIMEOUTS.contentWrite,
      },
      () => this.choose(usageKey, this.s.componentDuplicateItem),
    );
    const body = (await response.json()) as { locator?: string };
    if (!response.ok() || body.locator === undefined) {
      throw new ApiError(`Duplicating ${usageKey} failed (HTTP ${response.status()}).`, {
        status: response.status(),
        url: response.url(),
        body: JSON.stringify(body).slice(0, 500),
      });
    }
    return body.locator;
  }

  /**
   * "Copy to Clipboard": waits for the content-staging write and returns it.
   * Chosen a second time when the first produces no write: in about one run
   * in ten (measured on `main`, 2026-12-03) the item's Enter reached the page
   * and nothing was copied, the same menu `STUDIO-013` is about.
   */
  async copy(usageKey: string): Promise<Response> {
    const copied = (timeout: number) =>
      waitForWrite(
        this.page,
        { method: 'POST', predicate: (r) => r.url().endsWith(CLIPBOARD_PATH), timeout },
        () => this.choose(usageKey, this.s.componentCopyItem),
      );
    return copied(TIMEOUTS.optionalOverlay * 2).catch((error: unknown) => {
      if (!(error instanceof errors.TimeoutError)) throw error;
      return copied(TIMEOUTS.studioSettingsSave);
    });
  }

  /** "Delete": confirms the MFE's dialog and waits for the `DELETE /xblock/<key>`. */
  async delete(usageKey: string): Promise<Response> {
    await this.choose(usageKey, this.s.componentDeleteItem);
    return waitForWrite(
      this.page,
      {
        method: 'DELETE',
        urlIncludes: `${XBLOCK_PATH}${usageKey}`,
        timeout: TIMEOUTS.contentWrite,
      },
      () => this.page.locator(this.s.confirmDialogAction).click(),
    );
  }

  /**
   * "Move": drills down the MFE's move dialog by each ancestor's name (section,
   * subsection, then the target unit — the test's own data) and confirms,
   * waiting for the `PATCH /xblock/` that moves the component.
   */
  async moveTo(usageKey: string, path: readonly string[]): Promise<Response> {
    await this.choose(usageKey, this.s.componentMoveItem);
    const sidebar = STUDIO_SIDEBAR_SELECTORS;
    await this.page.locator(sidebar.moveDialog).waitFor();
    // The dialog can redraw its list while the course tree is still loading,
    // which takes the entry being clicked away, or lands back on the top level
    // after the last click: start the drill-down over then. "Move" enables
    // once the target unit is open.
    const drill = async (): Promise<void> => {
      for (const name of path) {
        await this.page
          .locator(sidebar.moveDialogItem)
          .filter({ has: this.page.getByText(name, { exact: true }) })
          .first()
          .click({ timeout: TIMEOUTS.optionalOverlay });
      }
    };
    const enabled = this.page.locator(`${sidebar.moveDialogConfirm}:not([disabled])`);
    await drill().catch(() => drill());
    await enabled.waitFor({ timeout: TIMEOUTS.optionalOverlay }).catch(async (error: unknown) => {
      if (!(error instanceof errors.TimeoutError)) throw error;
      await drill();
      await enabled.waitFor();
    });
    return waitForWrite(
      this.page,
      {
        method: 'PATCH',
        predicate: (r) => new URL(r.url()).pathname === XBLOCK_PATH,
        timeout: TIMEOUTS.contentWrite,
      },
      () => this.page.locator(sidebar.moveDialogConfirm).click(),
    );
  }

  /** The MFE's move dialog (open while a move is being chosen). */
  get moveDialog(): Locator {
    return this.page.locator(STUDIO_SIDEBAR_SELECTORS.moveDialog);
  }

  /** The "moved" success alert the unit page shows after a move. */
  get movedAlert(): Locator {
    return this.page.locator(this.s.movedAlert);
  }

  /** The moved alert's "Undo move": waits for the `PATCH /xblock/` that moves the component back. */
  async undoMove(): Promise<Response> {
    return waitForWrite(
      this.page,
      {
        method: 'PATCH',
        predicate: (r) => new URL(r.url()).pathname === XBLOCK_PATH,
        timeout: TIMEOUTS.contentWrite,
      },
      () => this.page.locator(this.s.movedAlertAction).first().click(),
    );
  }

  /**
   * "Unlink from Library" (on a library-linked component): confirms the MFE's
   * dialog and waits for the link's removal (`DELETE …/downstreams/<key>`).
   */
  async unlink(usageKey: string): Promise<Response> {
    await this.choose(usageKey, this.s.componentUnlinkItem);
    return waitForWrite(
      this.page,
      {
        method: 'DELETE',
        predicate: (r) => decodeURIComponent(r.url()).includes(`/downstreams/${usageKey}`),
        timeout: TIMEOUTS.contentWrite,
      },
      () => this.page.locator(this.s.confirmDialogAction).click(),
    );
  }

  /** "Manage Access": opens the MFE's access dialog for the component. */
  async openAccess(usageKey: string): Promise<void> {
    await this.choose(usageKey, this.s.componentAccessItem);
    await this.accessDialog.waitFor();
  }

  /** The MFE's access dialog ("Editing access for: …"). */
  get accessDialog(): Locator {
    return this.page.locator(this.s.configureModal);
  }

  /** The access dialog's restriction type select (its options are the group configurations). */
  get accessGroupTypeSelect(): Locator {
    return this.page.locator(this.s.configureGroupTypeSelect);
  }

  /** One group's checkbox in the access dialog, by group id. */
  accessGroupCheckbox(groupId: number): Locator {
    return this.page.locator(this.s.configureGroupCheckbox(groupId));
  }

  /**
   * Restricts the component to `groupId` of the configuration named
   * `configurationName` (the test's own) in the open access dialog, and saves,
   * waiting for the write to the component (`POST /xblock/<key>`).
   */
  async restrictAccess(
    usageKey: string,
    configurationName: string,
    groupId: number,
  ): Promise<Response> {
    await this.accessGroupTypeSelect.selectOption({ label: configurationName });
    await this.accessGroupCheckbox(groupId).check();
    return waitForWrite(
      this.page,
      {
        method: ['POST', 'PATCH'],
        urlIncludes: `${XBLOCK_PATH}${usageKey}`,
        timeout: TIMEOUTS.contentWrite,
      },
      () => this.page.locator(this.s.configureSaveButton).click(),
    );
  }

  /** The MFE's confirmation dialog a Delete or Unlink opens. */
  get confirmDialog(): Locator {
    return this.page.locator('[role="dialog"]').filter({
      has: this.page.locator(this.s.confirmDialogAction),
    });
  }
}
