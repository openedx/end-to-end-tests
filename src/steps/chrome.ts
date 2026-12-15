import type { APIRequest, APIRequestContext, BrowserContext, Page } from '@playwright/test';

import { newCleanRequestContext } from '../auth';
import { mfeMountPath, registrableDomain, type AppConfig } from '../config';
import {
  fetchChromeConfig,
  fetchPreferences,
  lmsServesLanguage,
  type ChromeConfig,
  type ChromeConfigSource,
} from '../api';
import type { ChromeGeneration, HeaderBlock } from '../pages/lms/chrome/header.block';

/**
 * Site-chrome readings: which frontend rendered a page's header and footer,
 * and the configuration that decided what they offer.
 *
 * The header and footer are asserted against the target's own configuration,
 * never against a list of labels (a Help link exists iff `SUPPORT_URL` is set,
 * the catalog link iff discovery is on), so the specs hold on any provider's
 * install. Where that configuration is read follows from the generation the
 * page rendered — a legacy MFE reads `mfe_config` for its own app, the
 * frontend-base shell reads the site config — so the oracle moves with an app
 * when it joins the shell.
 */
export interface PageChrome {
  readonly generation: ChromeGeneration;
  readonly chrome: ChromeConfig;
}

/** Where a page's chrome read its configuration, given what it rendered. */
export function chromeConfigSourceFor(
  generation: ChromeGeneration,
  pageUrl: string,
  config: AppConfig,
): ChromeConfigSource {
  if (generation === 'shell') return { kind: 'shell' };
  // A legacy MFE is served under its own path on the MFE host (`/learning/…`,
  // `/profile/…`); that path segment is the `mfe` its config is requested for.
  // The learning MFE may be mounted elsewhere (LEARNING_MFE_URL), and is still
  // configured as `learning` there. At the root of the apps origin it shares,
  // its path cannot tell it from the other MFEs, so a root mount counts only
  // on an origin of its own.
  const url = new URL(pageUrl);
  const appsOrigin = new URL(config.baseUrls.apps).origin;
  const learning = new URL(config.mfeUrls.learning);
  const learningPath = mfeMountPath(config.mfeUrls.learning);
  const underLearning =
    url.origin === learning.origin &&
    (learningPath !== '' || learning.origin !== appsOrigin) &&
    (url.pathname === learningPath || url.pathname.startsWith(`${learningPath}/`));
  const mfe = underLearning
    ? 'learning'
    : url.origin === appsOrigin
      ? (url.pathname.split('/').find((segment) => segment !== '') ?? '')
      : '';
  return { kind: 'legacy', mfe };
}

/** Detects the page's chrome generation and reads the configuration behind it. */
export async function readPageChrome(
  page: Page,
  header: HeaderBlock,
  request: APIRequestContext,
  config: AppConfig,
): Promise<PageChrome> {
  const generation = await header.generation();
  const chrome = await fetchChromeConfig(
    request,
    config,
    chromeConfigSourceFor(generation, page.url(), config),
  );
  return { generation, chrome };
}

/** What a signed-out visitor's header offers, derived from the configuration. */
export interface AnonymousHeaderExpectation {
  /** The catalog ("Explore courses") link, where discovery is on. */
  readonly mainLinks: number;
  /** Sign in and register. */
  readonly callsToAction: number;
}

export function anonymousHeaderExpectation(chrome: ChromeConfig): AnonymousHeaderExpectation {
  return { mainLinks: chrome.courseDiscovery ? 1 : 0, callsToAction: 2 };
}

/**
 * The primary links a signed-in learner's header shows away from the dashboard
 * (the profile, say): the legacy header's "Courses"; none in the frontend-base
 * shell, whose primary links are the dashboard app's and render only on the
 * dashboard (`BASE-007`).
 */
export function offDashboardMainLinks(generation: ChromeGeneration): number {
  return generation === 'shell' ? 0 : 1;
}

/**
 * What a chrome case is checking, so a known defect marks only the tests it
 * breaks (the Help link's absence, say, and not its presence).
 */
export type ChromeScenario = 'no-help-link' | 'logo-consistency' | 'navigation' | 'page-language';

/**
 * A chrome defect the suite knows about, tied to the generation (and layout)
 * that has it — not to a release or an app — so it stops applying on its own
 * the day the page moves to a frontend without it.
 */
