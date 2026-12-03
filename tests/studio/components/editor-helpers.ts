import type { APIRequestContext, TestInfo } from '@playwright/test';

import type { AppConfig } from '../../../src/config';
import { createXBlock, updateXBlock } from '../../../src/api';

/** A short suffix unique to this test and retry, for the test's own names. */
export function runSuffix(testInfo: TestInfo): string {
  return `${testInfo.testId.slice(-6)}r${testInfo.retry}`;
}

/**
 * A single-select problem's OLX: the question as its label and one choice per
 * text, `correct` the index of the right one. All of it is the test's own data.
 */
export function singleSelectOlx(question: string, choices: readonly string[], correct = 0): string {
  const options = choices
    .map((text, i) => `<choice correct="${i === correct ? 'true' : 'false'}">${text}</choice>`)
    .join('');
  return (
    `<problem><multiplechoiceresponse><label>${question}</label>` +
    `<choicegroup type="MultipleChoice">${options}</choicegroup>` +
    `</multiplechoiceresponse></problem>`
  );
}

/** A text-input problem's OLX: the question as its label and one accepted answer. */
export function textInputOlx(question: string, answer: string): string {
  return (
    `<problem><stringresponse answer="${answer}" type="ci"><label>${question}</label>` +
    `<textline size="20"/></stringresponse></problem>`
  );
}

/**
 * OLX the visual editor cannot represent — two response types in one problem —
 * which the problem editor therefore opens in its advanced (OLX) editor.
 */
export function rawOnlyOlx(question: string): string {
  return (
    `<problem><p>${question}</p>` +
    `<multiplechoiceresponse><label>${question} part one</label><choicegroup type="MultipleChoice">` +
    `<choice correct="true">E2E yes</choice><choice correct="false">E2E no</choice>` +
    `</choicegroup></multiplechoiceresponse>` +
    `<stringresponse answer="openedx" type="ci"><label>${question} part two</label>` +
    `<textline size="20"/></stringresponse></problem>`
  );
}

/** Authors a problem from OLX in a unit, under `displayName`; the block stays a draft. */
export async function authorProblemOlx(
  request: APIRequestContext,
  config: AppConfig,
  unitKey: string,
  displayName: string,
  olx: string,
  metadata: Readonly<Record<string, unknown>> = {},
): Promise<string> {
  const usageKey = await createXBlock(request, config, {
    parentLocator: unitKey,
    category: 'problem',
    displayName,
  });
  await updateXBlock(request, config, usageKey, {
    data: olx,
    metadata: { display_name: displayName, ...metadata },
  });
  return usageKey;
}

/** A 1×1 PNG: image bytes of the test's own, for course image uploads. */
export function pngBytes(): Buffer {
  return Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  );
}
