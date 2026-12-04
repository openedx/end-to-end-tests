import { test, expect } from '@playwright/test';

import {
  ENV_KEYS,
  loadConfig,
  getConfigIfValid,
  parseCustomTestDirs,
  resetConfigCache,
  ConfigError,
  type Env,
  mfeMountPath,
} from '../../src/config';

/**
 * Pure unit tests for the typed configuration layer. These exercise validation
 * logic only (no browser, no network), so they run in the node-only `unit`
 * project.
 */

const validEnv = (overrides: Env = {}): Env => ({
  LMS_BASE_URL: 'http://local.openedx.io',
  APPS_BASE_URL: 'http://apps.local.openedx.io',
  ...overrides,
});

/** Collects the individual issue messages from a thrown ConfigError. */
function issuesFrom(fn: () => unknown): string[] {
  try {
    fn();
  } catch (error) {
    if (error instanceof ConfigError) {
      return [...error.issues];
    }
    throw error;
  }
  throw new Error('expected loadConfig to throw a ConfigError');
}

test.describe('loadConfig — valid environments', { tag: '@unit' }, () => {
  test('accepts a minimal same-site HTTP environment', () => {
    const config = loadConfig(validEnv());

    expect(config.baseUrls.lms).toBe('http://local.openedx.io');
    expect(config.baseUrls.apps).toBe('http://apps.local.openedx.io');
    expect(config.baseUrls.studio).toBeUndefined();
    expect(config.scheme).toBe('http');
    expect(config.registrableDomain).toBe('openedx.io');
    expect(config.allowCrossSiteOrigins).toBe(false);
    // Default-on capabilities (stock surfaces) need no declaration.
    expect([...config.capabilities].sort()).toEqual([
      'authz-manual-migration',
      'course-creator-group',
      'discussions',
      'frontend-base',
      'instructor-dashboard',
      'mfe-authn',
      'no-support-url',
      'notifications',
      'self-enrollment',
    ]);
  });

  test('accepts an HTTPS environment including Studio', () => {
    const config = loadConfig(
      validEnv({
        LMS_BASE_URL: 'https://lms.example.com',
        APPS_BASE_URL: 'https://apps.example.com',
        CMS_BASE_URL: 'https://studio.example.com',
      }),
    );

    expect(config.scheme).toBe('https');
    expect(config.baseUrls.studio).toBe('https://studio.example.com');
    expect(config.registrableDomain).toBe('example.com');
    expect(config.warnings).toEqual([]);
  });

  test('normalizes URLs with paths/ports down to their origin', () => {
    const config = loadConfig(
      validEnv({ APPS_BASE_URL: 'http://apps.local.openedx.io:1996/learning' }),
    );

    expect(config.baseUrls.apps).toBe('http://apps.local.openedx.io:1996');
  });

  test('the returned config is frozen', () => {
    const config = loadConfig(validEnv());
    expect(Object.isFrozen(config)).toBe(true);
    expect(Object.isFrozen(config.baseUrls)).toBe(true);
  });

  test('warns (but does not fail) on HTTP origins about cookie policy', () => {
    const config = loadConfig(validEnv());
    expect(config.warnings.join('\n')).toContain('SameSite=Lax');
  });
});

test.describe('loadConfig — required variables', { tag: '@unit' }, () => {
  test('fails when LMS_BASE_URL is missing', () => {
    expect(() => loadConfig(validEnv({ LMS_BASE_URL: undefined }))).toThrow(ConfigError);
    expect(issuesFrom(() => loadConfig(validEnv({ LMS_BASE_URL: undefined })))).toContain(
      'LMS_BASE_URL is required',
    );
  });

  test('fails when APPS_BASE_URL is missing', () => {
    expect(issuesFrom(() => loadConfig(validEnv({ APPS_BASE_URL: undefined })))).toContain(
      'APPS_BASE_URL is required',
    );
  });

  test('treats a blank value as missing', () => {
    expect(issuesFrom(() => loadConfig(validEnv({ LMS_BASE_URL: '   ' })))).toContain(
      'LMS_BASE_URL is required',
    );
  });
});

