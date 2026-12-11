import { expect, test } from '../../../src/fixtures';
import { testId } from '../../../src/reporting';
import { storedLanguagePreference, switchableLanguage } from '../../../src/steps';

/**
 * Switching the site language (TC-00066). The platform stores the choice as
 * the learner's `pref-lang` preference and serves pages in it; both are read
 * back after the UI makes the switch. Which language to switch to is taken
 * from what the page itself offers, never from a list in the suite — the first
 * one the LMS can also serve, since a frontend may offer languages the LMS has
 * no translation for (the frontend-base Account app offers its whole bundle).
 *
 * Account Settings' Site language is on every release; the frontend-base
 * shell's own language menu is covered in `language-menu.spec.ts`. Every
 * page served afterwards should declare the language in `<html lang>` (WCAG
 * 3.1.1); pages rendered by frontend-platform MFEs do not (`FP-001`), and
 * `chromeCase` marks that test an expected failure wherever one is read.
 *
 * The LMS copies the language cookie a signed-in request carries into
 * `pref-lang`, so the stored preference is read with the browser's session and
 * no language cookie (`storedLanguagePreference`); other readings go through
 * the browser's own request context (`page.request`).
 */
test.describe('Site language', { tag: ['@regression', '@authenticated'] }, () => {
  test(
    'switches from Account Settings',
    { tag: '@mfe-account', annotation: testId('TC-00066') },
    async ({
      page,
      playwright,
      config,
      accountSettingsPage,
      dashboardPage,
      chromeCase,
      signedInLearner,
    }) => {
      const { username } = signedInLearner.identity;
      await accountSettingsPage.goto();
      const { chrome } = await chromeCase.read();
      const { current, offered } = await accountSettingsPage.editSiteLanguage();
      const target = await switchableLanguage(
        playwright.request,
        config,
        chrome.languageCookieName!,
        current,
        offered,
      );
      expect(target, 'the site offers a second language the LMS serves').toBeDefined();

      await accountSettingsPage.saveSiteLanguage(target!);

      // The account stores the language and the session carries it. The
      // preference is read without the language cookie, since the LMS copies
      // the cookie a signed-in request carries into `pref-lang`.
      expect(
        await storedLanguagePreference(
          playwright.request,
          page.context(),
          config,
          username,
          chrome.languageCookieName!,
        ),
      ).toBe(target);
      await expect
        .poll(
          async () =>
            (await page.context().cookies()).find((c) => c.name === chrome.languageCookieName)
              ?.value,
        )
        .toBe(target);
      // The LMS serves the next page in it. Its `Content-Language` is the reading
      // every release shares: the legacy MFEs switch `dir` but leave
      // `<html lang>` as built.
      const next = await page.request.get(dashboardPage.url, { maxRedirects: 0 });
      expect(next.headers()['content-language']).toMatch(
        new RegExp(`^${target!.split('-')[0]}`, 'i'),
      );
    },
  );

  test(
    'every page served after the switch declares the language',
    {
      tag: ['@mfe-account', '@mfe-learner-dashboard', '@mfe-profile'],
      annotation: testId('TC-00066'),
    },
    async ({
      page,
      playwright,
      config,
      siteHeader,
      accountSettingsPage,
      dashboardPage,
      profilePage,
      chromeCase,
      signedInLearner,
    }) => {
      const { username } = signedInLearner.identity;
      await accountSettingsPage.goto();
      const { chrome } = await chromeCase.read();
      const { current, offered } = await accountSettingsPage.editSiteLanguage();
      const target = await switchableLanguage(
        playwright.request,
        config,
        chrome.languageCookieName!,
        current,
        offered,
      );
      expect(target, 'the site offers a second language the LMS serves').toBeDefined();
      await accountSettingsPage.saveSiteLanguage(target!);

      const readings = [];
      for (const [name, open] of [
        ['dashboard', () => dashboardPage.goto()],
        ['account', () => accountSettingsPage.goto()],
        ['profile', () => profilePage.goto(username)],
      ] as const) {
        await open();
        readings.push({
          page: name,
          generation: await siteHeader.generation(),
          lang: await page.locator('html').getAttribute('lang'),
        });
      }
      chromeCase.expectKnownDefects({
        generations: readings.map((reading) => reading.generation),
        signedIn: true,
        scenario: 'page-language',
      });
      const language = new RegExp(`^${target!.split('-')[0]}(-|$)`, 'i');
      expect(
        readings.filter((reading) => !language.test(reading.lang ?? '')),
        JSON.stringify(readings),
      ).toEqual([]);
    },
  );
});