export interface KnownChromeDefect {
  /** The finding in `docs/findings.md`. */
  readonly id: string;
  /** The BTR cases whose assertion the defect breaks. */
  readonly cases: readonly string[];
  readonly applies: (context: ChromeDefectContext) => boolean;
  readonly reason: string;
}

export interface ChromeDefectContext {
  /** The generation of every page the test read (one, for a single-page case). */
  readonly generations: readonly ChromeGeneration[];
  readonly viewportWidth: number;
  readonly signedIn: boolean;
  readonly scenario: ChromeScenario;
}

/** The widest viewport at which the shell header shows its narrow layout. */
const SHELL_NARROW_MAX_WIDTH = 768;

export const KNOWN_CHROME_DEFECTS: readonly KnownChromeDefect[] = [
  {
    id: 'BASE-005',
    cases: ['TC-00061'],
    applies: ({ generations, viewportWidth, signedIn, scenario }) =>
      scenario === 'navigation' &&
      generations.includes('shell') &&
      !signedIn &&
      viewportWidth <= SHELL_NARROW_MAX_WIDTH,
    reason:
      'BASE-005: the frontend-base shell header menu never shows the apps’ primary links at narrow widths (frontend-base#322), so the catalog link is unreachable',
  },
  {
    id: 'LEARN-002',
    cases: ['TC-00020', 'TC-00021'],
    applies: ({ generations, scenario }) =>
      scenario === 'no-help-link' && generations.includes('learning'),
    reason:
      'LEARN-002: the learning header renders its Help link with href="null" when SUPPORT_URL is unset, instead of leaving it out (frontend-component-header#685)',
  },
  {
    id: 'BASE-004',
    cases: ['TC-00060'],
    applies: ({ generations, scenario }) =>
      scenario === 'logo-consistency' &&
      generations.includes('shell') &&
      generations.some((generation) => generation !== 'shell'),
    reason:
      'BASE-004: the frontend-base shell and the legacy headers size the header and footer logos differently, so a site mixing them is inconsistent',
  },
  {
    id: 'FP-001',
    cases: ['TC-00066'],
    applies: ({ generations, scenario }) =>
      scenario === 'page-language' && generations.some((generation) => generation !== 'shell'),
    reason:
      'FP-001: MFEs built on frontend-platform switch `dir` to the chosen language but leave `<html lang>` as built ("en-us")',
  },
];

/** The known defects that apply to a test carrying `caseIds` in this context. */
export function knownChromeDefects(
  context: ChromeDefectContext,
  caseIds: readonly string[],
): readonly KnownChromeDefect[] {
  return KNOWN_CHROME_DEFECTS.filter(
    (defect) => defect.cases.some((id) => caseIds.includes(id)) && defect.applies(context),
  );
}

/**
 * Link targets as compared across frontends: absolute, and without a trailing
 * slash on the path. The configuration names an app by its mount point
 * (`/account/`) while the frontend-base shell links an app of its own site by
 * route (`/account`); both land on the same page.
 */
export function linkTargets(urls: readonly string[]): readonly string[] {
  return urls.map((url) => {
    const target = new URL(url);
    if (target.pathname !== '/') target.pathname = target.pathname.replace(/\/$/, '');
    return target.toString();
  });
}

/**
 * The account-menu items a signed-in header offers, as the URLs they point at
 * ({@link linkTargets}), in the order the header renders them. The shell and
 * the legacy headers differ: the legacy ones lead with the dashboard — except
 * on the dashboard itself, whose own header leaves it out — and the shell
 * reaches it through its logo instead (and, on the dashboard, its "Courses"
 * link; see `BASE-007`).
 *
 * On a course page the shell's menu does hold a dashboard item: the learning
 * app adds one ahead of sign-out while one of its own routes is active. The
 * site configuration does not say where it points, so the caller passes the
 * shell's own route to the dashboard (`HeaderBlock.dashboardLink`) as
 * `shellCourseDashboardUrl`; it is ignored for the legacy headers.
 */