test.describe('loadConfig — URL and scheme validation', { tag: '@unit' }, () => {
  test('rejects a malformed URL', () => {
    const issues = issuesFrom(() => loadConfig(validEnv({ LMS_BASE_URL: 'not-a-url' })));
    expect(issues.join('\n')).toContain('LMS_BASE_URL must be a valid absolute URL');
  });

  test('rejects a non-http(s) scheme', () => {
    const issues = issuesFrom(() =>
      loadConfig(validEnv({ LMS_BASE_URL: 'ftp://local.openedx.io' })),
    );
    expect(issues.join('\n')).toContain('must use http:// or https://');
  });

  test('rejects mixed schemes across origins', () => {
    const issues = issuesFrom(() =>
      loadConfig(
        validEnv({
          LMS_BASE_URL: 'https://local.openedx.io',
          APPS_BASE_URL: 'http://apps.local.openedx.io',
        }),
      ),
    );
    expect(issues.join('\n')).toContain('must share one scheme');
  });
});

test.describe('loadConfig — shared parent domain', { tag: '@unit' }, () => {
  test('rejects localhost (no registrable domain)', () => {
    const issues = issuesFrom(() =>
      loadConfig(
        validEnv({
          LMS_BASE_URL: 'http://localhost:18000',
          APPS_BASE_URL: 'http://localhost:1996',
        }),
      ),
    );
    expect(issues.join('\n')).toContain('not on a registrable domain');
  });

  test('rejects origins on different registrable domains by default', () => {
    const issues = issuesFrom(() =>
      loadConfig(
        validEnv({
          LMS_BASE_URL: 'https://lms.openedx.io',
          APPS_BASE_URL: 'https://apps.example.com',
        }),
      ),
    );
    expect(issues.join('\n')).toContain('span multiple registrable domains');
  });

  test('allows cross-site origins when explicitly opted in, with a warning', () => {
    const config = loadConfig(
      validEnv({
        LMS_BASE_URL: 'https://lms.openedx.io',
        APPS_BASE_URL: 'https://apps.example.com',
        ALLOW_CROSS_SITE_ORIGINS: 'true',
      }),
    );

    expect(config.allowCrossSiteOrigins).toBe(true);
    expect(config.registrableDomain).toBeNull();
    expect(config.warnings.join('\n')).toContain('multiple registrable domains');
  });

  test('includes Studio in the shared-domain check', () => {
    const issues = issuesFrom(() =>
      loadConfig(validEnv({ CMS_BASE_URL: 'https://studio.example.com' })),
    );
    expect(issues.join('\n')).toContain('span multiple registrable domains');
  });
});

