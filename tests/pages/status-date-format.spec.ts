import { test, expect } from '@playwright/test';

import { STATUS_DATE_FORMAT } from '../../src/pages/studio/course-outline.page';

const format = (iso: string) =>
  new Intl.DateTimeFormat('en-US', { ...STATUS_DATE_FORMAT, timeZone: 'UTC' }).format(
    new Date(iso),
  );

/**
 * The Studio outline status bar pads the day to two digits, so a check against
 * it must too: with an unpadded day it fails on the 1st to the 9th of a month.
 */
test.describe('Studio status bar date format', { tag: '@unit' }, () => {
  test('pads a single-digit day', () => {
    expect(format('2026-12-01T12:00:00Z')).toBe('Dec 01, 2026');
  });

  test('leaves a two-digit day as it is', () => {
    expect(format('2026-11-30T12:00:00Z')).toBe('Nov 30, 2026');
  });
});