export function expectedUserMenu(
  generation: ChromeGeneration,
  chrome: ChromeConfig,
  username: string,
  options: { readonly onDashboard?: boolean; readonly shellCourseDashboardUrl?: string } = {},
): readonly string[] {
  const join = (base: string | undefined, path: string) =>
    base === undefined ? undefined : `${base.replace(/\/$/, '')}${path}`;
  const items = [
    generation === 'shell' || options.onDashboard
      ? undefined
      : join(chrome.lmsBaseUrl, '/dashboard'),
    join(chrome.accountProfileUrl, `/u/${username}`),
    chrome.accountSettingsUrl,
    chrome.orderHistoryUrl,
    generation === 'shell' ? options.shellCourseDashboardUrl : undefined,
    chrome.logoutUrl,
  ];
  return linkTargets(items.filter((item): item is string => item !== undefined));
}

/**
 * Splits link targets into those served by the installation (same registrable
 * domain as the LMS) and those off-site. Specs fetch the former and only check
 * the latter are well formed, so a run never depends on a third party.
 */
export function partitionSiteLinks(
  urls: readonly string[],
  config: AppConfig,
): { readonly onSite: readonly string[]; readonly offSite: readonly string[] } {
  const lmsHost = new URL(config.baseUrls.lms).hostname;
  const site = registrableDomain(lmsHost) ?? lmsHost;
  const onSite = urls.filter((url) => {
    const { hostname } = new URL(url);
    return hostname === site || hostname.endsWith(`.${site}`);
  });
  return { onSite, offSite: urls.filter((url) => !onSite.includes(url)) };
}

/** How far the page's content overflows the viewport sideways, in CSS pixels. */
export async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(() =>
    Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
  );
}

/**
 * The `pref-lang` the account has stored, read with the browser's session but
 * **without** its language cookie. On a signed-in request the LMS copies the
 * language cookie it carries into `pref-lang` before answering, so a read on
 * `page.request` reports the cookie, not what was stored before it; a request
 * with no language cookie leaves the preference alone.
 */
export async function storedLanguagePreference(
  apiRequest: APIRequest,
  browser: BrowserContext,
  config: AppConfig,
  username: string,
  cookieName: string,
): Promise<string | undefined> {
  const cookies = (await browser.cookies()).filter((cookie) => cookie.name !== cookieName);
  const reader = await apiRequest.newContext({ storageState: { cookies, origins: [] } });
  try {
    return (await fetchPreferences(reader, config, username))['pref-lang'];
  } finally {
    await reader.dispose();
  }
}

/**
 * The direction a language is written in, from the Unicode (CLDR) data the
 * runtime carries — the reading a page's `<html dir>` should agree with.
 */
export function languageDirection(code: string): 'ltr' | 'rtl' {
  const locale = new Intl.Locale(code) as Intl.Locale & {
    getTextInfo?: () => { direction: 'ltr' | 'rtl' };
    textInfo?: { direction: 'ltr' | 'rtl' };
  };
  return (locale.getTextInfo?.() ?? locale.textInfo)?.direction ?? 'ltr';
}

/**
 * A language code's primary language, lower-cased: `es` for `es-419` and for
 * the LMS's `es_419` alike.
 */
function primaryLanguage(code: string): string {
  return code.split(/[-_]/)[0]!.toLowerCase();
}

/** Matches a language tag with the same primary language as `code`. */
export function samePrimaryLanguage(code: string): RegExp {
  return new RegExp(`^${primaryLanguage(code)}([-_]|$)`, 'i');
}

/**
 * The first of the languages a page offers that differs from `current` and
 * that the LMS can serve (see `lmsServesLanguage`) — the one a language switch
 * can be proven on from the LMS's side. With `preferRightToLeft`, a
 * right-to-left language is taken over any other, so the switch shows on the
 * page's direction too wherever the site offers one. The probe runs on a
 * fresh, cookie-free context so it cannot touch the signed-in learner's
 * preference.
 */
export async function switchableLanguage(
  apiRequest: APIRequest,
  config: AppConfig,
  cookieName: string,
  current: string,
  offered: readonly string[],
  { preferRightToLeft = false }: { readonly preferRightToLeft?: boolean } = {},
): Promise<string | undefined> {
  const candidates = preferRightToLeft
    ? [
        ...offered.filter((code) => languageDirection(code) === 'rtl'),
        ...offered.filter((code) => languageDirection(code) === 'ltr'),
      ]
    : offered;
  const anonymous = await newCleanRequestContext(apiRequest);
  try {
    for (const code of candidates) {
      if (primaryLanguage(code) === primaryLanguage(current)) continue;
      if (await lmsServesLanguage(anonymous, config, code, cookieName)) return code;
    }
    return undefined;
  } finally {
    await anonymous.dispose();
  }
}
