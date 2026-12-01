import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { test, expect } from '@playwright/test';

import {
  MAX_ISSUE_BODY,
  SheetReadError,
  WITHOUT_ID,
  acceptCases,
  buildLock,
  diffLines,
  diffLocks,
  driftFingerprint,
  exportUrl,
  fingerprintMarker,
  hashCase,
  issueMarker,
  lockProblems,
  normalizeCell,
  redactEmails,
  parseCsv,
  parseSheetUrl,
  readCases,
  renderDrift,
  specsByTestId,
  type TestPlanLock,
} from '../../scripts/btr-sheet/drift.mts';

const SOURCE = { spreadsheetId: 'sheet-id', gid: '42' };
const HEADER = [
  'Test ID (leave blank)',
  'Test Category',
  'Test Title',
  'Test Setup Notes (if applicable)',
  'Test Description',
  'Status',
];

type Row = readonly [id: string, title: string, setup: string, description: string];

/** A tab as the export gives it: two banner rows, the header, then one row per case. */
function tab(rows: readonly Row[], header: readonly string[] = HEADER): string[][] {
  return [
    ['Completion %', '', '0,0%'],
    ['Progress Bar'],
    [...header],
    ...rows.map(([id, title, setup, description]) => [
      id,
      'General',
      title,
      setup,
      description,
      'Passed',
    ]),
  ];
}

function lockOf(rows: readonly Row[]): TestPlanLock {
  return buildLock('willow', SOURCE, readCases(tab(rows)));
}

const BASE: readonly Row[] = [
  ['TC-00001', 'Sign in', 'A learner exists.', '1. Open the page.\n2. Sign in.'],
  ['TC-00002', 'Register', '', 'Register a new account.'],
  ['TC-00003', 'Enroll', 'A course exists.', 'Enroll from the About page.'],
  ['TC-00004', 'Unenroll', '', 'Unenroll from the dashboard.'],
];

const SPECS = new Map([
  ['TC-00001', ['tests/lms/auth/login.spec.ts']],
  ['TC-00003', ['tests/lms/catalog/enrollment.spec.ts']],
]);

