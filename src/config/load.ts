import fs from 'fs';
import {
  ACCOUNT_BACKENDS,
  DEFAULT_ACCOUNT_BACKEND,
  isAccountBackendName,
} from './account-backends';
import {
  CAPABILITIES,
  CAPABILITY_OPT_OUT_PREFIX,
  CAPABILITY_REQUIRES,
  DEFAULT_ON_CAPABILITIES,
  isCapability,
  isDefaultOnCapability,
  MUTUALLY_EXCLUSIVE_CAPABILITIES,
  type Capability,
} from './capabilities';
import { registrableDomain, type ConfiguredOrigin } from './domain';
import { ConfigError } from './errors';
import { rawEnvSchema } from './schema';

/**
 * Open edX's default name for the JS-readable header/payload half of the login
 * JWT (`JWT_AUTH['JWT_AUTH_COOKIE_HEADER_PAYLOAD']`), the cookie the suite takes
 * as the sign of a signed-in session.
 */
export const DEFAULT_JWT_COOKIE_HEADER_PAYLOAD = 'edx-jwt-cookie-header-payload';

export type Env = Record<string, string | undefined>;

export type Scheme = 'http' | 'https';

export interface AdminCredentials {
  readonly username: string;
  readonly password: string;
}

export interface BaseUrls {
  /** LMS origin, e.g. `https://lms.example.com`. */
  readonly lms: string;
  /** Micro-frontend (MFE) host origin, e.g. `https://apps.example.com`. */
  readonly apps: string;
  /**
   * Studio/CMS origin. Required when the `studio` capability is declared,
   * optional otherwise. Studio authenticates through the LMS session by way of a
   * silent OAuth handshake (see `src/api/studio-session.ts`).
   */
  readonly studio?: string;
}

/**
 * Where an MFE is mounted, as an origin plus path with no trailing slash. Stock
 * installs serve every MFE from the apps origin under its own name; some serve
 * one elsewhere (the learning MFE on the LMS host at `/learn`, the authoring MFE
 * on the Studio host).
 */
export interface MfeUrls {
  /** Learning MFE, e.g. `https://apps.example.com/learning`. */
  readonly learning: string;
  /** Course-authoring MFE, e.g. `https://apps.example.com/authoring`. */
  readonly authoring: string;
  /** Instructor dashboard, e.g. `https://apps.example.com/instructor-dashboard`. */
  readonly instructorDashboard: string;
  /** Discussions MFE, e.g. `https://apps.example.com/discussions`. */
  readonly discussions: string;
  /** ORA staff grading MFE, e.g. `https://apps.example.com/ora-grading`. */
  readonly oraGrading: string;
}

/** Where the suite's LTI 1.3 test tool is served and reached. */
export interface LtiToolConfig {
  /**
   * The origin the **browser** reaches the tool at (`LTI_TOOL_BASE_URL`): the
   * URLs written into an LTI block. Its host is same-site with the LMS and is
   * mapped to this machine in the browser (`--host-resolver-rules`).
   */
  readonly baseUrl: string;
  /** The host the browser maps to this machine. */
  readonly host: string;
  /**
   * The origin the **suite** reaches the tool's control API at — this machine
   * directly, so no DNS entry for {@link host} is needed.
   */
  readonly controlUrl: string;
}

/** The built-in LTI tool provider: the suite's bundled tool. */
export const LOCAL_LTI_TOOL_PROVIDER = 'local';

/** The tool's port in the default `LTI_TOOL_BASE_URL`. */
const DEFAULT_LTI_TOOL_PORT = 8765;

/**
 * Validated, immutable configuration derived from the environment. Everything
 * outside `src/config/` consumes this object rather than reading `process.env`.
 */
