/**
 * Drift between a BTR Release Test Plan sheet and the version the suite was
 * written against. The specs carry a case's id (`testId('TC-00002')`), and the
 * case's wording lives in a sheet that anyone on the BTR can edit, so a
 * reworded, added or removed case never reaches this repository on its own.
 *
 * The "known good" version is a committed lock file per release
 * (`.ci/btr-test-plan/<release>.json`): for each case, the text of the columns
 * a spec depends on and a hash of them, plus one hash over the whole sheet. A
 * check reads the live sheet, builds the same shape and compares the two.
 *
 * Pure: no network and no file system, so a `@unit` spec covers all of it and
 * validates the committed lock files. `scripts/check-btr-drift.mts` is the
 * thin command around it.
 */

import { createHash } from 'node:crypto';

/** The sheet columns a spec is written against, by lock-file field. */
export const CASE_FIELDS = ['title', 'setup', 'description'] as const;

export type CaseField = (typeof CASE_FIELDS)[number];

/** How each column's header starts, lower-cased. The id column is found the same way. */
const HEADER_PREFIXES: Readonly<Record<'id' | CaseField, string>> = {
  id: 'test id',
  title: 'test title',
  setup: 'test setup notes',
  description: 'test description',
};

const FIELD_LABELS: Readonly<Record<CaseField, string>> = {
  title: 'Test Title',
  setup: 'Test Setup Notes',
  description: 'Test Description',
};

const TEST_ID = /^TC-\d{4,}$/;

/** A live sheet with fewer than this share of the locked cases is a bad read, not drift. */
export const MIN_SURVIVING_SHARE = 0.5;

/** GitHub rejects an issue body over 65536 characters; stay well inside it. */
export const MAX_ISSUE_BODY = 60_000;

export type CaseText = Readonly<Record<CaseField, string>>;

export interface LockedCase extends CaseText {
  /** Hash of the id and the three columns, as {@link hashCase} computes it. */
  readonly hash: string;
}

export interface SheetSource {
  readonly spreadsheetId: string;
  /** The tab's numeric id, as in the sheet URL's `gid=`. */
  readonly gid: string;
}

export interface TestPlanLock {
  readonly schemaVersion: 1;
  readonly release: string;
  readonly source: SheetSource;
  /** Hash over every case's hash, in id order. Differs = the sheet drifted. */
  readonly sheetHash: string;
  readonly caseCount: number;
  readonly cases: Readonly<Record<string, LockedCase>>;
  /** Rows with text but no id yet, keyed by a hash of their text. */
  readonly withoutId: Readonly<Record<string, CaseText>>;
}

/** What one read of a sheet tab holds. */
export interface SheetCases {
  readonly cases: ReadonlyMap<string, CaseText>;
  readonly withoutId: readonly CaseText[];
  /** Rows the sheet should not have: a malformed or repeated id. */
  readonly problems: readonly string[];
}

/** The sheet could not be read as a test plan at all. Never reported as drift. */
export class SheetReadError extends Error {}

