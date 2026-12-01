import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

import { test, expect } from '@playwright/test';

import { hashCase, normalizeCell, type TestPlanLock } from '../../scripts/btr-sheet/drift.mts';

/**
 * The Apps Script a test-plan sheet runs (docs/btr_test_plan_sheet.md) cannot
 * import the suite's code, so it carries its own copy of the hash. These specs
 * run the script itself, in a VM with stand-ins for the Apps Script services,
 * against the suite's hash and against a small in-memory sheet.
 */
const SCRIPT_PATH = join(process.cwd(), 'scripts', 'btr-sheet', 'apps-script', 'test-plan-e2e.gs');
const LOCK_PATH = join(process.cwd(), '.ci', 'btr-test-plan', 'willow.json');

const HEADERS = [
  'Test ID (leave blank)',
  'E2E Result',
  'Test Title',
  'Test Setup Notes (if applicable)',
  'Test Description',
  'Status',
  'Pass/Fail',
  'Date Tested\n (double-click)',
  'Comments for Passed Tests',
  'E2E Manual Check',
];
const COLUMN = { result: 1, status: 5, passFail: 6, dateTested: 7, manual: 9 };
const HEADER_ROW = 3;

interface Cell {
  value: string;
  note: string;
}

/** One case row of the fake sheet. */
interface CaseRow {
  readonly result: string;
  readonly manual: string;
  readonly status?: string;
  readonly passFail?: string;
  readonly note?: string;
  readonly dateTested?: string;
}

interface FakeSheet {
  readonly cell: (row: number, column: number) => Cell;
  readonly read: (index: number) => { status: string; passFail: string; note: string };
}

interface Script {
  readonly E2E_PLAN_HASH: (block: unknown) => string[][];
  readonly markE2EPasses: () => number;
  readonly adoptE2EPasses: () => number;
  readonly autoNote_: (value: string) => string;
  readonly LEGACY_AUTO_NOTE: string;
}

/** 'G5' → [5, 7]. The fake sheet is narrower than 26 columns. */
function parseA1(a1: string): [row: number, column: number] {
  return [Number(a1.slice(1)), a1.charCodeAt(0) - 64];
}

/** A `WILLOW TESTS` tab with two banner rows, the header row and the given cases. */
function fakeSheet(rows: readonly CaseRow[]): FakeSheet & { readonly api: unknown } {
  const blank = (): Cell[] => HEADERS.map(() => ({ value: '', note: '' }));
  const grid: Cell[][] = [blank(), blank(), HEADERS.map((value) => ({ value, note: '' }))];
  rows.forEach((row, index) => {
    const cells = blank();
    const set = (column: number, value: string | undefined): void => {
      cells[column] = { value: value ?? '', note: '' };
    };
    set(0, `TC-${String(index + 1).padStart(5, '0')}`);
    set(COLUMN.result, row.result);
    set(COLUMN.manual, row.manual);
    set(COLUMN.status, row.status);
    set(COLUMN.passFail, row.passFail);
    set(COLUMN.dateTested, row.dateTested);
    cells[COLUMN.passFail] = { value: row.passFail ?? '', note: row.note ?? '' };
    grid.push(cells);
  });
  const cell = (row: number, column: number): Cell => {
    const found = grid[row - 1]?.[column - 1];
    if (found === undefined) throw new Error(`No cell at row ${row}, column ${column}.`);
    return found;
  };
  const block = (row: number, column: number, height: number, width: number): Cell[][] =>
    Array.from({ length: height }, (_, r) =>
      Array.from({ length: width }, (_unused, c) => cell(row + r, column + c)),
    );
  const api = {
    getLastRow: () => grid.length,
    getLastColumn: () => HEADERS.length,
    getRange: (row: number, column: number, height = 1, width = 1) => ({
      getDisplayValues: () => block(row, column, height, width).map((r) => r.map((c) => c.value)),
      getNotes: () => block(row, column, height, width).map((r) => r.map((c) => c.note)),
    }),
    getRangeList: (a1s: readonly string[]) => {
      const cells = a1s.map((a1) => cell(...parseA1(a1)));
      const each = (change: (target: Cell) => void) => {
        cells.forEach(change);
        return list;
      };
      const list = {
        setValue: (value: string) => each((target) => (target.value = value)),
        setNote: (note: string) => each((target) => (target.note = note)),
        clearContent: () => each((target) => (target.value = '')),
        clearNote: () => each((target) => (target.note = '')),
      };
      return list;
    },
  };
  return {
    api,
    cell,
    read: (index) => {
      const row = HEADER_ROW + 1 + index;
      const passFail = cell(row, COLUMN.passFail + 1);
      return {
        status: cell(row, COLUMN.status + 1).value,
        passFail: passFail.value,
        note: passFail.note,
      };
    },
  };
}

