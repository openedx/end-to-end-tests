import type { TestError } from '@playwright/test/reporter';

/**
 * Masks credentials in the text Playwright writes about a failure.
 *
 * A failed API request's error carries a call log with every request and
 * response header, the session cookies included, and the URL of every redirect,
 * OAuth codes included. Playwright has no option to leave them out
 * (microsoft/playwright#31717).
 */

const MASK = '[redacted]';

/**
 * A call-log line for a header that holds a credential, e.g. `    - cookie: …`.
 * Anchored to the start of a line, so a message that merely mentions a cookie
 * stays readable. The value stops at an escape character: in a coloured log the
 * last header's line also ends the colour.
 */
const CREDENTIAL_HEADER =
  // oxlint-disable-next-line no-control-regex
  /^((?:\u001b\[\d+m)*[ \t-]*(?:(?:set-)?cookie|(?:proxy-)?authorization|x-csrf-?token|x-api-key):)[^\n\u001b]*/gim;

/** An OAuth credential in a URL's query or fragment. */
const CREDENTIAL_PARAM =
  // oxlint-disable-next-line no-control-regex
  /([?&#](?:code|state|session_state|access_token|id_token|refresh_token)=)[^&#\s"'<>\u001b]+/gi;

/** A JWT, wherever it appears. */
const JWT = /\beyJ[\w-]+\.[\w-]+(?:\.[\w-]*)?/g;

/** `text` with the credentials in it masked. Masking twice changes nothing. */
export function redactCredentials(text: string): string {
  return text
    .replace(CREDENTIAL_HEADER, `$1 ${MASK}`)
    .replace(CREDENTIAL_PARAM, `$1${MASK}`)
    .replace(JWT, MASK);
}

/** Masks the credentials in an error, and in what caused it, **in place**. */
export function redactError(error: TestError | undefined): void {
  if (!error) return;
  for (const key of ['message', 'stack', 'value', 'snippet'] as const) {
    const text = error[key];
    if (text !== undefined) {
      error[key] = redactCredentials(text);
    }
  }
  redactError(error.cause);
}
