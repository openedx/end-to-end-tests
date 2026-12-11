import { errors, type Locator, type Page } from '@playwright/test';

import { CHROME_SELECTORS, languageMenuItems, TIMEOUTS } from '../../../config';

/** What a language menu offers: every language's code, in order, and the active one's. */
export interface OfferedLanguages {
  readonly codes: readonly string[];
  readonly active: string | undefined;
}

/**
 * The frontend-base shell's language menu, in the header or the footer. Every
 * reading is a language code taken from the menu's own markup (each name is
 * marked with its `lang`), never a language's name. Locators and actions only.
 */
export class LanguageMenuBlock {
  /** The toggle — the visible one, as the header holds one per layout. */
  readonly toggle: Locator;

  constructor(
    private readonly page: Page,
    scope: Locator,
  ) {
    this.toggle = scope
      .locator(CHROME_SELECTORS.languageMenuToggle)
      .filter({ visible: true })
      .first();
  }

  /** The language the toggle shows as current: its label's `lang`. */
  async current(): Promise<string | null> {
    return this.toggle.locator(CHROME_SELECTORS.languageMenuCurrent).getAttribute('lang');
  }

  /** Opens the menu, reads what it offers, and closes it again. */
  async offered(): Promise<OfferedLanguages> {
    const items = this.page.locator(languageMenuItems(await this.open()));
    const offered = await items.evaluateAll((links) => ({
      codes: links.map((link) => link.getAttribute('lang') ?? ''),
      active:
        links.find((link) => link.classList.contains('active'))?.getAttribute('lang') ?? undefined,
    }));
    await this.page.keyboard.press('Escape');
    await items.first().waitFor({ state: 'hidden' });
    return offered;
  }

  /**
   * Picks `code` and waits for the LMS writes it causes: the session's
   * language (`PATCH /lang_pref/update_language`) and, when `signedIn`, the
   * account's `pref-lang`.
   */
  async choose(
    code: string,
    { lmsBaseUrl, signedIn }: { readonly lmsBaseUrl: string; readonly signedIn: boolean },
  ): Promise<void> {
    const toggleId = await this.open();
    const written = (path: string) =>
      this.page.waitForResponse(
        (r) => r.url().startsWith(`${lmsBaseUrl}${path}`) && r.request().method() === 'PATCH',
      );
    const writes = [written('/lang_pref/update_language')];
    if (signedIn) writes.push(written('/api/user/v1/preferences/'));
    await this.page.locator(languageMenuItems(toggleId, code)).click();
    await Promise.all(writes);
  }

  /** Opens the menu and returns its toggle's id, which labels the menu. */
  private async open(): Promise<string> {
    const toggleId = (await this.toggle.getAttribute('id')) ?? '';
    const firstItem = this.page.locator(languageMenuItems(toggleId)).first();
    await this.toggle.click();
    try {
      await firstItem.waitFor({ timeout: TIMEOUTS.optionalOverlay });
    } catch (error) {
      if (!(error instanceof errors.TimeoutError)) throw error;
      // A click that lands while the shell is still hydrating opens nothing;
      // the toggle is then live, and a second click opens the menu.
      await this.toggle.click();
      await firstItem.waitFor();
    }
    return toggleId;
  }
}