/**
 * Parses RFC 4180 CSV: quoted cells may hold commas, line breaks and doubled
 * quotes. Google's export writes exactly that.
 */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const source = text.startsWith('\uFEFF') ? text.slice(1) : text;
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char !== '"') {
        cell += char;
      } else if (source[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else {
        quoted = false;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(cell);
      cell = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[i + 1] === '\n') i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += char;
    }
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/** What an address is stored as when it could be a person's. */
export const REDACTED_EMAIL = '<email>';

const EMAIL = /[A-Za-z0-9._%+-]+@((?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,})/g;

/** The domains reserved for documentation (RFC 2606): an address there is nobody's. */
const EXAMPLE_DOMAIN = /(?:^|\.)example\.(?:com|org|net)$/i;

/**
 * Replaces every e-mail address that could belong to a person with
 * {@link REDACTED_EMAIL}. The sheet is edited by hand and a tester's own
 * address ends up in a case now and then; the lock file is committed to a
 * public repository and must not carry it. Addresses at `example.com`, `.org`
 * and `.net` are test data and are kept.
 */
export function redactEmails(value: string): string {
  return value.replace(EMAIL, (address: string, domain: string) =>
    EXAMPLE_DOMAIN.test(domain) ? address : REDACTED_EMAIL,
  );
}

/**
 * The form of a cell that is stored and hashed. Differences that do not change
 * what a case asks for (line endings, trailing or repeated spaces, curly
 * quotes, a non-breaking space, Unicode composition) are folded away, so
 * reformatting a cell is not drift. Personal e-mail addresses are redacted
 * (see {@link redactEmails}), so swapping one such address for another is not
 * drift either. Beyond that the text is the sheet's, typos included: a
 * correction belongs in the sheet, where it then shows up here as drift.
 */
export function normalizeCell(value: string): string {
  return redactEmails(value)
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u00A0\u2007\u202F]/g, ' ')
    .replace(/[\u200B\uFEFF]/g, '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function sha256(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

/** A case's hash: its id and the three columns. 16 hex characters. */
export function hashCase(id: string, text: CaseText): string {
  return sha256(JSON.stringify([id, text.title, text.setup, text.description])).slice(0, 16);
}

/** A hash of the text alone, so the same case under another id can be recognised. */
export function hashText(text: CaseText): string {
  return sha256(JSON.stringify([text.title, text.setup, text.description])).slice(0, 16);
}

function compareIds(a: string, b: string): number {
  return a.localeCompare(b, 'en', { numeric: true });
}

/** The hash over all cases, independent of the order of the sheet's rows. */
export function hashSheet(cases: Readonly<Record<string, { readonly hash: string }>>): string {
  const lines = Object.entries(cases)
    .sort(([a], [b]) => compareIds(a, b))
    .map(([id, locked]) => `${id}:${locked.hash}`);
  return sha256(lines.join('\n'));
}

function isBlank(text: CaseText): boolean {
  return CASE_FIELDS.every((field) => text[field] === '');
}

/**
 * Reads the cases out of a tab's rows. Columns are found by their header, not
 * their position, so a moved or inserted column changes nothing.
 *
 * @throws {SheetReadError} when the header row or one of the columns is missing.
 */
export function readCases(rows: readonly (readonly string[])[]): SheetCases {
  const headerPrefix = HEADER_PREFIXES.id;
  const headerIndex = rows.findIndex((row) =>
    row.some((cell) => normalizeCell(cell).toLowerCase().startsWith(headerPrefix)),
  );
  if (headerIndex === -1) {
    throw new SheetReadError(
      `No header row: no cell starts with "${headerPrefix}". Was the tab renamed or restructured?`,
    );
  }
  const headers = (rows[headerIndex] ?? []).map((cell) => normalizeCell(cell).toLowerCase());
  const column = (name: 'id' | CaseField): number => {
    const index = headers.findIndex((header) => header.startsWith(HEADER_PREFIXES[name]));
    if (index === -1) {
      throw new SheetReadError(
        `No column whose header starts with "${HEADER_PREFIXES[name]}". ` +
          `Headers found: ${headers.filter((header) => header !== '').join(' | ')}`,
      );
    }
    return index;
  };
  const columns = {
    id: column('id'),
    title: column('title'),
    setup: column('setup'),
    description: column('description'),
  };

  const cases = new Map<string, CaseText>();
  const withoutId: CaseText[] = [];
  const problems: string[] = [];
  rows.slice(headerIndex + 1).forEach((row, offset) => {
    const at = (index: number): string => normalizeCell(row[index] ?? '');
    const id = at(columns.id);
    const text: CaseText = {
      title: at(columns.title),
      setup: at(columns.setup),
      description: at(columns.description),
    };
    const rowNumber = headerIndex + offset + 2;
    if (id === '') {
      if (!isBlank(text)) withoutId.push(text);
    } else if (!TEST_ID.test(id)) {
      problems.push(`Row ${rowNumber}: "${id}" is not a test id of the form TC-00001.`);
    } else if (cases.has(id)) {
      problems.push(`Row ${rowNumber}: ${id} appears more than once; the first row is used.`);
    } else {
      cases.set(id, text);
    }
  });
  return { cases, withoutId, problems };
}

/** Builds the lock a sheet read would be committed as. Keys are sorted, so the file is stable. */
export function buildLock(release: string, source: SheetSource, sheet: SheetCases): TestPlanLock {
  const cases: Record<string, LockedCase> = {};
  for (const id of [...sheet.cases.keys()].sort(compareIds)) {
    const text = sheet.cases.get(id)!;
    cases[id] = { hash: hashCase(id, text), ...text };
  }
  const withoutId: Record<string, CaseText> = {};
  for (const text of sheet.withoutId) {
    withoutId[hashText(text)] = text;
  }
  return {
    schemaVersion: 1,
    release,
    source,
    sheetHash: hashSheet(cases),
    caseCount: Object.keys(cases).length,
    cases,
    withoutId: Object.fromEntries(
      Object.entries(withoutId).sort(([a], [b]) => a.localeCompare(b, 'en')),
    ),
  };
}

/** In an `--only` list: the rows that have no test id, which no id can name. */
export const WITHOUT_ID = 'without-id';

/**
 * Accepts the live sheet's version of only the given cases into a lock: a case
 * the sheet no longer has is dropped, a new one is added, the rest stay as
 * they were locked. For reviewing a drift a few specs at a time.
 * {@link WITHOUT_ID} in the list accepts the sheet's rows without a test id,
 * all of them at once.
 *
 * @throws {Error} for an id that neither the lock nor the live sheet holds.
 */
export function acceptCases(
  lock: TestPlanLock,
  live: TestPlanLock,
  ids: readonly string[],
): TestPlanLock {
  const cases: Record<string, LockedCase> = { ...lock.cases };
  for (const id of ids) {
    if (id === WITHOUT_ID) continue;
    if (!(id in lock.cases) && !(id in live.cases)) {
      throw new Error(`${id} is in neither the lock nor the live sheet.`);
    }
    const accepted = live.cases[id];
    if (accepted !== undefined) {
      cases[id] = accepted;
    } else {
      delete cases[id];
    }
  }
  const sorted = Object.fromEntries(Object.entries(cases).sort(([a], [b]) => compareIds(a, b)));
  return {
    ...lock,
    sheetHash: hashSheet(sorted),
    caseCount: Object.keys(sorted).length,
    cases: sorted,
    withoutId: ids.includes(WITHOUT_ID) ? live.withoutId : lock.withoutId,
  };
}

/** Everything wrong with a lock file's own bookkeeping; empty when it is consistent. */
export function lockProblems(lock: TestPlanLock): string[] {
  const problems: string[] = [];
  const ids = Object.keys(lock.cases);
  for (const [id, locked] of Object.entries(lock.cases)) {
    if (!TEST_ID.test(id)) problems.push(`${id}: not a test id.`);
    if (locked.hash !== hashCase(id, locked)) problems.push(`${id}: hash does not match its text.`);
    for (const field of CASE_FIELDS) {
      if (locked[field] !== normalizeCell(locked[field])) {
        problems.push(`${id}: ${field} is not in normalized form.`);
      }
    }
  }
  if (ids.join() !== [...ids].sort(compareIds).join()) problems.push('Cases are not in id order.');
  if (lock.caseCount !== ids.length) problems.push('caseCount does not match the cases.');
  if (lock.sheetHash !== hashSheet(lock.cases)) problems.push('sheetHash does not match.');
  return problems;
}

/** Which spec files carry each case id, from their `testId('TC-00001')` annotations. */
export function specsByTestId(
  files: readonly { readonly path: string; readonly text: string }[],
): Map<string, string[]> {
  const byId = new Map<string, string[]>();
  for (const file of [...files].sort((a, b) => a.path.localeCompare(b.path, 'en'))) {
    const ids = new Set(
      [...file.text.matchAll(/testId\(\s*['"](TC-\d{4,})['"]/g)].flatMap((m) => m[1] ?? []),
    );
    for (const id of ids) {
      byId.set(id, [...(byId.get(id) ?? []), file.path]);
    }
  }
  return byId;
}

export interface FieldChange {
  readonly field: CaseField;
  readonly before: string;
  readonly after: string;
}

export interface ChangedCase {
  readonly id: string;
  readonly title: string;
  readonly fields: readonly FieldChange[];
  readonly specs: readonly string[];
}

export interface ListedCase {
  readonly id: string;
  readonly title: string;
  readonly specs: readonly string[];
}

export interface RenumberedCase {
  readonly from: string;
  readonly to: string;
  readonly title: string;
  /** Specs still carrying the old id. */
  readonly specs: readonly string[];
}

export interface Drift {
  readonly release: string;
  readonly lockedSheetHash: string;
  readonly liveSheetHash: string;
  readonly lockedCount: number;
  readonly liveCount: number;
  readonly drifted: boolean;
  /** Reworded cases, those with specs first. */
  readonly changed: readonly ChangedCase[];
  readonly added: readonly ListedCase[];
  readonly removed: readonly ListedCase[];
  /** A removed case whose exact text reappeared under one new id. */
  readonly renumbered: readonly RenumberedCase[];
  readonly withoutIdAdded: readonly string[];
  readonly withoutIdRemoved: readonly string[];
  readonly problems: readonly string[];
}

/**
 * Compares the lock with a lock built from the live sheet.
 *
 * @throws {SheetReadError} when the live sheet kept too few of the locked
 * cases to be a believable read (see {@link MIN_SURVIVING_SHARE}).
 */
export function diffLocks(
  lock: TestPlanLock,
  live: TestPlanLock,
  specs: ReadonlyMap<string, readonly string[]>,
  problems: readonly string[] = [],
): Drift {
  const lockedIds = Object.keys(lock.cases);
  const surviving = lockedIds.filter((id) => id in live.cases).length;
  if (lockedIds.length > 0 && surviving < lockedIds.length * MIN_SURVIVING_SHARE) {
    throw new SheetReadError(
      `The live sheet holds ${surviving} of the ${lockedIds.length} locked cases. ` +
        'That reads as a broken export or a restructured sheet, not as drift; nothing was compared.',
    );
  }
  const specsOf = (id: string): readonly string[] => specs.get(id) ?? [];
  const withSpecsFirst = <T extends { readonly id: string; readonly specs: readonly string[] }>(
    items: T[],
  ): T[] =>
    items.sort(
      (a, b) => Number(b.specs.length > 0) - Number(a.specs.length > 0) || compareIds(a.id, b.id),
    );

  const changed: ChangedCase[] = [];
  for (const [id, before] of Object.entries(lock.cases)) {
    const after = live.cases[id];
    if (after === undefined || after.hash === before.hash) continue;
    changed.push({
      id,
      title: after.title,
      fields: CASE_FIELDS.filter((field) => before[field] !== after[field]).map((field) => ({
        field,
        before: before[field],
        after: after[field],
      })),
      specs: specsOf(id),
    });
  }

  const removedCases = Object.entries(lock.cases).filter(([id]) => !(id in live.cases));
  const addedCases = Object.entries(live.cases).filter(([id]) => !(id in lock.cases));
  const addedByText = new Map<string, string[]>();
  for (const [id, text] of addedCases) {
    const key = hashText(text);
    addedByText.set(key, [...(addedByText.get(key) ?? []), id]);
  }
  const renumbered: RenumberedCase[] = [];
  for (const [from, text] of removedCases) {
    const matches = isBlank(text) ? [] : (addedByText.get(hashText(text)) ?? []);
    const to = matches.length === 1 ? matches[0] : undefined;
    if (to !== undefined && !renumbered.some((entry) => entry.to === to)) {
      renumbered.push({ from, to, title: text.title, specs: specsOf(from) });
    }
  }
  const movedFrom = new Set(renumbered.map((entry) => entry.from));
  const movedTo = new Set(renumbered.map((entry) => entry.to));

  const withoutIdAdded = Object.entries(live.withoutId)
    .filter(([key]) => !(key in lock.withoutId))
    .map(([, text]) => text.title);
  const withoutIdRemoved = Object.entries(lock.withoutId)
    .filter(([key]) => !(key in live.withoutId))
    .map(([, text]) => text.title);

  const removed = removedCases
    .filter(([id]) => !movedFrom.has(id))
    .map(([id, text]) => ({ id, title: text.title, specs: specsOf(id) }));
  const added = addedCases
    .filter(([id]) => !movedTo.has(id))
    .map(([id, text]) => ({ id, title: text.title, specs: specsOf(id) }));

  return {
    release: lock.release,
    lockedSheetHash: lock.sheetHash,
    liveSheetHash: live.sheetHash,
    lockedCount: lock.caseCount,
    liveCount: live.caseCount,
    drifted:
      lock.sheetHash !== live.sheetHash ||
      withoutIdAdded.length > 0 ||
      withoutIdRemoved.length > 0 ||
      problems.length > 0,
    changed: withSpecsFirst(changed),
    added: added.sort((a, b) => compareIds(a.id, b.id)),
    removed: withSpecsFirst(removed),
    renumbered,
    withoutIdAdded,
    withoutIdRemoved,
    problems,
  };
}

/**
 * One value that changes whenever the reported drift does, so the workflow can
 * tell a sheet that moved again from one it has already reported.
 */
export function driftFingerprint(drift: Drift): string {
  return sha256(
    JSON.stringify([
      drift.lockedSheetHash,
      drift.liveSheetHash,
      drift.withoutIdAdded,
      drift.withoutIdRemoved,
      drift.problems,
    ]),
  ).slice(0, 16);
}

/** A line diff (longest common subsequence), as `-`/`+`/space prefixed lines. */
export function diffLines(before: string, after: string): string[] {
  const a = before === '' ? [] : before.split('\n');
  const b = after === '' ? [] : after.split('\n');
  // lcs(i, j): the longest common subsequence of a[i..] and b[j..], in one flat table.
  const width = b.length + 1;
  const table = new Uint32Array((a.length + 1) * width);
  const lcs = (i: number, j: number): number => table[i * width + j] ?? 0;
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i * width + j] =
        a[i] === b[j] ? lcs(i + 1, j + 1) + 1 : Math.max(lcs(i + 1, j), lcs(i, j + 1));
    }
  }
  const out: string[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      out.push(`  ${a[i]}`);
      i += 1;
      j += 1;
    } else if (lcs(i + 1, j) >= lcs(i, j + 1)) {
      out.push(`- ${a[i]}`);
      i += 1;
    } else {
      out.push(`+ ${b[j]}`);
      j += 1;
    }
  }
  for (; i < a.length; i += 1) out.push(`- ${a[i]}`);
  for (; j < b.length; j += 1) out.push(`+ ${b[j]}`);
  return out;
}

/**
 * Sheet text on one line inside a code span. The sheet is edited by people
 * outside this repository: a code span keeps an `@name` in it from notifying
 * anyone and keeps its Markdown from rendering.
 */
function inline(value: string): string {
  const flat = value.replace(/\s+/g, ' ').replace(/`/g, "'").trim();
  return flat === '' ? '_(empty)_' : `\`${flat}\``;
}

/** A fenced block whose fence is longer than any run of backticks inside it. */
function fenced(lines: readonly string[], language: string): string[] {
  const longest = Math.max(2, ...lines.map((line) => /`+/.exec(line)?.[0].length ?? 0));
  const fence = '`'.repeat(longest + 1);
  return [`${fence}${language}`, ...lines, fence];
}

function specList(specs: readonly string[]): string {
  return specs.length === 0 ? 'no spec' : specs.map((spec) => `\`${spec}\``).join(', ');
}

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

/** The first line of the issue body: how the workflow finds the release's open issue. */
export function issueMarker(release: string): string {
  return `<!-- btr-sheet-drift: ${release} -->`;
}

/** How the workflow tells an already-reported drift from a new one. */
export function fingerprintMarker(fingerprint: string): string {
  return `<!-- btr-sheet-drift-fingerprint: ${fingerprint} -->`;
}

export function issueTitle(release: string): string {
  return `BTR test plan drift: the ${release} sheet differs from the locked version`;
}

/**
 * The issue body (and job summary) for a drift. Blocks are added in order of
 * how much a reader has to do about them, and left out once the body would
 * pass `maxLength`; a closing line says how many were.
 */
export function renderDrift(
  drift: Drift,
  source: SheetSource,
  maxLength: number = MAX_ISSUE_BODY,
): string {
  const sheetUrl = `https://docs.google.com/spreadsheets/d/${source.spreadsheetId}/edit?gid=${source.gid}`;
  const lockPath = `.ci/btr-test-plan/${drift.release}.json`;
  const head: string[] = [
    issueMarker(drift.release),
    fingerprintMarker(driftFingerprint(drift)),
    '',
  ];
  if (!drift.drifted) {
    return [
      ...head,
      `The ${drift.release} BTR test plan matches \`${lockPath}\` (${plural(drift.liveCount, 'case')}).`,
      '',
    ].join('\n');
  }

  const review =
    drift.changed.filter((entry) => entry.specs.length > 0).length +
    drift.removed.filter((entry) => entry.specs.length > 0).length +
    drift.renumbered.filter((entry) => entry.specs.length > 0).length;
  head.push(
    `The [${drift.release} BTR test plan](${sheetUrl}) no longer matches \`${lockPath}\`, ` +
      'the version the specs were written against.',
    '',
    '| | Cases |',
    '| --- | --- |',
    `| Reworded | ${drift.changed.length} |`,
    `| Added | ${drift.added.length} |`,
    `| Removed | ${drift.removed.length} |`,
    `| Renumbered | ${drift.renumbered.length} |`,
    `| **With a spec to review** | **${review}** |`,
    '',
    `Cases: ${drift.lockedCount} locked, ${drift.liveCount} in the sheet. ` +
      `Sheet hash: \`${drift.lockedSheetHash.slice(0, 12)}\` locked, ` +
      `\`${drift.liveSheetHash.slice(0, 12)}\` now.`,
    '',
    'For each case below, read the new wording against the specs that carry its id and change ' +
      'them where the case now asks for something else. Then accept the new version, for the ' +
      'cases reviewed or for the whole sheet, and commit the lock file:',
    '',
    '```sh',
    `npm run btr:drift -- --release ${drift.release} --update --only TC-00001,TC-00002`,
    `npm run btr:drift -- --release ${drift.release} --update`,
    '```',
    '',
    'This issue is rewritten when the sheet changes again and closed once the lock matches.',
    '',
  );

  const blocks: string[][] = [];
  const section = (title: string): void => {
    blocks.push([`## ${title}`, '']);
  };
  if (drift.problems.length > 0) {
    section('Problems in the sheet');
    blocks.push([...drift.problems.map((problem) => `- ${inline(problem)}`), '']);
  }
  if (drift.changed.length > 0) {
    section(`Reworded (${drift.changed.length})`);
    for (const entry of drift.changed) {
      const block = [
        `### ${entry.id} ${inline(entry.title)}`,
        '',
        `Specs: ${specList(entry.specs)}`,
      ];
      for (const change of entry.fields) {
        block.push(
          '',
          `**${FIELD_LABELS[change.field]}**`,
          '',
          ...fenced(diffLines(change.before, change.after), 'diff'),
        );
      }
      blocks.push([...block, '']);
    }
  }
  const listed = (
    title: string,
    entries: readonly ListedCase[],
    note: (e: ListedCase) => string,
  ) => {
    if (entries.length === 0) return;
    section(`${title} (${entries.length})`);
    for (const entry of entries) {
      blocks.push([`- ${entry.id} ${inline(entry.title)}: ${note(entry)}`]);
    }
    blocks.push(['']);
  };
  listed('Removed', drift.removed, (entry) =>
    entry.specs.length > 0 ? `still carried by ${specList(entry.specs)}` : 'no spec',
  );
  if (drift.renumbered.length > 0) {
    section(`Renumbered (${drift.renumbered.length})`);
    for (const entry of drift.renumbered) {
      const note =
        entry.specs.length > 0 ? `old id still carried by ${specList(entry.specs)}` : 'no spec';
      blocks.push([`- ${entry.from} is now ${entry.to} ${inline(entry.title)}: ${note}`]);
    }
    blocks.push(['']);
  }
  listed('Added', drift.added, (entry) =>
    entry.specs.length > 0
      ? `already carried by ${specList(entry.specs)}`
      : 'no spec; cover it or list it in `docs/coverage_gaps.md`',
  );
  if (drift.withoutIdAdded.length > 0 || drift.withoutIdRemoved.length > 0) {
    section('Rows without a test id');
    blocks.push([
      `No spec can carry these. Accept them with \`--update --only ${WITHOUT_ID}\` (or a whole \`--update\`).`,
      '',
      ...drift.withoutIdAdded.map((title) => `- New row, no id yet: ${inline(title)}`),
      ...drift.withoutIdRemoved.map(
        (title) => `- No longer there (or given an id): ${inline(title)}`,
      ),
      '',
    ]);
  }

  const closing = (omitted: number): string =>
    `_${omitted} more ${omitted === 1 ? 'entry' : 'entries'} left out to fit an issue; ` +
    'the `btr-drift` artifact of the run has the full report._\n';
  const body: string[] = [...head];
  let length = body.join('\n').length;
  const reserve = closing(blocks.length).length + 2;
  for (const [index, block] of blocks.entries()) {
    const text = block.join('\n');
    if (length + text.length + 1 + reserve > maxLength) {
      const omitted = blocks.slice(index).filter((rest) => !rest[0]?.startsWith('## ')).length;
      body.push('', closing(omitted));
      return body.join('\n');
    }
    body.push(...block);
    length += text.length + 1;
  }
  return body.join('\n');
}

/** The CSV export of one tab. A plain GET: it cannot change the sheet. */
export function exportUrl(source: SheetSource): string {
  return `https://docs.google.com/spreadsheets/d/${source.spreadsheetId}/export?format=csv&gid=${source.gid}`;
}

/**
 * Reads the spreadsheet and tab ids out of a sheet URL as a browser shows it.
 *
 * @throws {Error} when the URL names no tab: a spreadsheet's first tab is rarely the test plan.
 */
export function parseSheetUrl(url: string): SheetSource {
  const spreadsheetId = /\/spreadsheets\/d\/([A-Za-z0-9_-]+)/.exec(url)?.[1];
  const gid = /[?#&]gid=(\d+)/.exec(url)?.[1];
  if (spreadsheetId === undefined || gid === undefined) {
    throw new Error(
      `"${url}" is not a sheet URL with a tab: expected https://docs.google.com/spreadsheets/d/<id>/edit?gid=<tab>.`,
    );
  }
  return { spreadsheetId, gid };
}