test.describe('BTR test plan drift', { tag: '@unit' }, () => {
  test('every committed lock file is consistent with itself', () => {
    const paths = globSync(join(process.cwd(), '.ci', 'btr-test-plan', '*.json'));
    expect(paths.length).toBeGreaterThan(0);
    for (const path of paths) {
      const lock = JSON.parse(readFileSync(path, 'utf8')) as TestPlanLock;
      expect(lockProblems(lock), path).toEqual([]);
      expect(path.endsWith(`${lock.release}.json`), path).toBe(true);
      // The source is a tab the export URL can name.
      expect(parseSheetUrl(exportUrl(lock.source)), path).toEqual(lock.source);
    }
  });

  test('every case a spec carries is in a locked test plan', () => {
    const locked = new Set(
      globSync(join(process.cwd(), '.ci', 'btr-test-plan', '*.json')).flatMap((path) =>
        Object.keys((JSON.parse(readFileSync(path, 'utf8')) as TestPlanLock).cases),
      ),
    );
    const files = globSync('tests/**/*.spec.ts', { cwd: process.cwd() })
      .map((path) => path.replaceAll('\\', '/'))
      // Their `testId(...)` calls are fixtures of the reporting code.
      .filter((path) => !/^tests\/(reporting|conventions)\//.test(path))
      .map((path) => ({ path, text: readFileSync(join(process.cwd(), path), 'utf8') }));
    const carried = specsByTestId(files);
    expect(carried.size).toBeGreaterThan(0);
    const unknown = [...carried].filter(([id]) => !locked.has(id));
    expect(unknown).toEqual([]);
  });

  test('parses quoted cells with commas, line breaks and doubled quotes', () => {
    const csv = '\uFEFFa,"b,c","line 1\r\nline 2","say ""hi"""\r\n,,\nlast';
    expect(parseCsv(csv)).toEqual([
      ['a', 'b,c', 'line 1\r\nline 2', 'say "hi"'],
      ['', '', ''],
      ['last'],
    ]);
  });

  test('normalizing folds away formatting, not wording', () => {
    expect(normalizeCell('  1. Open\u00A0the  page. \r\n\r\n\r\n2. \u201CSign in\u201D\t ')).toBe(
      '1. Open the page.\n\n2. "Sign in"',
    );
    expect(normalizeCell('Sign in')).not.toBe(normalizeCell('Sign in.'));
  });

  test('a personal e-mail address is never stored; a documentation one is kept', () => {
    expect(redactEmails('Enter email like jane.doe+btr@corp.example.co.uk then Submit')).toBe(
      'Enter email like <email> then Submit',
    );
    const kept = 'user.new@example.com, unknown@EXAMPLE.org and a@mail.example.net';
    expect(redactEmails(kept)).toBe(kept);
    expect(redactEmails('not-example@notexample.com')).toBe('<email>');
    // Redacted before hashing: one personal address swapped for another is not drift.
    expect(normalizeCell('Mail  a.b@corp.test.io ')).toBe(normalizeCell('Mail c.d@other.dev'));
  });

  test("no committed lock file holds an address that could be a person's", () => {
    const paths = globSync(join(process.cwd(), '.ci', 'btr-test-plan', '*.json'));
    const unredacted = paths.filter((path) => {
      const text = readFileSync(path, 'utf8');
      return redactEmails(text) !== text;
    });
    expect(unredacted).toEqual([]);
  });

  test('finds columns by header, wherever they are', () => {
    const moved = ['Notes', 'Test Description', 'Test ID', 'Test Setup Notes', 'Test Title'];
    const rows = [moved, ['n', 'Do it.', 'TC-00009', 'Be ready.', 'A title']];
    expect(readCases(rows).cases.get('TC-00009')).toEqual({
      title: 'A title',
      setup: 'Be ready.',
      description: 'Do it.',
    });
  });

  test('a missing header row or column is an unreadable sheet, not drift', () => {
    expect(() => readCases([['<html>'], ['Sign in to continue']])).toThrow(SheetReadError);
    const renamed = HEADER.map((cell) => (cell === 'Test Description' ? 'Steps' : cell));
    expect(() => readCases(tab(BASE, renamed))).toThrow(/test description/);
  });

  test('keeps rows without an id apart and reports bad and repeated ids', () => {
    const sheet = readCases(
      tab([
        ...BASE,
        ['', 'Not numbered yet', '', 'Something new.'],
        ['', '', '', ''],
        ['TC-1x', 'Bad id', '', 'x'],
        ['TC-00002', 'Register again', '', 'x'],
      ]),
    );
    expect([...sheet.cases.keys()]).toEqual(['TC-00001', 'TC-00002', 'TC-00003', 'TC-00004']);
    expect(sheet.cases.get('TC-00002')?.title).toBe('Register');
    expect(sheet.withoutId.map((row) => row.title)).toEqual(['Not numbered yet']);
    expect(sheet.problems).toHaveLength(2);
  });

  test('a lock is the same whatever order the rows are in', () => {
    const lock = lockOf(BASE);
    expect(lockOf([...BASE].reverse())).toEqual(lock);
    expect(lockProblems(lock)).toEqual([]);
    const first = lock.cases['TC-00001']!;
    expect(first.hash).toBe(hashCase('TC-00001', first));
    expect(lockProblems({ ...lock, caseCount: 9 })).toEqual([
      'caseCount does not match the cases.',
    ]);
  });

  test('an unchanged or merely reformatted sheet is not drift', () => {
    const reformatted = BASE.map(
      ([id, title, setup, description]) =>
        [id, `${title}  `, setup, description.replace('\n', ' \r\n')] as const,
    );
    const drift = diffLocks(lockOf(BASE), lockOf(reformatted), SPECS);
    expect(drift.drifted).toBe(false);
    expect(renderDrift(drift, SOURCE)).toContain('matches');
  });

  test('classifies reworded, added, removed and renumbered cases', () => {
    const live = lockOf([
      ['TC-00001', 'Sign in', 'A learner exists.', '1. Open the page.\n2. Sign in with SSO.'],
      ['TC-00002', 'Register (email)', '', 'Register a new account.'],
      // TC-00003 moved to a new id with its text intact; TC-00004 is gone.
      ['TC-00030', 'Enroll', 'A course exists.', 'Enroll from the About page.'],
      ['TC-00005', 'Brand new', '', 'A new thing.'],
    ]);
    const drift = diffLocks(lockOf(BASE), live, SPECS);
    expect(drift.drifted).toBe(true);
    // The case with a spec comes first.
    expect(drift.changed.map((entry) => entry.id)).toEqual(['TC-00001', 'TC-00002']);
    expect(drift.changed[0]?.fields.map((change) => change.field)).toEqual(['description']);
    expect(drift.changed[0]?.specs).toEqual(['tests/lms/auth/login.spec.ts']);
    expect(drift.changed[1]?.fields.map((change) => change.field)).toEqual(['title']);
    expect(drift.renumbered).toEqual([
      {
        from: 'TC-00003',
        to: 'TC-00030',
        title: 'Enroll',
        specs: ['tests/lms/catalog/enrollment.spec.ts'],
      },
    ]);
    expect(drift.removed.map((entry) => entry.id)).toEqual(['TC-00004']);
    expect(drift.added.map((entry) => entry.id)).toEqual(['TC-00005']);
  });

  test('rows without an id and sheet problems count as drift', () => {
    const live = buildLock(
      'willow',
      SOURCE,
      readCases(tab([...BASE, ['', 'Not numbered yet', '', 'Something new.']])),
    );
    const drift = diffLocks(lockOf(BASE), live, SPECS);
    expect(drift.lockedSheetHash).toBe(drift.liveSheetHash);
    expect(drift.drifted).toBe(true);
    expect(drift.withoutIdAdded).toEqual(['Not numbered yet']);

    const withProblem = diffLocks(lockOf(BASE), lockOf(BASE), SPECS, ['Row 9: bad id.']);
    expect(withProblem.drifted).toBe(true);
    expect(driftFingerprint(withProblem)).not.toBe(
      driftFingerprint(diffLocks(lockOf(BASE), lockOf(BASE), SPECS)),
    );
  });

  test('a sheet that lost most of its cases is refused, not reported', () => {
    expect(() => diffLocks(lockOf(BASE), lockOf(BASE.slice(0, 1)), SPECS)).toThrow(SheetReadError);
    expect(() => diffLocks(lockOf(BASE), lockOf(BASE.slice(0, 2)), SPECS)).not.toThrow();
  });

  test('accepting some cases leaves the rest locked as they were', () => {
    const lock = lockOf(BASE);
    const live = lockOf([
      ['TC-00001', 'Sign in', 'A learner exists.', 'New steps.'],
      ['TC-00002', 'Register (email)', '', 'Register a new account.'],
      ['TC-00003', 'Enroll', 'A course exists.', 'Enroll from the About page.'],
      ['TC-00005', 'Brand new', '', 'A new thing.'],
    ]);
    const next = acceptCases(lock, live, ['TC-00001', 'TC-00004', 'TC-00005']);
    expect(lockProblems(next)).toEqual([]);
    expect(Object.keys(next.cases)).toEqual(['TC-00001', 'TC-00002', 'TC-00003', 'TC-00005']);
    expect(next.cases['TC-00001']?.description).toBe('New steps.');
    expect(next.cases['TC-00002']?.title).toBe('Register');
    expect(diffLocks(next, live, SPECS).changed.map((entry) => entry.id)).toEqual(['TC-00002']);
    expect(() => acceptCases(lock, live, ['TC-00099'])).toThrow(/neither/);
  });

  test('rows without an id are accepted by name, apart from the cases', () => {
    const lock = lockOf(BASE);
    const live = buildLock(
      'willow',
      SOURCE,
      readCases(tab([...BASE, ['', 'Not numbered yet', '', 'Something new.']])),
    );
    // Accepting a case leaves them reported.
    const partial = acceptCases(lock, live, ['TC-00001']);
    expect(diffLocks(partial, live, SPECS).withoutIdAdded).toEqual(['Not numbered yet']);
    const next = acceptCases(lock, live, [WITHOUT_ID]);
    expect(lockProblems(next)).toEqual([]);
    expect(diffLocks(next, live, SPECS).drifted).toBe(false);
  });

  test('maps case ids to the specs that carry them', () => {
    const byId = specsByTestId([
      { path: 'tests/b.spec.ts', text: "annotation: testId('TC-00002')\n// see TC-00009" },
      {
        path: 'tests/a.spec.ts',
        text: "testId('TC-00002'), testId(\n  'TC-00003',\n), testId('TC-00002')",
      },
    ]);
    expect(Object.fromEntries(byId)).toEqual({
      'TC-00002': ['tests/a.spec.ts', 'tests/b.spec.ts'],
      'TC-00003': ['tests/a.spec.ts'],
    });
  });

  test('a line diff marks only what changed', () => {
    expect(diffLines('a\nb\nc', 'a\nB\nc\nd')).toEqual(['  a', '- b', '+ B', '  c', '+ d']);
    expect(diffLines('', 'new')).toEqual(['+ new']);
  });

  test('the issue keeps sheet text inert', () => {
    const live = lockOf([
      ['TC-00001', 'Sign in @octocat `x`', 'A learner exists.', 'Ping @octocat\n```\n# Heading'],
      ...BASE.slice(1),
    ]);
    const drift = diffLocks(lockOf(BASE), live, SPECS);
    const body = renderDrift(drift, SOURCE);
    expect(body.startsWith(`${issueMarker('willow')}\n`)).toBe(true);
    expect(body).toContain(fingerprintMarker(driftFingerprint(drift)));
    // The title is one code span; the description sits in a fence longer than its own.
    expect(body).toContain("### TC-00001 `Sign in @octocat 'x'`");
    expect(body).toContain('````diff\n');
    expect(body).toContain('tests/lms/auth/login.spec.ts');
    // Outside code, the sheet's text contributes no mention and no heading.
    const outsideCode = body
      .replace(/(`{3,})diff\n[\s\S]*?\n\1(?!`)/g, '')
      .replace(/`[^`\n]*`/g, '');
    expect(outsideCode).not.toContain('@octocat');
    expect(outsideCode).not.toContain('# Heading');
  });

  test('an oversized report is cut to fit an issue and says so', () => {
    const many: Row[] = Array.from({ length: 400 }, (_, index) => [
      `TC-${String(index + 1).padStart(5, '0')}`,
      `Case ${index}`,
      '',
      'x'.repeat(300),
    ]);
    const reworded = many.map(
      ([id, title, setup, description]) => [id, title, setup, `${description}y`] as const,
    );
    const drift = diffLocks(lockOf(many), lockOf(reworded), new Map());
    const body = renderDrift(drift, SOURCE);
    expect(body.length).toBeLessThanOrEqual(MAX_ISSUE_BODY);
    expect(body).toMatch(/\d+ more entries left out/);
    expect(renderDrift(drift, SOURCE, Number.MAX_SAFE_INTEGER)).toContain('### TC-00400');
  });

  test('reads a sheet URL and refuses one without a tab', () => {
    const url =
      'https://docs.google.com/spreadsheets/d/abc_-123/edit?gid=1734377285#gid=1734377285';
    expect(parseSheetUrl(url)).toEqual({ spreadsheetId: 'abc_-123', gid: '1734377285' });
    expect(() => parseSheetUrl('https://docs.google.com/spreadsheets/d/abc/edit')).toThrow(/tab/);
  });
});