export interface AppConfig {
  readonly baseUrls: BaseUrls;
  readonly mfeUrls: MfeUrls;
  readonly credentials: { readonly admin?: AdminCredentials };
  readonly org?: string;
  readonly courseKey?: string;
  readonly capabilities: ReadonlySet<Capability>;
  /** Extra account backend plugin modules to load (existing file paths). */
  readonly customAccountBackendPlugins: ReadonlySet<string>;
  /**
   * Name of the account backend that makes newly-registered accounts able to
   * sign in — a built-in name (see `account-backends.ts`) or a custom plugin's.
   */
  readonly accountBackend: string;
  /**
   * Where the notification specs open the tray: the learner dashboard, or the
   * learning MFE's course home on an installation without one.
   */
  readonly notificationTrayHost: 'learner-dashboard' | 'course-home';
  /**
   * Name of the login JWT's header/payload cookie, the signal that a session is
   * signed in: the install's `JWT_AUTH['JWT_AUTH_COOKIE_HEADER_PAYLOAD']`,
   * {@link DEFAULT_JWT_COOKIE_HEADER_PAYLOAD} unless it renames it.
   */
  readonly jwtCookieHeaderPayload: string;
  /**
   * The LTI tool provider the LTI specs launch (`src/lti-tools/`): `local` (the
   * bundled tool, the default) or a plugin's name.
   */
  readonly ltiToolProvider: string;
  /** LTI tool provider plugin modules to load (existing file paths). */
  readonly customLtiToolProviderPlugins: ReadonlySet<string>;
  /**
   * The bundled LTI 1.3 test tool (`scripts/lti-tool.mts`), set whenever the
   * `lti-tool` capability is declared with the `local` provider. The run starts
   * it on this machine.
   */
  readonly ltiTool?: LtiToolConfig;
  /** Mailbox provider plugin modules to load (existing file paths). */
  readonly customMailProviderPlugins: ReadonlySet<string>;
  /**
   * Name of the mailbox provider the suite reads e-mail through (`src/mail/`),
   * a loaded plugin's `name`. Set whenever the `email-inbox` capability is.
   */
  readonly mailProvider?: string;
  readonly allowCrossSiteOrigins: boolean;
  /** Shared scheme of all origins. */
  readonly scheme: Scheme;
  /** Shared registrable domain (eTLD+1), or `null` for an allowed cross-site setup. */
  readonly registrableDomain: string | null;
  /** Non-fatal advisories surfaced at load time (e.g. HTTP cookie policy). */
  readonly warnings: readonly string[];
}

/**
 * Parses a comma-separated path variable and checks each path exists, so a typo
 * is reported at load time rather than as an import or discovery failure
 * mid-run. Used for plugin files (`CUSTOM_ACCOUNT_BACKEND_PLUGINS`,
 * `CUSTOM_MAIL_PROVIDER_PLUGINS`, loaded by `src/accounts/plugin-loader.ts` and
 * `src/mail/plugin-loader.ts`) and, with `mustBeDir`, for test directories
 * (`CUSTOM_TEST_DIRS`). Entries that fail validation are reported and excluded.
 */
function parsePluginPaths(
  source: string,
  raw: string | undefined,
  issues: string[],
  { mustBeDir = false }: { mustBeDir?: boolean } = {},
): Set<string> {
  const paths = new Set<string>();
  if (raw === undefined) {
    return paths;
  }

  for (const entry of raw.split(',').map((value) => value.trim())) {
    if (entry === '') {
      continue;
    }
    if (!fs.existsSync(entry)) {
      issues.push(
        `${source} refers to "${entry}", which does not exist ` +
          '(paths are resolved relative to the working directory).',
      );
      continue;
    }
    if (mustBeDir && !fs.statSync(entry).isDirectory()) {
      issues.push(`${source} refers to "${entry}", which is not a directory.`);
      continue;
    }
    paths.add(entry);
  }

  return paths;
}

/**
 * Parses and validates `CUSTOM_TEST_DIRS` (comma-separated, existing
 * directories) in isolation from the rest of the configuration. Returns the
 * accepted directories and any validation issues, so a caller that needs the
 * external directories without a full installation config (the Playwright
 * config and `merge.config.ts`) can read them directly and decide how to surface
 * problems.
 */
export function parseCustomTestDirs(raw: string | undefined): {
  dirs: string[];
  issues: string[];
} {
  const issues: string[] = [];
  const dirs = [...parsePluginPaths('CUSTOM_TEST_DIRS', raw, issues, { mustBeDir: true })];
  return { dirs, issues };
}

