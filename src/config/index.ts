import * as dotenv from 'dotenv';
import path from 'node:path';

import { ConfigError } from './errors';
import { loadConfig, parseCustomTestDirs, type AppConfig } from './load';

export type {
  AppConfig,
  AdminCredentials,
  BaseUrls,
  Env,
  LtiToolConfig,
  MfeUrls,
  Scheme,
} from './load';
export {
  DEFAULT_JWT_COOKIE_HEADER_PAYLOAD,
  LOCAL_LTI_TOOL_PROVIDER,
  loadConfig,
  mfeMountPath,
  parseCapabilities,
  parseCustomTestDirs,
} from './load';
export { ConfigError };
export {
  CAPABILITIES,
  CAPABILITY_OPT_OUT_PREFIX,
  CAPABILITY_REQUIRES,
  DEFAULT_ON_CAPABILITIES,
  MUTUALLY_EXCLUSIVE_CAPABILITIES,
  isCapability,
  isDefaultOnCapability,
  missingCapabilities,
  type Capability,
} from './capabilities';
export {
  ACCOUNT_BACKENDS,
  DEFAULT_ACCOUNT_BACKEND,
  isAccountBackendName,
} from './account-backends';
export { registrableDomain } from './domain';
export { escapeRegExp } from './regexp';
export { importPluginModule, instantiatePluginExport } from './plugin-module';
export { ENV_KEYS } from './schema';
export { TIMEOUTS } from './timeouts';
export {
  COURSE_COMPARISON_CHARTS,
  COURSE_COMPARISON_FILTERS,
  COURSE_COMPARISON_SLUG,
  COURSE_COMPARISON_TABS,
  COURSE_DASHBOARD_CHARTS,
  COURSE_DASHBOARD_SLUG,
  COURSE_DASHBOARD_TAB_PARENTS,
  COURSE_DASHBOARD_TABS,
  INDIVIDUAL_LEARNER_CHARTS,
  INDIVIDUAL_LEARNER_FILTERS,
  INDIVIDUAL_LEARNER_SLUG,
  INDIVIDUAL_LEARNER_TABS,
  type AspectsChartKey,
} from './aspects-charts';
export {
  A11Y_VIEWPORTS,
  RESPONSIVE_VIEWPORTS,
  VIEWPORTS,
  viewportUse,
  type ViewportSpec,
} from './viewports';
export {
  CI_PROFILE_ENV,
  RUN_ID_ENV,
  RUN_ID_SUFFIX_ENV,
  ciResultLabels,
  getRunId,
  parseRunIdSuffix,
} from './run-id';
export {
  ACCOUNT_MENU_SELECTORS,
  ADMIN_CONSOLE_SELECTORS,
  CHROME_SELECTORS,
  languageMenuItems,
  CATALOG_SEARCH_PATH,
  CATALOG_SELECTORS,
  COURSE_ABOUT_SELECTORS,
  catalogCourseCard,
  catalogFilterGroup,
  catalogFilterOptions,
  type CatalogFacet,
  courseAboutCoursewareLink,
  CAPA_SELECTORS,
  COURSEWARE_SELECTORS,
  coursewareBlock,
  sidebarSubsectionRowFor,
  sidebarUnitLink,
  PROGRESS_SELECTORS,
  DATES_SELECTORS,
  datesAssignmentLink,
  datesTabLink,
  PROFILE_SELECTORS,
  profileControl,
  profileEditor,
  TEAMS_SELECTORS,
  teamThread,
  teamsTopicLink,
  progressTabLink,
  DASHBOARD_SELECTORS,
  DISCUSSIONS_SELECTORS,
  NOTIFICATION_PREFERENCES_SELECTORS,
  NOTIFICATION_TRAY_SELECTORS,
  COURSE_HOME_SELECTORS,
  COURSE_TOOLS_SELECTORS,
  bookmarkRowFor,
  courseHomeFragmentHolding,
  courseToolLink,
  subsectionEffort,
  STUDIO_HOME_SELECTORS,
  STUDIO_OUTLINE_SELECTORS,
  STUDIO_OUTLINE_PAGE_SELECTORS,
  outlineMenuItem,
  sectionCardContaining,
  subsectionCardContaining,
  unitCardFor,
  SIDEBAR_ITEM_MENU_ORDER,
  STUDIO_SIDEBAR_SELECTORS,
  type SidebarItemAction,
  type SidebarPageKey,
  TAG_DRAWER_SELECTORS,
  encodedTagValue,
  COURSE_SEARCH_SELECTORS,
  TAXONOMY_SELECTORS,
  STUDIO_FILES_SELECTORS,
  FILES_ROW_CELL,
  FILES_ROW_MENU,
  STUDIO_TEXTBOOKS_SELECTORS,
  STUDIO_UPDATES_SELECTORS,
  STUDIO_SHELL_SELECTORS,
  STUDIO_GRADING_SELECTORS,
  STUDIO_SCHEDULE_DETAILS_SELECTORS,
  STUDIO_SETTINGS_SAVE_BAR_SELECTORS,
  STUDIO_ADVANCED_SETTINGS_SELECTORS,
  STUDIO_CERTIFICATES_SELECTORS,
  STUDIO_COURSE_TEAM_SELECTORS,
  STUDIO_GROUP_CONFIGURATIONS_SELECTORS,
  STUDIO_EXPORT_SELECTORS,
  STUDIO_IMPORT_SELECTORS,
  STUDIO_STEPPER_STATE,
  STUDIO_CHECKLISTS_SELECTORS,
  LAUNCH_CHECKLIST_ITEMS,
  STUDIO_PAGES_RESOURCES_SELECTORS,
  STUDIO_CUSTOM_PAGES_SELECTORS,
  STUDIO_UNIT_PAGE_SELECTORS,
  COMMUNICATIONS_SELECTORS,
  componentTemplateOption,
  ADVANCED_BLOCK_SELECTORS,
  LTI_BLOCK_SELECTORS,
  advancedBlockRoot,
  STUDIO_EDITOR_SELECTORS,
  BLOCK_EDITOR_SELECTORS,
  unitComponentDisplayName,
  LEGACY_EDITOR_SELECTORS,
  LTI_EDITOR_SELECTORS,
  LTI_TOOL_SELECTORS,
  PDF_EDITOR_SELECTORS,
  COURSE_CREATOR_ADMIN_SELECTORS,
  CERTIFICATE_GENERATION_ADMIN_SELECTORS,
  INSTRUCTOR_CERTIFICATE_FILTERS,
  INSTRUCTOR_DASHBOARD_SELECTORS,
  INSTRUCTOR_REPORT_ROWS,
  INSTRUCTOR_REPORTS_SELECTORS,
  INSTRUCTOR_TAB_IDS,
  instructorTabLink,
  instructorTabPath,
  reportsDashboardTab,
  ORA_GRADING_SELECTORS,
  ORA_GRADING_STATUS_BY_BADGE,
  oraGradingPath,
  type OraGradingBadgeStatus,
  STUDIO_ANALYTICS_SELECTORS,
  outlineCardHeader,
  SUPERSET_SELECTORS,
  supersetDashboardTab,
  supersetNativeFilter,
  supersetSelectOption,
  supersetSelectedValue,
  type InstructorReportType,
  type InstructorTabId,
} from './selectors';
export {
  COURSE_LIBRARY_SYNC_SELECTORS,
  LEGACY_MIGRATION_SELECTORS,
  LIBRARY_CONTAINER_TYPES,
  LIBRARY_PICKER_SELECTORS,
  LIBRARY_SELECTORS,
  LIBRARY_TABS,
  courseLibrariesPath,
  createLibraryPath,
  legacyMigrationPath,
  libraryCollectionPath,
  libraryContainerPath,
  libraryPath,
  type LibraryContainerType,
  type LibraryTab,
} from './selectors';