/** Loads the script with stand-ins for `Utilities`, `SpreadsheetApp` and `Logger`. */
function loadScript(sheet?: { readonly api: unknown }): Script {
  const context = vm.createContext({
    Utilities: {
      DigestAlgorithm: { SHA_256: 'sha256' },
      Charset: { UTF_8: 'utf8' },
      // Apps Script returns the digest as signed bytes.
      computeDigest: (_algorithm: string, text: string) =>
        [...createHash('sha256').update(text, 'utf8').digest()].map((byte) =>
          byte > 127 ? byte - 256 : byte,
        ),
    },
    SpreadsheetApp: { getActive: () => ({ getSheetByName: () => sheet?.api ?? null }) },
    Logger: { log: () => undefined },
  });
  const exported =
    '\n({ E2E_PLAN_HASH, markE2EPasses, adoptE2EPasses, autoNote_, LEGACY_AUTO_NOTE });';
  return vm.runInContext(readFileSync(SCRIPT_PATH, 'utf8') + exported, context) as Script;
}

test.describe('test-plan sheet Apps Script', { tag: '@unit' }, () => {
  test('hashes every locked case as the suite does', () => {
    const lock = JSON.parse(readFileSync(LOCK_PATH, 'utf8')) as TestPlanLock;
    const cases = Object.entries(lock.cases);
    // The sheet's own column order: the hash goes by header, not position.
    const block = [
      ['Test ID (leave blank)', 'E2E Result', 'Test Title', 'Test Setup Notes', 'Test Description'],
      ...cases.map(([id, locked]) => [
        id,
        'verified',
        locked.title,
        locked.setup,
        locked.description,
      ]),
    ];
    const hashes = loadScript()
      .E2E_PLAN_HASH(block)
      .map((row) => row[0]);
    expect(hashes).toEqual(cases.map(([, locked]) => locked.hash));
  });

  test('normalizes a cell as the suite does before hashing it', () => {
    const messy = {
      title: '  “Sign in” page ',
      setup: 'Line one \r\n\r\n\r\n\r\nline  two\t ',
      description: 'Mail jane.doe@corp.example.io, then user.new@example.com​',
    };
    const [hashed, blankId] = loadScript().E2E_PLAN_HASH([
      ['Test Description', 'Test ID', 'Test Setup Notes', 'Test Title'],
      [messy.description, ' TC-00042 ', messy.setup, messy.title],
      ['A row with no id', '', '', ''],
    ]);
    expect(hashed).toEqual([
      hashCase('TC-00042', {
        title: normalizeCell(messy.title),
        setup: normalizeCell(messy.setup),
        description: normalizeCell(messy.description),
      }),
    ]);
    expect(blankId).toEqual(['']);
  });

  test('refuses a block without the test-plan columns', () => {
    const script = loadScript();
    expect(() =>
      script.E2E_PLAN_HASH([
        ['Test ID', 'Test Title'],
        ['TC-00001', 'x'],
      ]),
    ).toThrow(/test setup notes/);
    expect(() => script.E2E_PLAN_HASH('TC-00001')).toThrow(/header row/);
  });

  test('writes the run verdict only where no manual check is asked for and nobody started', () => {
    const sheet = fakeSheet([
      { result: 'verified', manual: 'no' },
      { result: 'failed', manual: 'no', status: 'Not started' },
      { result: 'verified', manual: 'yes' },
      { result: 'partial', manual: 'no' },
      { result: 'verified', manual: 'no', status: 'In progress' },
      { result: 'verified', manual: 'no', passFail: 'Failed', status: 'Completed' },
    ]);
    const script = loadScript(sheet);
    expect(script.markE2EPasses()).toBe(2);
    expect(sheet.read(0)).toEqual({
      status: 'Completed',
      passFail: 'Passed',
      note: script.autoNote_('Passed'),
    });
    expect(sheet.read(1)).toEqual({
      status: 'Completed',
      passFail: 'Failed',
      note: script.autoNote_('Failed'),
    });
    expect(sheet.read(2)).toEqual({ status: '', passFail: '', note: '' });
    expect(sheet.read(3)).toEqual({ status: '', passFail: '', note: '' });
    expect(sheet.read(4)).toEqual({ status: 'In progress', passFail: '', note: '' });
    expect(sheet.read(5)).toEqual({ status: 'Completed', passFail: 'Failed', note: '' });
    // A second run with nothing new changes nothing.
    expect(script.markE2EPasses()).toBe(0);
  });

  test('follows a later run only while the cells still read what it wrote', () => {
    const script = loadScript();
    const wrotePass = { passFail: 'Passed', status: 'Completed', note: script.autoNote_('Passed') };
    const sheet = fakeSheet([
      { result: 'failed', manual: 'no', ...wrotePass },
      { result: 'verified', manual: 'yes', ...wrotePass },
      { result: 'failed', manual: 'no', ...wrotePass, passFail: 'Awaiting result' },
      { result: 'verified', manual: 'yes', ...wrotePass, status: 'Blocked' },
    ]);
    loadScript(sheet).markE2EPasses();
    // The verdict flipped: the pass becomes a fail.
    expect(sheet.read(0)).toEqual({
      status: 'Completed',
      passFail: 'Failed',
      note: script.autoNote_('Failed'),
    });
    // The case now asks for a manual check: emptied.
    expect(sheet.read(1)).toEqual({ status: '', passFail: '', note: '' });
    // A tester changed the verdict or the status: kept, and the note goes.
    expect(sheet.read(2)).toEqual({ status: 'Completed', passFail: 'Awaiting result', note: '' });
    expect(sheet.read(3)).toEqual({ status: 'Blocked', passFail: 'Passed', note: '' });
  });

  test('changes nothing while the import shows no results', () => {
    const script = loadScript();
    const sheet = fakeSheet([
      {
        result: '#REF!',
        manual: '#REF!',
        passFail: 'Passed',
        status: 'Completed',
        note: script.autoNote_('Passed'),
      },
      { result: '', manual: '' },
    ]);
    expect(loadScript(sheet).markE2EPasses()).toBe(0);
    expect(sheet.read(0).passFail).toBe('Passed');
  });

  test('adopts passes an earlier version wrote, with no note or with its older note', () => {
    const script = loadScript();
    const pass = { result: 'verified', manual: 'no', passFail: 'Passed', status: 'Completed' };
    const sheet = fakeSheet([
      pass,
      { ...pass, note: script.LEGACY_AUTO_NOTE },
      { ...pass, note: 'Checked by hand on the sandbox.' },
      { ...pass, dateTested: '2026-12-01' },
      { ...pass, result: 'failed', note: script.LEGACY_AUTO_NOTE },
    ]);
    const bound = loadScript(sheet);
    expect(bound.adoptE2EPasses()).toBe(3);
    expect(sheet.read(0).note).toBe(script.autoNote_('Passed'));
    expect(sheet.read(1).note).toBe(script.autoNote_('Passed'));
    expect(sheet.read(2).note).toBe('Checked by hand on the sandbox.');
    expect(sheet.read(3).note).toBe('');
    // An adopted pass that has failed since is corrected by the next sync.
    bound.markE2EPasses();
    expect(sheet.read(4)).toEqual({
      status: 'Completed',
      passFail: 'Failed',
      note: script.autoNote_('Failed'),
    });
  });
});