/**
 * The path part of an MFE mount from {@link MfeUrls}, without a trailing slash:
 * `/learning` for `https://apps.example.com/learning`, `''` for an MFE served
 * from an origin's root. Prefix it to the MFE's own routes to match hrefs.
 */
export function mfeMountPath(mfeUrl: string): string {
  return new URL(mfeUrl).pathname.replace(/\/+$/, '');
}

/** A configured MFE mount without its trailing slash, or the stock `<apps origin><path>`. */
function mfeUrl(configured: URL | undefined, apps: URL, stockPath: string): string {
  if (configured === undefined) return `${apps.origin}${stockPath}`;
  return `${configured.origin}${configured.pathname}`.replace(/\/+$/, '');
}

function parseUrl(source: string, value: string, issues: string[]): URL | undefined {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    issues.push(
      `${source} must be a valid absolute URL, e.g. https://lms.example.com (got "${value}")`,
    );
    return undefined;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    issues.push(`${source} must use http:// or https:// (got "${url.protocol}//")`);
    return undefined;
  }
  return url;
}

/**
 * Parses `CAPABILITIES`: a comma-separated list of capability names, each
 * optionally prefixed with `-` to turn off one of the
 * {@link DEFAULT_ON_CAPABILITIES} a stock installation is assumed to have (e.g.
 * `CAPABILITIES=discussions,-mfe-authn`).
 *
 * Every problem is reported rather than guessed at, including an opt-out of a
 * capability that is off anyway — silently accepting it would leave an operator
 * believing they had disabled coverage that was never enabled.
 *
 * Exported for the CI profile checks (`tests/config/ci-profiles.spec.ts`), which
 * validate every capability list the job matrix would declare.
 */
export function parseCapabilities(raw: string | undefined, issues: string[]): Set<Capability> {
  const enabled = new Set<Capability>(DEFAULT_ON_CAPABILITIES);
  if (raw === undefined) {
    return enabled;
  }

  const unknown: string[] = [];
  const optedOut = new Set<Capability>();
  const declared = new Set<Capability>();

  for (const token of raw.split(',').map((t) => t.trim())) {
    if (token === '') {
      continue;
    }
    const isOptOut = token.startsWith(CAPABILITY_OPT_OUT_PREFIX);
    const name = isOptOut ? token.slice(CAPABILITY_OPT_OUT_PREFIX.length).trim() : token;

    if (!isCapability(name)) {
      unknown.push(token);
      continue;
    }
    if (!isOptOut) {
      declared.add(name);
      enabled.add(name);
      continue;
    }
    if (!isDefaultOnCapability(name)) {
      issues.push(
        `CAPABILITIES opts out of "${name}" with "${token}", but ${name} is off ` +
          'unless declared, so there is nothing to turn off. Remove it. ' +
          `Capabilities that are on by default: ${DEFAULT_ON_CAPABILITIES.join(', ')}.`,
      );
      continue;
    }
    optedOut.add(name);
    enabled.delete(name);
  }

  if (unknown.length > 0) {
    issues.push(
      `CAPABILITIES contains unknown ${unknown.length === 1 ? 'capability' : 'capabilities'}: ` +
        `${unknown.join(', ')}. Known capabilities: ${CAPABILITIES.join(', ')} ` +
        `(prefix with "${CAPABILITY_OPT_OUT_PREFIX}" to turn off a default-on one).`,
    );
  }

  for (const capability of optedOut) {
    if (declared.has(capability)) {
      issues.push(
        `CAPABILITIES both declares and opts out of "${capability}". Keep whichever ` +
          'matches your installation.',
      );
    }
  }

  // Declaring one side of an exclusive pair replaces a default-on other side
  // (`support-url` stands in for the stock `no-support-url`), so a target that
  // differs from the stock default says only what it has. Declaring both sides
  // is still the conflict below.
  for (const group of MUTUALLY_EXCLUSIVE_CAPABILITIES) {
    if (!group.some((capability) => declared.has(capability))) continue;
    for (const capability of group) {
      if (isDefaultOnCapability(capability) && !declared.has(capability)) {
        enabled.delete(capability);
      }
    }
  }

  for (const group of MUTUALLY_EXCLUSIVE_CAPABILITIES) {
    const conflicting = group.filter((capability) => enabled.has(capability));
    if (conflicting.length > 1) {
      issues.push(
        `CAPABILITIES declares mutually-exclusive capabilities together: ` +
          `${conflicting.join(' and ')}. Enable at most one of them.`,
      );
    }
  }

  for (const [capability, required] of Object.entries(CAPABILITY_REQUIRES)) {
    if (enabled.has(capability as Capability) && required !== undefined && !enabled.has(required)) {
      issues.push(
        `CAPABILITIES declares "${capability}" without "${required}", which it is part of. ` +
          `Declare "${required}" too, or remove "${capability}".`,
      );
    }
  }

  return enabled;
}

