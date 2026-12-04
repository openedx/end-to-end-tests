import { z } from 'zod';

/**
 * Coerces common truthy/falsy string spellings into a boolean. Applied to env
 * values that represent flags.
 */
const booleanFromEnv = z
  .preprocess(
    (value) => (typeof value === 'string' ? value.trim().toLowerCase() : value),
    z.enum(['true', 'false', '1', '0', 'yes', 'no']),
  )
  .transform((value) => value === 'true' || value === '1' || value === 'yes');

/**
 * Shape and presence of the raw environment. URL, cross-origin, and capability
 * validation that spans multiple variables happens in `load.ts`; here we only
 * assert that required variables are present and individual values are
 * well-formed.
 *
 * Wrapped in a preprocess that trims every string and treats a blank value as
 * absent, so an empty `FOO=` in a `.env` file fails the same "required" check as
 * omitting it entirely — a common footgun.
 */
const envShape = z.object({
  // Base URLs.
  LMS_BASE_URL: z.string(),
  APPS_BASE_URL: z.string(),
  CMS_BASE_URL: z.string().optional(),
  LEARNING_MFE_URL: z.string().optional(),
  AUTHORING_MFE_URL: z.string().optional(),
  INSTRUCTOR_DASHBOARD_MFE_URL: z.string().optional(),
  DISCUSSIONS_MFE_URL: z.string().optional(),
  ORA_GRADING_MFE_URL: z.string().optional(),

  // Where the notification specs open the tray (see tests/lms/notifications/
  // helpers.ts), defaults to 'learner-dashboard'.
  NOTIFICATION_TRAY_HOST: z.enum(['learner-dashboard', 'course-home']).optional(),

  // The login JWT's header/payload cookie name: the install's
  // JWT_AUTH['JWT_AUTH_COOKIE_HEADER_PAYLOAD'], defaults to
  // 'edx-jwt-cookie-header-payload'.
  JWT_AUTH_COOKIE_HEADER_PAYLOAD: z.string().min(1).optional(),

  // Credentials (paired admin/staff account; validated together in load.ts).
  ADMIN_USERNAME: z.string().optional(),
  ADMIN_PASSWORD: z.string().optional(),

  // Tenant / content identifiers.
  ORG: z.string().optional(),
  COURSE_KEY: z.string().optional(),

  // Capability declaration (comma-separated list of capability tags).
  CAPABILITIES: z.string().optional(),

  // Account-creation / activation backends (see src/config/account-backends.ts).
  // Comma-separated file paths of extra account backend plugin modules to load,
  // defaults to none.
  CUSTOM_ACCOUNT_BACKEND_PLUGINS: z.string().optional(),
  // Name of the actual backend to use (built-in or plugin), defaults to 'automatic'.
  ACCOUNT_BACKEND: z.string().optional(),

  // Mailbox providers (see src/mail/). Comma-separated file paths of mailbox
  // provider plugin modules to load, defaults to none; and the name of the one
  // to use. Required together when the `email-inbox` capability is declared.
  CUSTOM_MAIL_PROVIDER_PLUGINS: z.string().optional(),
  MAIL_PROVIDER: z.string().optional(),

  // LTI tool providers (see src/lti-tools/). The provider the LTI specs launch,
  // defaults to 'local' (the suite's bundled tool); comma-separated file paths of
  // provider plugin modules to load, defaults to none.
  LTI_TOOL_PROVIDER: z.string().optional(),
  CUSTOM_LTI_TOOL_PROVIDER_PLUGINS: z.string().optional(),
  // The origin the browser reaches the bundled (`local`) LTI 1.3 test tool at.
  // Defaults to `http://lti.<LMS host>:8765`.
  LTI_TOOL_BASE_URL: z.string().optional(),

  // External test directories (comma-separated paths). A provider points this at
  // its own spec folders; the suite mirrors the tier projects onto each so the
  // external specs run through the same tiers, tags and capability gating in one
  // `playwright test` run — no fork, no second Playwright setup.
  CUSTOM_TEST_DIRS: z.string().optional(),

  // Escape hatch for providers whose origins are not same-site.
  ALLOW_CROSS_SITE_ORIGINS: booleanFromEnv.optional(),
});

/**
 * Every environment variable the configuration reads. Tests that pin
 * `process.env` use this to neutralise the rest, so a developer's own `.env`
 * cannot change their outcome.
 */
export const ENV_KEYS = Object.keys(envShape.shape) as readonly (keyof typeof envShape.shape)[];

export const rawEnvSchema = z.preprocess((value) => {
  if (typeof value !== 'object' || value === null) {
    return value;
  }
  const cleaned: Record<string, unknown> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (trimmed !== '') {
        cleaned[key] = trimmed;
      }
    } else if (raw !== undefined) {
      cleaned[key] = raw;
    }
  }
  return cleaned;
}, envShape);
