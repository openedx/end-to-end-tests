import { readFileSync, writeFileSync } from 'node:fs';

import type {
  Reporter,
  TestCase,
  TestError,
  TestResult,
  TestStep,
} from '@playwright/test/reporter';

import { redactCredentials, redactError } from './redact';

/** The attachment Playwright writes each failure's error and page snapshot to. */
const ERROR_CONTEXT = 'error-context';

/**
 * Masks credentials in every failure before another reporter sees it, so none
 * reaches the log or a report file (see `redact.ts`).
 *
 * It must be **first** in the reporter list: Playwright hands the same error
 * objects to each reporter in turn, and this one edits them in place.
 * `tests/reporting/redact.spec.ts` runs Playwright to check that this still holds.
 */
export default class RedactReporter implements Reporter {
  printsToStdio(): boolean {
    return false;
  }

  onStepEnd(_test: TestCase, _result: TestResult, step: TestStep): void {
    redactError(step.error);
  }

  onTestEnd(_test: TestCase, result: TestResult): void {
    redactError(result.error);
    result.errors.forEach(redactError);

    for (const { name, path } of result.attachments) {
      if (name === ERROR_CONTEXT && path !== undefined) {
        writeFileSync(path, redactCredentials(readFileSync(path, 'utf8')));
      }
    }
  }

  onError(error: TestError): void {
    redactError(error);
  }
}