test.describe('loadConfig — capabilities', { tag: '@unit' }, () => {
  test('parses a declared capability list', () => {
    const config = loadConfig(validEnv({ CAPABILITIES: 'teams, notes' }));
    expect([...config.capabilities].sort()).toEqual([
      'authz-manual-migration',
      'course-creator-group',
      'discussions',
      'frontend-base',
      'instructor-dashboard',
      'mfe-authn',
      'no-support-url',
      'notes',
      'notifications',
      'self-enrollment',
      'teams',
    ]);
  });

  test('turns off a default-on capability with the "-" prefix', () => {
    const config = loadConfig(validEnv({ CAPABILITIES: 'teams,-mfe-authn' }));

    expect([...config.capabilities].sort()).toEqual([
      'authz-manual-migration',
      'course-creator-group',
      'discussions',
      'frontend-base',
      'instructor-dashboard',
      'no-support-url',
      'notifications',
      'self-enrollment',
      'teams',
    ]);
  });

  test('turns off the frontend-base shell for a release on the separate-MFE model', () => {
    const config = loadConfig(validEnv({ CAPABILITIES: '-frontend-base' }));

    expect([...config.capabilities].sort()).toEqual([
      'authz-manual-migration',
      'course-creator-group',
      'discussions',
      'instructor-dashboard',
      'mfe-authn',
      'no-support-url',
      'notifications',
      'self-enrollment',
    ]);
  });

  test('turns off the forum and notifications for an install without them', () => {
    const config = loadConfig(validEnv({ CAPABILITIES: '-discussions,-notifications' }));

    expect(config.capabilities.has('discussions')).toBe(false);
    expect(config.capabilities.has('notifications')).toBe(false);
  });

  test('rejects opting out of a capability that is off unless declared', () => {
    const issues = issuesFrom(() => loadConfig(validEnv({ CAPABILITIES: '-teams' })));

    expect(issues.join('\n')).toContain('nothing to turn off');
  });

  test('rejects declaring and opting out of the same capability', () => {
    const issues = issuesFrom(() => loadConfig(validEnv({ CAPABILITIES: 'mfe-authn,-mfe-authn' })));

    expect(issues.join('\n')).toContain('both declares and opts out of "mfe-authn"');
  });

  test('rejects an unknown capability', () => {
    const issues = issuesFrom(() => loadConfig(validEnv({ CAPABILITIES: 'teams,teleport' })));
    expect(issues.join('\n')).toContain('unknown capability: teleport');
  });

  test('rejects mutually-exclusive capabilities declared together', () => {
    const issues = issuesFrom(() =>
      loadConfig(
        validEnv({
          CAPABILITIES: 'courseware-navigation-sidebar,courseware-legacy-navigation',
        }),
      ),
    );
    expect(issues.join('\n')).toContain('mutually-exclusive');
  });

  test('enables the stock half of an installation-setting pair by default', () => {
    const config = loadConfig(validEnv({}));
    expect(config.capabilities.has('no-support-url')).toBe(true);
    expect(config.capabilities.has('authz-manual-migration')).toBe(true);
    expect(config.capabilities.has('course-creator-group')).toBe(true);
    expect(config.capabilities.has('self-enrollment')).toBe(true);
  });

  test('requires the admin account when self-enrollment is opted out of', () => {
    const issues = issuesFrom(() => loadConfig(validEnv({ CAPABILITIES: '-self-enrollment' })));

    expect(issues.join('\n')).toContain(
      'opts out of "self-enrollment", so learners are enrolled by the administrator',
    );
  });

  test('opts out of self-enrollment with an admin account to enroll learners', () => {
    const config = loadConfig(
      validEnv({
        CAPABILITIES: '-self-enrollment',
        ADMIN_USERNAME: 'admin',
        ADMIN_PASSWORD: 'secret',
      }),
    );

    expect(config.capabilities.has('self-enrollment')).toBe(false);
  });

  test('lets the other half of a pair replace its default-on partner', () => {
    const config = loadConfig(validEnv({ CAPABILITIES: 'support-url,authz-auto-migration' }));
    expect(config.capabilities.has('support-url')).toBe(true);
    expect(config.capabilities.has('no-support-url')).toBe(false);
    expect(config.capabilities.has('authz-auto-migration')).toBe(true);
    expect(config.capabilities.has('authz-manual-migration')).toBe(false);
  });

  test('still rejects both halves of a pair declared together', () => {
    const issues = issuesFrom(() =>
      loadConfig(validEnv({ CAPABILITIES: 'support-url,no-support-url' })),
    );
    expect(issues.join('\n')).toContain('mutually-exclusive');
  });

  test('rejects a capability declared without the one it is part of', () => {
    const issues = issuesFrom(() => loadConfig(validEnv({ CAPABILITIES: 'analytics-pii' })));
    expect(issues.join('\n')).toContain('declares "analytics-pii" without "analytics"');
  });

  test('accepts a capability together with the one it is part of', () => {
    const config = loadConfig(
      validEnv({ CAPABILITIES: 'analytics,analytics-in-context,analytics-pii' }),
    );
    expect(config.capabilities.has('analytics-in-context')).toBe(true);
    expect(config.capabilities.has('analytics-pii')).toBe(true);
  });

  test('requires CMS_BASE_URL when studio is declared', () => {
    const issues = issuesFrom(() => loadConfig(validEnv({ CAPABILITIES: 'studio' })));
    expect(issues.join('\n')).toContain('declares "studio" but CMS_BASE_URL is not set');
  });

  test('accepts studio with a Studio origin', () => {
    const config = loadConfig(
      validEnv({ CAPABILITIES: 'studio', CMS_BASE_URL: 'http://studio.local.openedx.io' }),
    );
    expect(config.capabilities.has('studio')).toBe(true);
    expect(config.baseUrls.studio).toBe('http://studio.local.openedx.io');
  });

  test('leaves CMS_BASE_URL optional without studio', () => {
    expect(loadConfig(validEnv({ CAPABILITIES: 'notes' })).baseUrls.studio).toBeUndefined();
  });
});