let cached: AppConfig | undefined;
let dotenvLoaded = false;

/**
 * Env var used to print runtime advisories only once per run. Playwright loads
 * the config in the main process and again in every worker, so a per-process
 * guard alone would repeat the warnings once per worker. The main process sets
 * this before spawning workers, which inherit it and stay quiet.
 */
const WARNINGS_SHOWN_ENV = 'OPENEDX_E2E_WARNINGS_SHOWN';

/**
 * Env var used to report an invalid configuration only once per run. Both
 * `playwright.config.ts` and global setup tolerate a {@link ConfigError} so the
 * node-only `unit` project stays runnable on a fresh clone, and each of them —
 * plus every worker — would otherwise re-print the same block.
 */
const CONFIG_ERROR_SHOWN_ENV = 'OPENEDX_E2E_CONFIG_ERROR_SHOWN';

/** Prints config/setup advisories a single time across the whole run. */
function printRuntimeWarningsOnce(config: AppConfig): void {
  if (process.env[WARNINGS_SHOWN_ENV]) {
    return;
  }
  process.env[WARNINGS_SHOWN_ENV] = '1';

  for (const warning of config.warnings) {
    console.warn(`[config] warning: ${warning}`);
  }

  if (!config.credentials.admin) {
    console.warn(
      '[config] warning: ADMIN_USERNAME / ADMIN_PASSWORD are not set — the staff ' +
        'role will not be authenticated, so staff setup and staff-only tests are ' +
        'skipped. Set both to enable staff coverage.',
    );
  }
}

/** Loads `.env` into `process.env` once per process (idempotent). */
function ensureDotenvLoaded(): void {
  if (!dotenvLoaded) {
    dotenv.config({ quiet: true });
    dotenvLoaded = true;
  }
}

/**
 * Default worker counts when `WORKERS` is not set: a conservative 2 locally
 * (a busy CMS worker evicts author Studio sessions under higher parallelism —
 * see `references/studio-auth.md`), and the tuned 4 in CI.
 */
const DEFAULT_WORKERS = { local: 2, ci: 4 } as const;

