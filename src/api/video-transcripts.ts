import type { APIRequestContext } from '@playwright/test';

import type { AppConfig } from '../config';
import { studioOrigin } from './studio-origin';
import { XBLOCK_PATH } from './xblock';

/**
 * A course video's transcripts as Studio serves them to the video editor: the
 * block's own `studio_transcript` handler, which the editor uploads, replaces,
 * deletes and downloads through (`…/handler/studio_transcript/translation`).
 * The languages a block holds are its `transcripts` metadata (`GET /xblock/`);
 * the text of one is this download. Session-authed like every Studio handler,
 * so it runs on the author's `page.request`.
 */
export function videoTranscriptPath(usageKey: string): string {
  return `${XBLOCK_PATH}${usageKey}/handler/studio_transcript/translation`;
}

/** What a transcript download answered: its status and, on a 200, the `.srt` text. */
export interface TranscriptDownload {
  readonly status: number;
  readonly text: string;
}

/** Downloads a course video's transcript in `language` (the editor's own download). */
export async function downloadVideoTranscript(
  request: APIRequestContext,
  config: AppConfig,
  usageKey: string,
  language: string,
): Promise<TranscriptDownload> {
  const response = await request.get(
    `${studioOrigin(config)}${videoTranscriptPath(usageKey)}?language_code=${encodeURIComponent(language)}`,
  );
  return { status: response.status(), text: response.ok() ? await response.text() : '' };
}