test.describe('loadConfig — account backend', { tag: '@unit' }, () => {
  test('defaults to the automatic backend', () => {
    expect(loadConfig(validEnv()).accountBackend).toBe('automatic');
  });

  test('accepts a known backend', () => {
    expect(loadConfig(validEnv({ ACCOUNT_BACKEND: 'manual' })).accountBackend).toBe('manual');
  });

  test('rejects an unknown backend', () => {
    const issues = issuesFrom(() => loadConfig(validEnv({ ACCOUNT_BACKEND: 'telepathy' })));
    expect(issues.join('\n')).toContain('ACCOUNT_BACKEND "telepathy" is not recognized');
  });
});

test.describe('loadConfig — mailbox provider', { tag: '@unit' }, () => {
  const MAILPIT_PLUGIN = './plugins/mailpit.plugin.ts';

  test('leaves e-mail off, with no provider, by default', () => {
    const config = loadConfig(validEnv());

    expect(config.capabilities.has('email-inbox')).toBe(false);
    expect(config.mailProvider).toBeUndefined();
    expect(config.customMailProviderPlugins.size).toBe(0);
  });

  test('requires MAIL_PROVIDER when email-inbox is declared', () => {
    const issues = issuesFrom(() => loadConfig(validEnv({ CAPABILITIES: 'email-inbox' })));

    expect(issues.join('\n')).toContain('declares "email-inbox" but MAIL_PROVIDER is not set');
  });

  test('requires a provider plugin when MAIL_PROVIDER is set', () => {
    const issues = issuesFrom(() => loadConfig(validEnv({ MAIL_PROVIDER: 'mailpit' })));

    expect(issues.join('\n')).toContain('CUSTOM_MAIL_PROVIDER_PLUGINS is empty');
  });

  test('rejects a provider plugin path that does not exist', () => {
    const issues = issuesFrom(() =>
      loadConfig(
        validEnv({
          MAIL_PROVIDER: 'mailpit',
          CUSTOM_MAIL_PROVIDER_PLUGINS: './plugins/no-such.plugin.ts',
        }),
      ),
    );

    expect(issues.join('\n')).toContain(
      'CUSTOM_MAIL_PROVIDER_PLUGINS refers to "./plugins/no-such.plugin.ts"',
    );
  });

  test('accepts email-inbox with a configured provider', () => {
    const config = loadConfig(
      validEnv({
        CAPABILITIES: 'email-inbox',
        MAIL_PROVIDER: 'mailpit',
        CUSTOM_MAIL_PROVIDER_PLUGINS: MAILPIT_PLUGIN,
      }),
    );

    expect(config.capabilities.has('email-inbox')).toBe(true);
    expect(config.mailProvider).toBe('mailpit');
    expect([...config.customMailProviderPlugins]).toEqual([MAILPIT_PLUGIN]);
  });
});