/**
 * Resolves the LTI test tool's origin: `LTI_TOOL_BASE_URL`, else
 * `http://lti.<LMS host>:8765`. The host must be **same-site** with the LMS:
 * a deep-linking tool answers with a top-level POST to the LMS, which carries the
 * LMS's `SameSite=Lax` session cookie only from a same-site page.
 */
function parseLtiTool(
  value: string | undefined,
  lmsUrl: URL,
  issues: string[],
): LtiToolConfig | undefined {
  // The bundled tool serves plain HTTP: an HTTPS LMS blocks it in the block's
  // iframe (mixed content), and its deep-linking post would leave an HTTPS page.
  if (lmsUrl.protocol === 'https:') {
    issues.push(
      `The bundled LTI tool (LTI_TOOL_PROVIDER=${LOCAL_LTI_TOOL_PROVIDER}) serves plain HTTP, ` +
        `so it cannot be launched from an HTTPS LMS (${lmsUrl.origin}). For a public HTTPS ` +
        'instance use the saltire provider (LTI_TOOL_PROVIDER=saltire, ' +
        'CUSTOM_LTI_TOOL_PROVIDER_PLUGINS=./plugins/saltire.plugin.ts; see docs/lti.md), ' +
        'or leave lti-tool out of CAPABILITIES.',
    );
    return undefined;
  }
  const url =
    value === undefined
      ? new URL(`http://lti.${lmsUrl.hostname}:${DEFAULT_LTI_TOOL_PORT}`)
      : parseUrl('LTI_TOOL_BASE_URL', value, issues);
  if (url === undefined) return undefined;
  if (url.protocol !== 'http:') {
    issues.push(
      `LTI_TOOL_BASE_URL must be http:// (the test tool serves plain HTTP); got ${url.origin}.`,
    );
    return undefined;
  }
  const lmsDomain = registrableDomain(lmsUrl.hostname);
  if (url.hostname === lmsUrl.hostname || registrableDomain(url.hostname) !== lmsDomain) {
    issues.push(
      `LTI_TOOL_BASE_URL (${url.origin}) must be a host of its own on the LMS's site ` +
        `(${lmsDomain ?? lmsUrl.hostname}), e.g. lti.${lmsUrl.hostname}: deep linking posts ` +
        "back to the LMS from the tool's page, and the LMS session cookie travels only " +
        'from a same-site page.',
    );
    return undefined;
  }
  // `URL` drops the scheme's default port, so an empty one is 80 (http only).
  const port = url.port === '' ? 80 : Number(url.port);
  return {
    baseUrl: url.origin,
    host: url.hostname,
    controlUrl: `http://127.0.0.1:${port}`,
  };
}

/**
 * Validates the multi-origin relationship required for single-sign-in auth:
 * every origin shares one scheme and one registrable parent domain, so
 * Open edX's parent-scoped cookies cover them all.
 */
