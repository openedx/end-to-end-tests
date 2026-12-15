import { test, expect } from '@playwright/test';

import { courseSearchStarts } from '../../src/fixtures';
import { coursesStartingOn } from '../../src/steps';

/** The four course starts the course-search time-zone cases use, as UTC instants. */
const STARTS = courseSearchStarts(2028);
const COURSES = [
  { name: 'A', startUtc: STARTS.A },
  { name: 'B', startUtc: STARTS.B },
  { name: 'C', startUtc: STARTS.C },
  { name: 'F', startUtc: STARTS.F },
];

/** The names of the courses starting on `fromDay`..`toDay` local days in `timeZone`. */
function namesOn(timeZone: string, fromDay: string, toDay?: string): string[] {
  return coursesStartingOn(COURSES, timeZone, fromDay, toDay).map((course) => course.name);
}

/** Which courses a start-date range picked in a time zone must list. */
test.describe('coursesStartingOn', { tag: '@unit' }, () => {
  test('uses the local day east of UTC', () => {
    expect(namesOn('Asia/Tbilisi', '2028-02-01', '2028-02-01')).toEqual(['A', 'B', 'F']);
    expect(namesOn('Asia/Tbilisi', '2028-01-31', '2028-01-31')).toEqual(['C']);
  });

  test('uses the local day west of UTC', () => {
    expect(namesOn('America/New_York', '2028-01-31', '2028-01-31')).toEqual(['A', 'B', 'C']);
    expect(namesOn('America/New_York', '2028-02-01', '2028-02-01')).toEqual(['F']);
  });

  test('uses the UTC day in UTC', () => {
    expect(namesOn('UTC', '2028-01-31', '2028-01-31')).toEqual(['A', 'C']);
    expect(namesOn('UTC', '2028-02-01', '2028-02-01')).toEqual(['B', 'F']);
  });

  test('has no upper end without a last day', () => {
    expect(namesOn('Asia/Tbilisi', '2028-01-31')).toEqual(['A', 'B', 'C', 'F']);
    expect(namesOn('Asia/Tbilisi', '2028-02-01')).toEqual(['A', 'B', 'F']);
  });

  test('includes both ends of a range of two days', () => {
    expect(namesOn('America/New_York', '2028-01-31', '2028-02-01')).toEqual(['A', 'B', 'C', 'F']);
  });
});