test.describe('loadConfig — the LTI test tool', { tag: '@unit' }, () => {
  test('has no tool unless lti-tool is declared', () => {
    expect(loadConfig(validEnv({ CAPABILITIES: 'lti' })).ltiTool).toBeUndefined();
  });

  test('serves the tool at lti.<LMS host>:8765 by default, reached on this machine', () => {
    const config = loadConfig(validEnv({ CAPABILITIES: 'lti,lti-tool' }));

    expect(config.ltiTool).toEqual({
      baseUrl: 'http://lti.local.openedx.io:8765',
      host: 'lti.local.openedx.io',
      controlUrl: 'http://127.0.0.1:8765',
    });
  });

  test('takes LTI_TOOL_BASE_URL on the same site', () => {
    const config = loadConfig(
      validEnv({ CAPABILITIES: 'lti,lti-tool', LTI_TOOL_BASE_URL: 'http://tool.openedx.io:9000' }),
    );

    expect(config.ltiTool).toMatchObject({
      host: 'tool.openedx.io',
      controlUrl: 'http://127.0.0.1:9000',
    });
  });

  test('reaches a tool on port 80 at port 80', () => {
    const config = loadConfig(
      validEnv({ CAPABILITIES: 'lti,lti-tool', LTI_TOOL_BASE_URL: 'http://tool.openedx.io:80' }),
    );

    expect(config.ltiTool).toMatchObject({
      baseUrl: 'http://tool.openedx.io',
      controlUrl: 'http://127.0.0.1:80',
    });
  });

  test('rejects the bundled tool for an HTTPS LMS, and points at saltire', () => {
    const issues = issuesFrom(() =>
      loadConfig({
        LMS_BASE_URL: 'https://lms.example.org',
        APPS_BASE_URL: 'https://apps.example.org',
        CAPABILITIES: 'lti,lti-tool',
      }),
    );
    expect(issues.join('\n')).toContain('cannot be launched from an HTTPS LMS');
    expect(issues.join('\n')).toContain('LTI_TOOL_PROVIDER=saltire');
  });

  test('takes an HTTPS LMS when another provider is selected', () => {
    const config = loadConfig({
      LMS_BASE_URL: 'https://lms.example.org',
      APPS_BASE_URL: 'https://apps.example.org',
      CAPABILITIES: 'lti,lti-tool',
      LTI_TOOL_PROVIDER: 'saltire',
      CUSTOM_LTI_TOOL_PROVIDER_PLUGINS: './plugins/saltire.plugin.ts',
    });
    expect(config.ltiTool).toBeUndefined();
  });

  test('rejects a tool host off the LMS site, or the LMS host itself', () => {
    for (const url of ['http://lti.example.com:8765', 'http://local.openedx.io:8765']) {
      const issues = issuesFrom(() =>
        loadConfig(validEnv({ CAPABILITIES: 'lti,lti-tool', LTI_TOOL_BASE_URL: url })),
      );
      expect(issues.join('\n'), url).toContain("must be a host of its own on the LMS's site");
    }
  });

  test('rejects an https tool, which the test tool cannot serve', () => {
    const issues = issuesFrom(() =>
      loadConfig(
        validEnv({
          CAPABILITIES: 'lti,lti-tool',
          LTI_TOOL_BASE_URL: 'https://lti.local.openedx.io',
        }),
      ),
    );
    expect(issues.join('\n')).toContain('LTI_TOOL_BASE_URL must be http://');
  });

  test('uses the bundled tool unless LTI_TOOL_PROVIDER names another', () => {
    const config = loadConfig(validEnv({ CAPABILITIES: 'lti,lti-tool' }));
    expect(config.ltiToolProvider).toBe('local');
    expect(config.customLtiToolProviderPlugins.size).toBe(0);
  });

  test('requires a provider plugin for any provider but local', () => {
    const issues = issuesFrom(() =>
      loadConfig(validEnv({ CAPABILITIES: 'lti,lti-tool', LTI_TOOL_PROVIDER: 'saltire' })),
    );
    expect(issues.join('\n')).toContain('CUSTOM_LTI_TOOL_PROVIDER_PLUGINS is empty');
  });

  test("applies the bundled tool's host rules only when it is the provider", () => {
    const config = loadConfig(
      validEnv({
        CAPABILITIES: 'lti,lti-tool',
        LTI_TOOL_PROVIDER: 'class-fixture',
        CUSTOM_LTI_TOOL_PROVIDER_PLUGINS: 'tests/lti-tools/fixtures/class-provider.plugin.ts',
        LTI_TOOL_BASE_URL: 'https://elsewhere.example.com',
      }),
    );
    expect(config.ltiToolProvider).toBe('class-fixture');
    expect(config.ltiTool).toBeUndefined();
  });

  test('requires lti alongside lti-tool', () => {
    const issues = issuesFrom(() => loadConfig(validEnv({ CAPABILITIES: 'lti-tool' })));
    expect(issues.join('\n')).toContain('declares "lti-tool" without "lti"');
  });
});

test.describe('parseCustomTestDirs', { tag: '@unit' }, () => {
  test('has no external directories by default', () => {
    expect(parseCustomTestDirs(undefined)).toEqual({ dirs: [], issues: [] });
  });

  test('accepts an existing directory', () => {
    expect(parseCustomTestDirs('./tests').dirs).toEqual(['./tests']);
  });

  test('ignores blank entries', () => {
    expect(parseCustomTestDirs('./tests, ,').dirs).toEqual(['./tests']);
  });

  test('rejects a directory that does not exist', () => {
    expect(parseCustomTestDirs('./no-such-dir').issues.join('\n')).toContain(
      'CUSTOM_TEST_DIRS refers to "./no-such-dir"',
    );
  });

  test('rejects a path that is a file, not a directory', () => {
    expect(parseCustomTestDirs('./package.json').issues.join('\n')).toContain(
      'CUSTOM_TEST_DIRS refers to "./package.json", which is not a directory.',
    );
  });
});

