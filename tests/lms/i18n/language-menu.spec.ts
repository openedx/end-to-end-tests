import type { Page } from '@playwright/test';

import { checkA11y } from '../../../src/a11y';
import { provisionLearnerSession } from '../../../src/accounts';
import { fetchPreferences } from '../../../src/api';
import { hasAuthenticatedSession } from '../../../src/auth';
import { CHROME_SELECTORS, type AppConfig } from '../../../src/config';
import { expect, test } from '../../../src/fixtures';
import { testId } from '../../../src/reporting';
import {
  languageDirection,
  signIn,
  signOut,
  storedLanguagePreference,
  switchableLanguage,
} from '../../../src/steps';

/**
 * Switching the site language from the frontend-base shell's language menu
 * (TC-00066): what the menu shows, where a choice is kept, and how it carries
 * across signing in and out, other devices, and Account Settings.
 *
 * The behaviour asserted is the platform's, from the shell's
 * `updateSiteLanguage` and the LMS's language middleware:
 *
 * - With nothing chosen, the shell follows the browser's language, and
 *   nothing is stored. (The LMS follows `Accept-Language` only for the
 *   languages the operator has released, `DarkLangConfig`, so it is not
 *   asserted there.)
 * - A choice applies at once and is kept in the language cookie, signed in or
 *   not; a signed-in choice is also the account's `pref-lang`.
 * - Signing in carries a choice made while signed out into the account,
 *   replacing whatever it held; signing in on a browser with no choice of its
 *   own gives that browser the account's.
 * - Signing out keeps the language the session was in.
 *
 * Which language to switch to is taken from what the menu offers (each item is
 * marked with its code, `lang`), never from a list in the suite: the first one
 * the LMS can also serve, right-to-left where the site offers one, so the
 * switch shows in the page's `dir` too. The menu itself is only in the shell,
 * hence `@frontend-base`.
 *
 * The LMS copies the language cookie a signed-in request carries into
 * `pref-lang`, so reading the preference on any context holding a language
 * cookie reports that cookie. The stored preference is read with the
 * browser's session and no language cookie (`storedLanguagePreference`), and
 * the cookie is read on its own.
 */

/** The language cookie's value in `page`'s browser. */
async function languageCookie(page: Page, name: string): Promise<string | undefined> {
  return (await page.context().cookies()).find((cookie) => cookie.name === name)?.value;
}

/**
 * The language the LMS serves `page`'s session in: the `Content-Language` of
 * its dashboard (a redirect, signed out, answers in the language too).
 */
async function lmsLanguage(page: Page, config: AppConfig): Promise<string | undefined> {
  const response = await page.request.get(`${config.baseUrls.lms}/dashboard`, { maxRedirects: 0 });
  return response.headers()['content-language'];
}

/** Matches a language tag with the same primary language as `code`. */
function samePrimaryLanguage(code: string): RegExp {
  return new RegExp(`^${code.split('-')[0]}(-|$)`, 'i');
}

