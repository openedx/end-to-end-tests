import { errors, type Locator, type Page } from '@playwright/test';

import { CHROME_SELECTORS, TIMEOUTS } from '../../../config';
import { LanguageMenuBlock } from './language-menu.block';

/**
 * Which frontend rendered a page's chrome — see `CHROME_SELECTORS`. Detected
 * from the page, never assumed from its app: the frontend-base conversion moves
 * apps from `legacy` to `shell` release by release.
 */
export type ChromeGeneration = 'shell' | 'legacy' | 'learning';

/**
 * The page header, over all three header generations: one set of locators, a
 * union per anchor, reading whichever header the page rendered. Locators and
 * readings only — specs own the assertions.
 */
export class HeaderBlock {
  readonly root: Locator;
  readonly logoLink: Locator;
  readonly logoImage: Locator;
  readonly mainLinks: Locator;
  readonly anonymousLinks: Locator;
  /** The signed-out "Sign in" / "Login" link, told apart from "Register" by its route. */
  readonly signInLink: Locator;
  /** The signed-out "Register for free" / "Sign Up" link. */
  readonly registerLink: Locator;
  readonly activeMainLink: Locator;
  readonly userMenuTrigger: Locator;
  readonly userMenuItems: Locator;
  readonly helpLink: Locator;
  readonly courseLockup: Locator;
  readonly menuToggle: Locator;
  readonly menuPanel: Locator;
  readonly accountMenuToggle: Locator;
  readonly accountMenuPanel: Locator;
  /**
   * The shell header's language menu dropdown, from the `sm` breakpoint up
   * (below it, the menu panel's collapsible is not covered).
   */
  readonly languageMenu: LanguageMenuBlock;

  constructor(private readonly page: Page) {
    this.root = page.locator(CHROME_SELECTORS.header).first();
    this.logoLink = this.root.locator(CHROME_SELECTORS.headerLogoLink).first();
    this.logoImage = this.logoLink.locator('img');
    this.mainLinks = this.root.locator(CHROME_SELECTORS.headerMainLink);
    this.anonymousLinks = this.root.locator(CHROME_SELECTORS.headerAnonymousLink);
    this.signInLink = this.anonymousLinks.and(page.locator('a[href*="login"]')).first();
    this.registerLink = this.anonymousLinks.and(page.locator('a[href*="register"]')).first();
    this.activeMainLink = this.root.locator(CHROME_SELECTORS.headerActiveMainLink);
    this.userMenuTrigger = this.root.locator(CHROME_SELECTORS.headerUserMenuTrigger).first();
    this.userMenuItems = page.locator(CHROME_SELECTORS.headerUserMenuItem);
    this.helpLink = this.root.locator(CHROME_SELECTORS.headerHelpLink);
    this.courseLockup = this.root.locator(CHROME_SELECTORS.headerCourseLockup);
    this.menuToggle = page.locator(CHROME_SELECTORS.headerMenuToggle).first();
    this.menuPanel = page.locator(CHROME_SELECTORS.headerMenuPanel);
    this.accountMenuToggle = page.locator(CHROME_SELECTORS.headerAccountMenuToggle).first();
    this.accountMenuPanel = page.locator(CHROME_SELECTORS.headerAccountMenuPanel);
    this.languageMenu = new LanguageMenuBlock(page, this.root);
  }

  /**
   * Which generation rendered this page's header. Waits for the header to have
   * rendered its controls (the account menu, or the signed-out buttons), so a
   * reading taken next sees the finished header — the learning header, for
   * one, mounts its Help link with the account menu, after the page's config.
   */
  async generation(): Promise<ChromeGeneration> {
    await this.root.waitFor();
    await this.userMenuTrigger.or(this.anonymousLinks.first()).first().waitFor();
    for (const generation of ['shell', 'learning', 'legacy'] as const) {
      if ((await this.page.locator(CHROME_SELECTORS.generation[generation]).count()) > 0) {
        return generation;
      }
    }
    // The union matched, so one of the three did; this keeps the type total.
    throw new Error('The page rendered a header none of the chrome generations recognises.');
  }