test.describe('loadConfig — credentials', { tag: '@unit' }, () => {
  test('accepts a paired admin username and password', () => {
    const config = loadConfig(validEnv({ ADMIN_USERNAME: 'edx', ADMIN_PASSWORD: 'secret' }));
    expect(config.credentials.admin).toEqual({ username: 'edx', password: 'secret' });
  });

  test('rejects a username without a password', () => {
    const issues = issuesFrom(() => loadConfig(validEnv({ ADMIN_USERNAME: 'edx' })));
    expect(issues.join('\n')).toContain('must be set together');
  });
});

test.describe('loadConfig — boolean coercion', { tag: '@unit' }, () => {
  for (const value of ['true', '1', 'yes', 'YES']) {
    test(`treats ALLOW_CROSS_SITE_ORIGINS="${value}" as true`, () => {
      const config = loadConfig(
        validEnv({
          LMS_BASE_URL: 'https://lms.openedx.io',
          APPS_BASE_URL: 'https://apps.example.com',
          ALLOW_CROSS_SITE_ORIGINS: value,
        }),
      );
      expect(config.allowCrossSiteOrigins).toBe(true);
    });
  }

  test('rejects an unrecognized boolean value', () => {
    expect(() => loadConfig(validEnv({ ALLOW_CROSS_SITE_ORIGINS: 'maybe' }))).toThrow(ConfigError);
  });
});

/**
 * `getConfigIfValid` is what keeps a fresh clone with no `.env` able to run this
 * very project: `playwright.config.ts` and global setup call it instead of
 * `getConfig()`, so an invalid environment is reported rather than thrown.
 *
 * These tests drive `process.env` directly and reset the memoized config around
 * each one. A real value always wins over `.env`, but an *absent* one does not:
 * `getConfig` loads `.env` into whatever is unset, so on a configured machine a
 * stray `CMS_BASE_URL` or `ACCOUNT_BACKEND` would join the values pinned here and
 * change the outcome (a second registrable domain, an unknown backend, …). Every
 * variable the schema reads is therefore set — to a blank, which the schema
 * treats as absent — before the ones a test cares about are given real values.
 */
test.describe('getConfigIfValid', { tag: '@unit' }, () => {
  let saved: Record<string, string | undefined> = {};
  let warnings: string[] = [];
  const realWarn = console.warn;

  test.beforeEach(() => {
    saved = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));
    for (const key of ENV_KEYS) {
      process.env[key] = '';
    }
    warnings = [];
    console.warn = (...args: unknown[]) => warnings.push(args.map(String).join(' '));
    resetConfigCache();
  });

  test.afterEach(() => {
    console.warn = realWarn;
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
    resetConfigCache();
  });

  test('returns the configuration when the environment is valid', () => {
    process.env.LMS_BASE_URL = 'http://local.openedx.io';
    process.env.APPS_BASE_URL = 'http://apps.local.openedx.io';
    process.env.CAPABILITIES = 'discussions';

    expect(getConfigIfValid('spec')?.baseUrls.lms).toBe('http://local.openedx.io');
  });

  test('reports an invalid environment once instead of throwing', () => {
    process.env.LMS_BASE_URL = 'not-a-url';
    process.env.APPS_BASE_URL = 'http://apps.local.openedx.io';
    process.env.CAPABILITIES = 'discussions';

    expect(getConfigIfValid('spec')).toBeUndefined();
    expect(getConfigIfValid('spec')).toBeUndefined();

    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('[spec]');
    expect(warnings[0]).toContain('LMS_BASE_URL');
    // Names the escape hatch the message exists for.
    expect(warnings[0]).toContain('unit');
  });
});