function validateOriginRelationship(
  origins: readonly ConfiguredOrigin[],
  allowCrossSiteOrigins: boolean,
  issues: string[],
  warnings: string[],
): string | null {
  const schemes = new Set(origins.map((origin) => origin.url.protocol));
  if (schemes.size > 1) {
    issues.push(
      'All origins must share one scheme (all http or all https). Found: ' +
        `${origins.map((o) => `${o.source}=${o.url.protocol}//`).join(', ')}.`,
    );
  }

  const domains = origins.map((origin) => ({
    source: origin.source,
    host: origin.url.hostname,
    domain: registrableDomain(origin.url.hostname),
  }));

  const nonRegistrable = domains.filter((entry) => entry.domain === null);
  if (nonRegistrable.length > 0) {
    issues.push(
      'These origins are not on a registrable domain, so sub-domains cannot share ' +
        `auth cookies: ${nonRegistrable.map((d) => `${d.source}=${d.host}`).join(', ')}. ` +
        'Use a real hostname with sub-domains (e.g. lms.local.openedx.io), not ' +
        'localhost or an IP address.',
    );
    return null;
  }

  const uniqueDomains = [...new Set(domains.map((entry) => entry.domain))];
  if (uniqueDomains.length > 1) {
    if (allowCrossSiteOrigins) {
      warnings.push(
        'Origins span multiple registrable domains and ALLOW_CROSS_SITE_ORIGINS is ' +
          'set. Cross-site auth depends on SameSite=None + Secure cookies and CORS, ' +
          'and is at risk from third-party-cookie phase-out.',
      );
      return null;
    }
    issues.push(
      'Origins span multiple registrable domains, so a single sign-in cannot cover ' +
        `them all: ${domains.map((d) => `${d.source}=${d.domain ?? '(none)'}`).join(', ')}. ` +
        'Co-locate them under one parent domain, or set ALLOW_CROSS_SITE_ORIGINS=true ' +
        'if your provider handles cross-site auth.',
    );
    return null;
  }

  return uniqueDomains[0] ?? null;
}

/**
 * Parses and validates configuration from the given environment (defaults to
 * `process.env`). Does not log; the only filesystem access is an existence check
 * of the configured account backend and mailbox provider plugin paths.
 *
 * @throws {ConfigError} when the environment is missing or malformed, with every
 * problem reported at once where possible.
 */