  /** The absolute URLs a set of links point at, in document order. */
  async hrefs(links: Locator): Promise<readonly string[]> {
    const base = this.page.url();
    const raw = await links.evaluateAll((anchors) =>
      anchors.map((anchor) => anchor.getAttribute('href') ?? ''),
    );
    return raw.map((href) => new URL(href, base).toString());
  }

  /**
   * The primary links a visitor can reach at the current width: the visible
   * ones, or — where the narrow layout hides them behind the menu toggle — the
   * ones that menu offers once opened.
   */
  async reachableMainLinks(): Promise<readonly string[]> {
    await this.root.waitFor();
    if ((await this.mainLinks.count()) > 0 || (await this.menuToggle.count()) === 0) {
      return this.hrefs(this.mainLinks);
    }
    await this.openMenu();
    return this.hrefs(this.menuPanel.locator('a[href]'));
  }

  /**
   * The signed-out calls to action ("Sign in", "Register") a visitor can reach
   * at the current width: the visible ones, or — where the narrow legacy layout
   * keeps them in its account menu — the ones that menu offers once opened.
   */
  async reachableAnonymousLinks(): Promise<readonly string[]> {
    await this.root.waitFor();
    if ((await this.anonymousLinks.count()) > 0 || (await this.accountMenuToggle.count()) === 0) {
      return this.hrefs(this.anonymousLinks);
    }
    await this.accountMenuToggle.click();
    const offered = this.accountMenuPanel.locator(CHROME_SELECTORS.headerAnonymousLink);
    await offered.first().waitFor();
    return this.hrefs(offered);
  }

  /** Opens the account menu and returns the URLs its items point at, in order. */
  async openUserMenu(): Promise<readonly string[]> {
    await this.userMenuTrigger.click();
    try {
      await this.userMenuItems.first().waitFor({ timeout: TIMEOUTS.optionalOverlay });
    } catch (error) {
      if (!(error instanceof errors.TimeoutError)) throw error;
      // A click that lands while the header is still hydrating opens nothing;
      // the trigger is then live, and a second click opens the menu.
      await this.userMenuTrigger.click();
      await this.userMenuItems.first().waitFor();
    }
    return this.hrefs(this.userMenuItems);
  }

  /**
   * Follows the account-menu item pointing at `url` (a trailing slash on either
   * side aside), opening the menu first unless it already is: the trigger
   * toggles, so a second click on an open menu closes it under the item being
   * clicked (the item animates out, then detaches).
   */
  async followUserMenuItem(url: string): Promise<void> {
    const bare = (href: string) => href.replace(/\/$/, '');
    const open = await this.userMenuItems.first().isVisible();
    const hrefs = open ? await this.hrefs(this.userMenuItems) : await this.openUserMenu();
    const index = hrefs.map(bare).indexOf(bare(url));
    if (index < 0) throw new Error(`The account menu has no item pointing at ${url}.`);
    await this.follow(this.userMenuItems.nth(index));
  }

  /** Opens the narrow layout's menu and waits for its panel. */
  async openMenu(): Promise<void> {
    await this.menuToggle.click();
    await this.menuPanel.first().waitFor({ state: 'attached' });
  }

  /** Follows a header link and waits until the page has left for its target. */
  async follow(link: Locator): Promise<void> {
    const from = this.page.url();
    await link.click();
    await this.page.waitForURL((url) => url.toString() !== from);
  }

  /**
   * The header's link to the learner's dashboard from a page that is not the
   * dashboard: the legacy header's "Courses" (its first primary link), the
   * shell's logo — the shell renders primary links on the dashboard only
   * (`BASE-007`).
   */
  dashboardLink(generation: ChromeGeneration): Locator {
    return generation === 'shell' ? this.logoLink : this.mainLinks.first();
  }

  /** The rendered height of the header's logo. */
  async logoHeight(): Promise<number> {
    const box = await this.logoImage.boundingBox();
    return box?.height ?? 0;
  }
}