test.describe('loadConfig — MFE mounts', { tag: '@unit' }, () => {
  test('mounts the learning and authoring MFEs on the apps origin by default', () => {
    const config = loadConfig(validEnv());

    expect(config.mfeUrls.learning).toBe('http://apps.local.openedx.io/learning');
    expect(config.mfeUrls.authoring).toBe('http://apps.local.openedx.io/authoring');
    expect(config.mfeUrls.instructorDashboard).toBe(
      'http://apps.local.openedx.io/instructor-dashboard',
    );
    expect(config.mfeUrls.discussions).toBe('http://apps.local.openedx.io/discussions');
    expect(config.mfeUrls.oraGrading).toBe('http://apps.local.openedx.io/ora-grading');
  });

  test('takes the configured MFE mounts, without a trailing slash', () => {
    const config = loadConfig(
      validEnv({
        CMS_BASE_URL: 'http://studio.local.openedx.io',
        LEARNING_MFE_URL: 'http://local.openedx.io/learn/',
        AUTHORING_MFE_URL: 'http://studio.local.openedx.io/authoring',
        INSTRUCTOR_DASHBOARD_MFE_URL: 'http://local.openedx.io/apps/instructor-dashboard/',
        DISCUSSIONS_MFE_URL: 'http://local.openedx.io/discuss/',
        ORA_GRADING_MFE_URL: 'http://apps.local.openedx.io:1993/ora-grading/',
      }),
    );

    expect(config.mfeUrls.learning).toBe('http://local.openedx.io/learn');
    expect(config.mfeUrls.authoring).toBe('http://studio.local.openedx.io/authoring');
    expect(config.mfeUrls.instructorDashboard).toBe(
      'http://local.openedx.io/apps/instructor-dashboard',
    );
    expect(config.mfeUrls.discussions).toBe('http://local.openedx.io/discuss');
    expect(config.mfeUrls.oraGrading).toBe('http://apps.local.openedx.io:1993/ora-grading');
  });

  test('rejects an MFE mount on another registrable domain', () => {
    const issues = issuesFrom(() =>
      loadConfig(validEnv({ LEARNING_MFE_URL: 'http://learn.example.com/learn' })),
    );

    expect(issues.join('\n')).toContain('LEARNING_MFE_URL');
  });
});

test.describe('mfeMountPath', { tag: '@unit' }, () => {
  test('is the mount path without a trailing slash', () => {
    expect(mfeMountPath('http://apps.local.openedx.io/learning')).toBe('/learning');
    expect(mfeMountPath('http://local.openedx.io/learn/')).toBe('/learn');
  });

  test('is empty for an MFE served from an origin root', () => {
    expect(mfeMountPath('http://learning.local.openedx.io')).toBe('');
  });
});

test.describe('loadConfig — notification tray host', { tag: '@unit' }, () => {
  test('opens the tray on the learner dashboard by default', () => {
    expect(loadConfig(validEnv()).notificationTrayHost).toBe('learner-dashboard');
  });

  test('takes the course home where configured', () => {
    const config = loadConfig(validEnv({ NOTIFICATION_TRAY_HOST: 'course-home' }));

    expect(config.notificationTrayHost).toBe('course-home');
  });

  test('rejects an unknown host', () => {
    const issues = issuesFrom(() => loadConfig(validEnv({ NOTIFICATION_TRAY_HOST: 'dashboard' })));

    expect(issues.join('\n')).toContain('NOTIFICATION_TRAY_HOST');
  });
});

test.describe('loadConfig — login JWT cookie name', { tag: '@unit' }, () => {
  test("uses Open edX's default name", () => {
    expect(loadConfig(validEnv()).jwtCookieHeaderPayload).toBe('edx-jwt-cookie-header-payload');
  });

  test('takes the name an install renames it to', () => {
    const config = loadConfig(
      validEnv({ JWT_AUTH_COOKIE_HEADER_PAYLOAD: 'prod-edx-jwt-cookie-header-payload' }),
    );

    expect(config.jwtCookieHeaderPayload).toBe('prod-edx-jwt-cookie-header-payload');
  });

  test('treats a blank value as unset, keeping the default name', () => {
    const config = loadConfig(validEnv({ JWT_AUTH_COOKIE_HEADER_PAYLOAD: '  ' }));

    expect(config.jwtCookieHeaderPayload).toBe('edx-jwt-cookie-header-payload');
  });
});
