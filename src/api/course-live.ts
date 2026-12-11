import type { APIRequestContext } from '@playwright/test';

import type { AppConfig } from '../config';
import { studioJson, studioOrigin } from './studio-origin';

/**
 * A course's Live (video conferencing) configuration — the provider and its LTI
 * 1.1 settings — through the API the Pages & Resources "Configure Live" dialog
 * reads and saves (`/api/course_live/course/<key>/`). Whether the Live app is
 * switched on is `course_apps` (`src/api/course-apps.ts`).
 */
export const COURSE_LIVE_CONFIG_PATH = '/api/course_live/course/';

export interface CourseLiveConfiguration {
  /** `zoom`, `big_blue_button`, … — empty until a provider is saved. */
  readonly provider_type: string;
  readonly enabled: boolean;
  readonly pii_sharing_allowed: boolean;
  readonly lti_configuration: {
    readonly lti_1p1_client_key?: string;
    readonly lti_1p1_launch_url?: string;
    readonly lti_config?: {
      readonly additional_parameters?: Readonly<Record<string, string>>;
    };
  } | null;
}

/** The Live providers the platform offers a course, and the one it uses (empty if none). */
export interface CourseLiveProviders {
  readonly active: string;
  readonly available: Readonly<Record<string, { readonly name?: string }>>;
}

export async function fetchCourseLiveProviders(
  request: APIRequestContext,
  config: AppConfig,
  courseKey: string,
): Promise<CourseLiveProviders> {
  const body = await studioJson<{ readonly providers: CourseLiveProviders }>(
    await request.get(`${studioOrigin(config)}/api/course_live/providers/${courseKey}/`),
    `Reading the Live providers of ${courseKey}`,
  );
  return body.providers;
}

export async function fetchCourseLiveConfiguration(
  request: APIRequestContext,
  config: AppConfig,
  courseKey: string,
): Promise<CourseLiveConfiguration> {
  return studioJson(
    await request.get(`${studioOrigin(config)}${COURSE_LIVE_CONFIG_PATH}${courseKey}/`),
    `Reading the Live configuration of ${courseKey}`,
  );
}