export function loadConfig(env: Env = process.env): AppConfig {
  const parsed = rawEnvSchema.safeParse(env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => {
      const key = issue.path.map(String).join('.') || '(env)';
      return issue.message.includes('received undefined')
        ? `${key} is required`
        : `${key}: ${issue.message}`;
    });
    throw new ConfigError(issues);
  }
  const raw = parsed.data;

  const issues: string[] = [];
  const warnings: string[] = [];

  const lmsUrl = parseUrl('LMS_BASE_URL', raw.LMS_BASE_URL, issues);
  const appsUrl = parseUrl('APPS_BASE_URL', raw.APPS_BASE_URL, issues);
  const studioUrl =
    raw.CMS_BASE_URL === undefined ? undefined : parseUrl('CMS_BASE_URL', raw.CMS_BASE_URL, issues);
  const learningUrl =
    raw.LEARNING_MFE_URL === undefined
      ? undefined
      : parseUrl('LEARNING_MFE_URL', raw.LEARNING_MFE_URL, issues);
  const authoringUrl =
    raw.AUTHORING_MFE_URL === undefined
      ? undefined
      : parseUrl('AUTHORING_MFE_URL', raw.AUTHORING_MFE_URL, issues);
  const instructorDashboardUrl =
    raw.INSTRUCTOR_DASHBOARD_MFE_URL === undefined
      ? undefined
      : parseUrl('INSTRUCTOR_DASHBOARD_MFE_URL', raw.INSTRUCTOR_DASHBOARD_MFE_URL, issues);
  const discussionsUrl =
    raw.DISCUSSIONS_MFE_URL === undefined
      ? undefined
      : parseUrl('DISCUSSIONS_MFE_URL', raw.DISCUSSIONS_MFE_URL, issues);
  const oraGradingUrl =
    raw.ORA_GRADING_MFE_URL === undefined
      ? undefined
      : parseUrl('ORA_GRADING_MFE_URL', raw.ORA_GRADING_MFE_URL, issues);

  const capabilities = parseCapabilities(raw.CAPABILITIES, issues);

  // Studio coverage cannot run without a Studio origin, and a target that
  // declares `studio` has one, so an undeclared URL is a configuration error
  // rather than a silent skip (ADR-0002, "fail fast with a clear message").
  if (capabilities.has('studio') && raw.CMS_BASE_URL === undefined) {
    issues.push(
      'CAPABILITIES declares "studio" but CMS_BASE_URL is not set. Set CMS_BASE_URL to the ' +
        'Studio origin (e.g. https://studio.example.com), or remove "studio" from ' +
        'CAPABILITIES to skip Studio coverage.',
    );
  }

  const customAccountBackendPlugins = parsePluginPaths(
    'CUSTOM_ACCOUNT_BACKEND_PLUGINS',
    raw.CUSTOM_ACCOUNT_BACKEND_PLUGINS,
    issues,
  );

  // A custom plugin contributes its own name, which only the account registry
  // knows, so the name can only be checked here when no plugins are configured.
  let accountBackend: string = DEFAULT_ACCOUNT_BACKEND;
  if (raw.ACCOUNT_BACKEND !== undefined) {
    accountBackend = raw.ACCOUNT_BACKEND;
    if (customAccountBackendPlugins.size === 0 && !isAccountBackendName(accountBackend)) {
      issues.push(
        `ACCOUNT_BACKEND "${raw.ACCOUNT_BACKEND}" is not recognized. ` +
          `Known backends: ${ACCOUNT_BACKENDS.join(', ')}. ` +
          'Custom backends must be listed in CUSTOM_ACCOUNT_BACKEND_PLUGINS.',
      );
    }
  }

  const customMailProviderPlugins = parsePluginPaths(
    'CUSTOM_MAIL_PROVIDER_PLUGINS',
    raw.CUSTOM_MAIL_PROVIDER_PLUGINS,
    issues,
  );
  const mailProvider = raw.MAIL_PROVIDER;
  // The suite ships no built-in mailbox, so a provider name can only come from
  // a plugin; only the mail registry knows the plugins' names.
  if (mailProvider !== undefined && customMailProviderPlugins.size === 0) {
    issues.push(
      `MAIL_PROVIDER is "${mailProvider}" but CUSTOM_MAIL_PROVIDER_PLUGINS is empty. ` +
        'Mailbox providers are plugins: list the module that provides it (e.g. ' +
        './plugins/mailpit.plugin.ts).',
    );
  }
  // E-mail coverage asserts on a mailbox, so declaring it with none configured
  // is an operator error, not optional coverage (the `studio` rule above).
  if (capabilities.has('email-inbox') && mailProvider === undefined) {
    issues.push(
      'CAPABILITIES declares "email-inbox" but MAIL_PROVIDER is not set. Set MAIL_PROVIDER ' +
        'and CUSTOM_MAIL_PROVIDER_PLUGINS to the mailbox the target mails to, or remove ' +
        '"email-inbox" from CAPABILITIES to skip e-mail coverage.',
    );
  }

  const customLtiToolProviderPlugins = parsePluginPaths(
    'CUSTOM_LTI_TOOL_PROVIDER_PLUGINS',
    raw.CUSTOM_LTI_TOOL_PROVIDER_PLUGINS,
    issues,
  );
  const ltiToolProvider = raw.LTI_TOOL_PROVIDER ?? LOCAL_LTI_TOOL_PROVIDER;
  // `local` is the only built-in; any other name comes from a plugin, and only
  // the provider registry knows the plugins' names.
  if (ltiToolProvider !== LOCAL_LTI_TOOL_PROVIDER && customLtiToolProviderPlugins.size === 0) {
    issues.push(
      `LTI_TOOL_PROVIDER is "${ltiToolProvider}" but CUSTOM_LTI_TOOL_PROVIDER_PLUGINS is empty. ` +
        `Other than the built-in "${LOCAL_LTI_TOOL_PROVIDER}", LTI tool providers are plugins: ` +
        'list the module that provides it (e.g. ./plugins/saltire.plugin.ts).',
    );
  }
  // The bundled tool's own rules (its host, same-site with the LMS; HTTP only)
  // apply only when it is the provider.
  const ltiTool =
    lmsUrl && capabilities.has('lti-tool') && ltiToolProvider === LOCAL_LTI_TOOL_PROVIDER
      ? parseLtiTool(raw.LTI_TOOL_BASE_URL, lmsUrl, issues)
      : undefined;

  let admin: AdminCredentials | undefined;
  const username = raw.ADMIN_USERNAME;
  const password = raw.ADMIN_PASSWORD;
  if ((username === undefined) !== (password === undefined)) {
    issues.push('ADMIN_USERNAME and ADMIN_PASSWORD must be set together (or both omitted).');
  } else if (username !== undefined && password !== undefined) {
    admin = { username, password };
  }
  // Without self-enrollment the suite's learners are enrolled by the
  // administrator, so opting out with no admin account leaves no way to enroll
  // anyone: a configuration error, not a skip (the `studio` rule above).
  if (!capabilities.has('self-enrollment') && admin === undefined) {
    issues.push(
      'CAPABILITIES opts out of "self-enrollment", so learners are enrolled by the ' +
        'administrator, but ADMIN_USERNAME and ADMIN_PASSWORD are not set. Set them to a ' +
        'global staff account, or drop "-self-enrollment" if learners may enroll themselves.',
    );
  }

  const allowCrossSiteOrigins = raw.ALLOW_CROSS_SITE_ORIGINS ?? false;

  let registrable: string | null = null;
  if (lmsUrl && appsUrl) {
    const origins: ConfiguredOrigin[] = [
      { source: 'LMS_BASE_URL', url: lmsUrl },
      { source: 'APPS_BASE_URL', url: appsUrl },
    ];
    if (studioUrl) {
      origins.push({ source: 'CMS_BASE_URL', url: studioUrl });
    }
    if (learningUrl) {
      origins.push({ source: 'LEARNING_MFE_URL', url: learningUrl });
    }
    if (authoringUrl) {
      origins.push({ source: 'AUTHORING_MFE_URL', url: authoringUrl });
    }
    if (instructorDashboardUrl) {
      origins.push({ source: 'INSTRUCTOR_DASHBOARD_MFE_URL', url: instructorDashboardUrl });
    }
    if (discussionsUrl) {
      origins.push({ source: 'DISCUSSIONS_MFE_URL', url: discussionsUrl });
    }
    if (oraGradingUrl) {
      origins.push({ source: 'ORA_GRADING_MFE_URL', url: oraGradingUrl });
    }
    registrable = validateOriginRelationship(origins, allowCrossSiteOrigins, issues, warnings);

    if (lmsUrl.protocol === 'http:') {
      warnings.push(
        'Origins use http://. The target must serve SameSite=Lax, non-Secure cookies ' +
          'or the session cookie will be dropped and every request will be anonymous.',
      );
    }
  }

  if (issues.length > 0) {
    throw new ConfigError(issues);
  }

  if (!lmsUrl || !appsUrl) {
    // Unreachable: invalid/missing required URLs are recorded as issues above.
    throw new ConfigError(['LMS_BASE_URL and APPS_BASE_URL are required.']);
  }

  const scheme: Scheme = lmsUrl.protocol === 'https:' ? 'https' : 'http';

  return Object.freeze({
    baseUrls: Object.freeze({
      lms: lmsUrl.origin,
      apps: appsUrl.origin,
      studio: studioUrl?.origin,
    }),
    mfeUrls: Object.freeze({
      learning: mfeUrl(learningUrl, appsUrl, '/learning'),
      authoring: mfeUrl(authoringUrl, appsUrl, '/authoring'),
      instructorDashboard: mfeUrl(instructorDashboardUrl, appsUrl, '/instructor-dashboard'),
      discussions: mfeUrl(discussionsUrl, appsUrl, '/discussions'),
      oraGrading: mfeUrl(oraGradingUrl, appsUrl, '/ora-grading'),
    }),
    credentials: Object.freeze({ admin }),
    org: raw.ORG,
    courseKey: raw.COURSE_KEY,
    capabilities,
    customAccountBackendPlugins,
    accountBackend,
    notificationTrayHost: raw.NOTIFICATION_TRAY_HOST ?? 'learner-dashboard',
    jwtCookieHeaderPayload: raw.JWT_AUTH_COOKIE_HEADER_PAYLOAD ?? DEFAULT_JWT_COOKIE_HEADER_PAYLOAD,
    ltiToolProvider,
    customLtiToolProviderPlugins,
    ...(ltiTool === undefined ? {} : { ltiTool: Object.freeze(ltiTool) }),
    customMailProviderPlugins,
    mailProvider,
    allowCrossSiteOrigins,
    scheme,
    registrableDomain: registrable,
    warnings: Object.freeze([...warnings]),
  });
}