/**
 * The Playwright worker count, from the `WORKERS` env var (`.env` or the
 * environment) when set, else {@link DEFAULT_WORKERS}. A runner knob rather than
 * installation config, so it is read straight from the environment (after `.env`
 * is loaded) instead of going through the validated {@link AppConfig} — it must
 * work even for `--project=unit`, which needs no other configuration.
 *
 * `WORKERS` must be a positive integer, or a Playwright percentage string like
 * `"50%"` (passed through verbatim); anything else fails fast with a
 * {@link ConfigError} rather than silently falling back.
 *
 * @param isCI whether the run is in CI (selects the default).
 */
export function resolveWorkerCount(isCI: boolean): number | string {
  ensureDotenvLoaded();
  const raw = process.env.WORKERS?.trim();
  if (raw === undefined || raw === '') {
    return isCI ? DEFAULT_WORKERS.ci : DEFAULT_WORKERS.local;
  }
  if (/^[1-9][0-9]*%$/.test(raw)) {
    return raw;
  }
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new ConfigError([
      `WORKERS must be a positive integer or a percentage like "50%", got "${raw}".`,
    ]);
  }
  return parsed;
}

/**
 * Resolves the external test directories (`CUSTOM_TEST_DIRS`) independently of
 * the installation configuration, failing fast on an invalid entry.
 *
 * `playwright.config.ts` and `merge.config.ts` mirror the tier projects onto
 * these directories, and must do so even when installation settings (LMS/APPS
 * URLs) are absent — e.g. a fresh checkout running only `--project=unit`. So,
 * unlike {@link getConfigIfValid}, this does not require a full configuration;
 * it only reads `CUSTOM_TEST_DIRS`. An entry that does not exist or is not a
 * directory throws a {@link ConfigError} rather than silently dropping the
 * external projects.
 *
 * Each accepted directory is returned as an absolute path: validation resolves
 * paths against the working directory, but Playwright resolves a project's
 * relative `testDir` against the config file's directory, so a run with
 * `-c ../suite/playwright.config.ts` would otherwise validate one directory and
 * discover another.
 */
export function resolveExternalTestDirs(env: NodeJS.ProcessEnv = process.env): string[] {
  ensureDotenvLoaded();
  const { dirs, issues } = parseCustomTestDirs(env.CUSTOM_TEST_DIRS);
  if (issues.length > 0) {
    throw new ConfigError(issues);
  }
  return dirs.map((dir) => path.resolve(dir));
}

/**
 * The external test directories (`CUSTOM_TEST_DIRS`) that live under `root`,
 * returned as paths relative to it. The convention scans use this to hold
 * in-checkout provider specs to the same rules as the suite's own.
 */
export function externalTestDirsUnder(root: string): string[] {
  return resolveExternalTestDirs()
    .filter((dir) => dir === root || dir.startsWith(root + path.sep))
    .map((dir) => path.relative(root, dir))
    .filter((rel) => rel !== '' && !rel.startsWith('..'));
}

export function getConfig(): AppConfig {
  ensureDotenvLoaded();
  if (!cached) {
    cached = loadConfig(process.env);
    printRuntimeWarningsOnce(cached);
  }
  return cached;
}

/**
 * Returns the validated configuration, or `undefined` when the environment
 * cannot produce one — reporting the {@link ConfigError} once per run instead of
 * throwing.
 *
 * This is for the two places that run before (and regardless of) any spec:
 * `playwright.config.ts` and global setup. Configuration is only needed by
 * projects that talk to an installation, so a fresh clone with no `.env` must
 * still be able to run `--project=unit`; throwing there would block the unit
 * tests over settings they never read. Everything that does need configuration
 * still fails fast through {@link getConfig} — the config fixture, the API layer
 * and account provisioning — so a misconfigured browser run cannot slip past.
 *
 * @param source Label for the warning, e.g. `playwright.config`.
 * @throws Anything that is not a {@link ConfigError}; those are real faults.
 */
export function getConfigIfValid(source: string): AppConfig | undefined {
  try {
    return getConfig();
  } catch (error) {
    if (!(error instanceof ConfigError)) {
      throw error;
    }
    if (!process.env[CONFIG_ERROR_SHOWN_ENV]) {
      process.env[CONFIG_ERROR_SHOWN_ENV] = '1';
      console.warn(
        `[${source}] Configuration is incomplete or invalid. Projects that drive ` +
          'an installation (smoke, regression, setup, …) will fail until it is ' +
          'fixed; the node-only `unit` project needs no configuration and runs ' +
          `anyway.\n${error.message}`,
      );
    }
    return undefined;
  }
}

/**
 * Clears the memoized configuration. Intended for tests that manipulate the
 * environment, not used by the suite at runtime.
 */
export function resetConfigCache(): void {
  cached = undefined;
  dotenvLoaded = false;
  delete process.env[WARNINGS_SHOWN_ENV];
  delete process.env[CONFIG_ERROR_SHOWN_ENV];
}