test.describe('Site language menu', { tag: ['@regression', '@frontend-base'] }, () => {
  test(
    "follows the browser's language until one is chosen",
    { annotation: testId('TC-00066') },
    async ({
      playwright,
      config,
      catalogHomePage,
      siteHeader,
      chromeCase,
      newSignedOutBrowser,
    }) => {
      await catalogHomePage.goto();
      const { chrome } = await chromeCase.read();
      const cookieName = chrome.languageCookieName!;
      const offered = await siteHeader.languageMenu.offered();
      const target = await switchableLanguage(
        playwright.request,
        config,
        cookieName,
        offered.active ?? '',
        offered.codes,
      );
      expect(target, 'the menu offers a second language the LMS serves').toBeDefined();

      // A browser set to that language, with nothing chosen on the site.
      const visitor = await newSignedOutBrowser({ locale: target! });
      await visitor.page.goto(catalogHomePage.url);

      await expect(visitor.page.locator('html')).toHaveAttribute('lang', target!);
      await expect.poll(() => visitor.header.languageMenu.current()).toBe(target);
      // Following the browser is not a choice: nothing is stored.
      expect(await languageCookie(visitor.page, cookieName)).toBeUndefined();
    },
  );

  test(
    'a choice made signed out applies at once and is kept',
    { annotation: testId('TC-00066') },
    async ({ page, playwright, config, catalogHomePage, siteHeader, siteFooter, chromeCase }) => {
      await catalogHomePage.goto();
      const { chrome } = await chromeCase.read();
      const cookieName = chrome.languageCookieName!;
      const offered = await siteHeader.languageMenu.offered();
      const target = await switchableLanguage(
        playwright.request,
        config,
        cookieName,
        offered.active ?? '',
        offered.codes,
        { preferRightToLeft: true },
      );
      expect(target, 'the menu offers a second language the LMS serves').toBeDefined();

      await siteHeader.languageMenu.open();
      await checkA11y(page, { label: 'language-menu', include: CHROME_SELECTORS.languageMenuOpen });
      await siteHeader.languageMenu.close();

      await siteHeader.languageMenu.choose(target!, {
        lmsBaseUrl: config.baseUrls.lms,
        signedIn: false,
      });

      // At once, without a reload: the page, its direction and both menus.
      const html = page.locator('html');
      await expect(html).toHaveAttribute('lang', target!);
      await expect(html).toHaveAttribute('dir', languageDirection(target!));
      expect(await siteHeader.languageMenu.current()).toBe(target);
      expect(await siteFooter.languageMenu.current()).toBe(target);
      expect(await languageCookie(page, cookieName)).toBe(target);

      // Kept: the next page is in it, and the LMS serves it too.
      await catalogHomePage.goto();
      await expect(html).toHaveAttribute('lang', target!);
      expect((await siteHeader.languageMenu.offered()).active).toBe(target);
      expect(await lmsLanguage(page, config)).toMatch(samePrimaryLanguage(target!));
    },
  );

  test(
    'a choice made signed out is carried into the account on signing in',
    { annotation: testId('TC-00066') },
    async ({ page, request, playwright, config, catalogHomePage, siteHeader, chromeCase }) => {
      const identity = await provisionLearnerSession(request, config);
      const before = (await fetchPreferences(request, config, identity.username))['pref-lang'];

      await catalogHomePage.goto();
      const { chrome } = await chromeCase.read();
      const cookieName = chrome.languageCookieName!;
      const offered = await siteHeader.languageMenu.offered();
      const target = await switchableLanguage(
        playwright.request,
        config,
        cookieName,
        before ?? offered.active ?? '',
        offered.codes,
      );
      expect(target, 'the menu offers a language the account is not in').toBeDefined();
      await siteHeader.languageMenu.choose(target!, {
        lmsBaseUrl: config.baseUrls.lms,
        signedIn: false,
      });

      await signIn(page, config, { emailOrUsername: identity.email, password: identity.password });

      // The account now holds the choice, not the language it held before.
      await expect
        .poll(() =>
          storedLanguagePreference(
            playwright.request,
            page.context(),
            config,
            identity.username,
            cookieName,
          ),
        )
        .toBe(target);
      expect(await languageCookie(page, cookieName)).toBe(target);
      await expect(page.locator('html')).toHaveAttribute('lang', target!);
    },
  );

  test(
    'a choice made signed in is saved to the account and applies at once',
    {
      tag: ['@authenticated', '@mfe-learner-dashboard', '@mfe-account'],
      annotation: testId('TC-00066'),
    },
    async ({
      page,
      playwright,
      config,
      dashboardPage,
      accountSettingsPage,
      siteHeader,
      siteFooter,
      chromeCase,
      signedInLearner,
    }) => {
      const { username } = signedInLearner.identity;
      await dashboardPage.goto();
      const { chrome } = await chromeCase.read();
      const cookieName = chrome.languageCookieName!;
      const offered = await siteHeader.languageMenu.offered();
      const target = await switchableLanguage(
        playwright.request,
        config,
        cookieName,
        offered.active ?? '',
        offered.codes,
      );
      expect(target, 'the menu offers a second language the LMS serves').toBeDefined();

      await siteHeader.languageMenu.choose(target!, {
        lmsBaseUrl: config.baseUrls.lms,
        signedIn: true,
      });

      // Read first, before any later request could carry the new cookie into it.
      expect(
        await storedLanguagePreference(
          playwright.request,
          page.context(),
          config,
          username,
          cookieName,
        ),
      ).toBe(target);
      expect(await languageCookie(page, cookieName)).toBe(target);
      await expect(page.locator('html')).toHaveAttribute('lang', target!);
      expect(await siteFooter.languageMenu.current()).toBe(target);
      expect(await lmsLanguage(page, config)).toMatch(samePrimaryLanguage(target!));

      // Account Settings agrees with the menu.
      await accountSettingsPage.goto();
      await expect(page.locator('html')).toHaveAttribute('lang', target!);
      expect((await accountSettingsPage.editSiteLanguage()).current).toBe(target);
    },
  );

  test(
    'a choice made in Account Settings shows in the menus',
    {
      tag: ['@authenticated', '@mfe-account', '@mfe-learner-dashboard'],
      annotation: testId('TC-00066'),
    },
    async ({
      page,
      playwright,
      config,
      accountSettingsPage,
      dashboardPage,
      siteHeader,
      siteFooter,
      chromeCase,
      signedInLearner,
    }) => {
      await accountSettingsPage.goto();
      const { chrome } = await chromeCase.read();
      const cookieName = chrome.languageCookieName!;
      const { current, offered } = await accountSettingsPage.editSiteLanguage();
      // Account Settings and the menu offer the same languages.
      expect((await siteHeader.languageMenu.offered()).codes).toEqual(offered);
      const target = await switchableLanguage(
        playwright.request,
        config,
        cookieName,
        current,
        offered,
      );
      expect(target, 'the site offers a second language the LMS serves').toBeDefined();

      await accountSettingsPage.saveSiteLanguage(target!);

      // Read first, before any later request could carry the new cookie into it.
      expect(
        await storedLanguagePreference(
          playwright.request,
          page.context(),
          config,
          signedInLearner.identity.username,
          cookieName,
        ),
      ).toBe(target);
      expect(await siteHeader.languageMenu.current()).toBe(target);
      expect(await siteFooter.languageMenu.current()).toBe(target);
      await dashboardPage.goto();
      await expect(page.locator('html')).toHaveAttribute('lang', target!);
      expect((await siteHeader.languageMenu.offered()).active).toBe(target);
    },
  );

  test(
    'signing out keeps the language',
    { tag: ['@authenticated', '@mfe-learner-dashboard'], annotation: testId('TC-00066') },
    async ({
      page,
      playwright,
      config,
      dashboardPage,
      catalogHomePage,
      siteHeader,
      chromeCase,
      signedInLearner,
    }) => {
      await dashboardPage.goto();
      const { chrome } = await chromeCase.read();
      const cookieName = chrome.languageCookieName!;
      const offered = await siteHeader.languageMenu.offered();
      const target = await switchableLanguage(
        playwright.request,
        config,
        cookieName,
        offered.active ?? '',
        offered.codes,
      );
      expect(target, 'the menu offers a second language the LMS serves').toBeDefined();
      await siteHeader.languageMenu.choose(target!, {
        lmsBaseUrl: config.baseUrls.lms,
        signedIn: true,
      });

      await signOut(page, config, signedInLearner.identity.username);

      expect(
        hasAuthenticatedSession(await page.context().cookies(), config.jwtCookieHeaderPayload),
      ).toBe(false);
      expect(await languageCookie(page, cookieName)).toBe(target);
      await catalogHomePage.goto();
      await expect(page.locator('html')).toHaveAttribute('lang', target!);
      expect(await siteHeader.languageMenu.current()).toBe(target);
      expect(await lmsLanguage(page, config)).toMatch(samePrimaryLanguage(target!));
    },
  );

  test(
    "the account's language follows it to another browser",
    { tag: ['@authenticated', '@mfe-learner-dashboard'], annotation: testId('TC-00066') },
    async ({
      playwright,
      config,
      dashboardPage,
      siteHeader,
      chromeCase,
      signedInLearner,
      newSignedOutBrowser,
    }) => {
      await dashboardPage.goto();
      const { chrome } = await chromeCase.read();
      const cookieName = chrome.languageCookieName!;
      const offered = await siteHeader.languageMenu.offered();
      const target = await switchableLanguage(
        playwright.request,
        config,
        cookieName,
        offered.active ?? '',
        offered.codes,
      );
      expect(target, 'the menu offers a second language the LMS serves').toBeDefined();
      await siteHeader.languageMenu.choose(target!, {
        lmsBaseUrl: config.baseUrls.lms,
        signedIn: true,
      });

      // Another browser, in the site's default language, with nothing chosen.
      const other = await newSignedOutBrowser();
      const { identity } = signedInLearner;
      await signIn(other.page, config, {
        emailOrUsername: identity.email,
        password: identity.password,
      });

      await expect.poll(() => languageCookie(other.page, cookieName)).toBe(target);
      await other.page.goto(dashboardPage.url);
      await expect(other.page.locator('html')).toHaveAttribute('lang', target!);
      expect(await other.header.languageMenu.current()).toBe(target);
    },
  );
});
