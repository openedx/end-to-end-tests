import type { APIRequestContext } from '@playwright/test';

import type { AppConfig } from '../config';
import { studioJson, studioOrigin, studioWriteHeaders } from './studio-origin';

/**
 * A course's discussion configuration as Studio keeps it — the provider, the
 * posting restrictions and the provider's own settings — through the API the
 * Pages & Resources "Configure discussions" dialog reads and saves
 * (`/api/discussions/v0/course/<key>/settings` and `…/providers`). Not the
 * LMS forum API (`src/api/discussions.ts`), which reads and writes posts.
 *
 * DRF views that accept the JWT or the Studio session; a write needs CSRF.
 */
export const DISCUSSIONS_CONFIG_PATH = '/api/discussions/v0/course/';

/** The `openedx` / `legacy` provider's settings, stored on the course itself. */
export interface DiscussionPluginConfiguration {
  readonly allow_anonymous?: boolean;
  readonly allow_anonymous_to_peers?: boolean;
  /** `[start, end]` pairs, each `YYYY-MM-DDTHH:mm` (UTC). */
  readonly discussion_blackouts?: readonly (readonly [string, string])[];
  /** Course-wide topics by name; `course` is the id of the General topic. */
  readonly discussion_topics?: Readonly<Record<string, { readonly id: string }>>;
  readonly [key: string]: unknown;
}

export interface DiscussionsConfiguration {
  readonly enabled: boolean;
  readonly provider_type: string;
  /** `disabled` (posting open), `enabled` (posting closed) or `scheduled` (blackouts). */
  readonly posting_restrictions: 'disabled' | 'enabled' | 'scheduled';
  readonly plugin_configuration: DiscussionPluginConfiguration;
}

/** The providers a course may pick from, in the order Studio lists them. */
export interface DiscussionProviders {
  readonly active: string;
  readonly available: Readonly<
    Record<string, { readonly admin_only_config?: boolean; readonly supports_lti?: boolean }>
  >;
}

const configUrl = (config: AppConfig, courseKey: string, leaf: 'settings' | 'providers') =>
  `${studioOrigin(config)}${DISCUSSIONS_CONFIG_PATH}${courseKey}/${leaf}`;

export async function fetchDiscussionsConfiguration(
  request: APIRequestContext,
  config: AppConfig,
  courseKey: string,
): Promise<DiscussionsConfiguration> {
  return studioJson(
    await request.get(configUrl(config, courseKey, 'settings')),
    `Reading the discussion configuration of ${courseKey}`,
  );
}

export async function fetchDiscussionProviders(
  request: APIRequestContext,
  config: AppConfig,
  courseKey: string,
): Promise<DiscussionProviders> {
  return studioJson(
    await request.get(configUrl(config, courseKey, 'providers')),
    `Reading the discussion providers of ${courseKey}`,
  );
}

/**
 * Saves part of a course's discussion configuration, as the dialog's Save does.
 * Only the `plugin_configuration` keys sent are written to the course (the
 * `openedx` provider keeps them as course fields), so a partial update leaves
 * the others as they were.
 */
export async function updateDiscussionsConfiguration(
  request: APIRequestContext,
  config: AppConfig,
  courseKey: string,
  update: {
    readonly posting_restrictions?: DiscussionsConfiguration['posting_restrictions'];
    readonly plugin_configuration?: DiscussionPluginConfiguration;
  },
): Promise<DiscussionsConfiguration> {
  return studioJson(
    await request.post(configUrl(config, courseKey, 'settings'), {
      headers: await studioWriteHeaders(request, config),
      data: update,
    }),
    `Saving the discussion configuration of ${courseKey}`,
  );
}
