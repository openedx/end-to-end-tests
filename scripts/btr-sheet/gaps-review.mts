/**
 * Keeps the "Cases needing a manual check" table of `docs/coverage_gaps.md`
 * from going stale. The table is the one hand-maintained input to the BTR
 * results export: a case it lists reads `E2E Manual Check: yes` in the test
 * plan sheet even when its tests pass, and a case it does not list is written
 * up as `Passed` / `Completed` without a person looking. Whether a test covers
 * all of what a case asks for is a judgement, so the table cannot be generated;
 * what can be computed is which cases are worth judging again.
 *
 * Three steps, all pure here:
 *
 * 1. {@link buildWorklist}: the cases whose tests or wording changed since the
 *    commit the table's "Reviewed against:" line names.
 * 2. A reviewer (Claude Code in the daily workflow) reads each of them and
 *    writes a decision: the row the case should have, or none.
 *    {@link validateReview} keeps only the decisions that fit the worklist.
 * 3. {@link applyDecisions} edits the table and {@link renderProposal} writes
 *    the issue that offers the result.
 *
 * Nothing here trusts the reviewer beyond the reason and the two sentences of
 * each decision, and those are cleaned before they reach the table.
 */

import { createHash } from 'node:crypto';

import {
  GAP_REASONS,
  type CoverageGap,
  type CoverageGaps,
  type GapReason,
} from './coverage-gaps.mts';
import { REDACTED_EMAIL, redactEmails, type TestPlanLock } from './drift.mts';

const TABLE_START = '<!-- manual-check-table:start -->';
const TABLE_END = '<!-- manual-check-table:end -->';

/** Why a case is worth reading again. */
export const REVIEW_WHYS = [
  'newly carried',
  'no longer carried',
  'specs changed',
  'reworded',
] as const;

export type ReviewWhy = (typeof REVIEW_WHYS)[number];

export interface GapRow {
  readonly reason: GapReason;
  readonly text: string;
}

export interface ReviewCase {
  readonly testId: string;
  readonly why: readonly ReviewWhy[];
  /**
   * A hash of everything a decision rests on: the case's wording, the specs
   * that carry its id and their contents, and its current row. A decision is
   * reused only while this is unchanged.
   */
  readonly evidence: string;
  readonly title: string;
  readonly setup: string;
  readonly description: string;
  /** The specs that carry the id now; empty for a case no test carries any more. */
  readonly specs: readonly string[];
  readonly row: GapRow | null;
}

export interface Worklist {
  readonly schema: 1;
  readonly release: string;
  /** The commit of the table's "Reviewed against:" line. */
  readonly baseline: string;
  /** The commit the worklist was built at. */
  readonly head: string;
  readonly cases: readonly ReviewCase[];
  /** Rows whose id the test plan no longer has. Removed without a review. */
  readonly notInPlan: readonly string[];
  /**
   * Cases left out on purpose: carried before and now, without a row, in a
   * spec file that changed. They were judged complete at the last review, and
   * an edit to a spec seldom makes it check less.
   */
  readonly changedWithoutRow: number;
}

export interface Decision {
  readonly testId: string;
  /** The {@link ReviewCase.evidence} the decision was made on. */
  readonly evidence: string;
  /** The row the case should have; `null` for none. */
  readonly row: GapRow | null;
  /** One sentence saying what the reviewer read to decide. */
  readonly why: string;
}

export interface Change {
  readonly testId: string;
  readonly kind: 'add' | 'remove' | 'change';
  readonly before: GapRow | null;
  readonly after: GapRow | null;
  readonly why: string;
}

/** The commit in a "Reviewed against:" line such as `… (2026-11-19), suite at d551e7a.` */
export function baselineCommit(reviewedAgainst: string): string | undefined {
  return /\bsuite at ([0-9a-f]{7,40})\b/.exec(reviewedAgainst)?.[1];
}

function sha256(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

function compareIds(a: string, b: string): number {
  return a.localeCompare(b, 'en', { numeric: true });
}

export interface WorklistInput {
  readonly release: string;
  readonly baseline: string;
  readonly head: string;
  readonly gaps: CoverageGaps;
  readonly plan: TestPlanLock;
  /** The plan as the baseline commit had it, if it had one. */
  readonly planThen?: TestPlanLock;
  /** Test id → specs, now and at the baseline (see `specsByTestId`). */
  readonly specsNow: ReadonlyMap<string, readonly string[]>;
  readonly specsThen: ReadonlyMap<string, readonly string[]>;
  /** Spec files that differ between the baseline and now. */
  readonly changedSpecs: ReadonlySet<string>;
  /** A hash of a spec file's contents now. */
  readonly specHash: (path: string) => string;
}

/**
 * The cases to read again. A case qualifies when the plan has it and:
 *
 * - a test carries its id now and none did at the baseline (`newly carried`):
 *   the case starts reading `verified`, so it needs a row if the test checks
 *   less than the case asks;
 * - no test carries it any more (`no longer carried`);
 * - it has a row, and a spec that carries it changed (`specs changed`): the
 *   row may no longer apply;
 * - its wording in the plan changed (`reworded`) and it has tests or a row.
 */
export function buildWorklist(input: WorklistInput): Worklist {
  const { gaps, plan, planThen, specsNow, specsThen, changedSpecs } = input;
  const ids = new Set([...specsNow.keys(), ...specsThen.keys(), ...gaps.byTestId.keys()]);
  const cases: ReviewCase[] = [];
  let changedWithoutRow = 0;
  for (const testId of [...ids].sort(compareIds)) {
    const locked = plan.cases[testId];
    if (locked === undefined) continue;
    const specs = specsNow.get(testId) ?? [];
    const before = specsThen.get(testId) ?? [];
    const gap = gaps.byTestId.get(testId);
    const specsChanged =
      specs.some((path) => changedSpecs.has(path)) || specs.join('\n') !== before.join('\n');

    const why: ReviewWhy[] = [];
    if (specs.length > 0 && before.length === 0) why.push('newly carried');
    if (specs.length === 0 && before.length > 0) why.push('no longer carried');
    if (gap !== undefined && specs.length > 0 && before.length > 0 && specsChanged) {
      why.push('specs changed');
    }
    const lockedThen = planThen?.cases[testId];
    if (
      lockedThen !== undefined &&
      lockedThen.hash !== locked.hash &&
      (specs.length > 0 || gap !== undefined)
    ) {
      why.push('reworded');
    }
    if (why.length === 0) {
      if (gap === undefined && before.length > 0 && specsChanged) changedWithoutRow += 1;
      continue;
    }
    const row = gap === undefined ? null : { reason: gap.reason, text: gap.text };
    const evidence = sha256(
      JSON.stringify([testId, locked.hash, specs.map((path) => [path, input.specHash(path)]), row]),
    ).slice(0, 16);
    cases.push({
      testId,
      why,
      evidence,
      title: locked.title,
      setup: locked.setup,
      description: locked.description,
      specs,
      row,
    });
  }
  return {
    schema: 1,
    release: input.release,
    baseline: input.baseline,
    head: input.head,
    cases,
    notInPlan: [...gaps.byTestId.keys()].filter((id) => !(id in plan.cases)).sort(compareIds),
    changedWithoutRow,
  };
}

/** The longest a row's text and a decision's reason may be. */
export const MAX_ROW_TEXT = 600;
export const MAX_WHY = 300;

/**
 * What a reviewer's sentence is reduced to before it can reach the table or an
 * issue: one line, no markup, no address, no mention, a bounded length.
 */
export function cleanSentence(value: string, max: number): string {
  const text = redactEmails(value)
    .replaceAll(REDACTED_EMAIL, '[email]')
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/(^|[^\w`])@(?=\w)/g, '$1')
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

function isReason(value: unknown): value is GapReason {
  return typeof value === 'string' && (GAP_REASONS as readonly string[]).includes(value);
}

/**
 * Keeps the decisions that fit the worklist: about a case on it, made on its
 * current evidence, with a row the table accepts. Never throws; whatever is
 * dropped is named in `problems` and its case stays unreviewed.
 */
export function validateReview(
  raw: unknown,
  worklist: Worklist,
): { decisions: Decision[]; problems: string[] } {
  const problems: string[] = [];
  const decisions = new Map<string, Decision>();
  const list = (raw as { decisions?: unknown } | null)?.decisions;
  if (!Array.isArray(list)) {
    return { decisions: [], problems: ['No `decisions` list.'] };
  }
  const cases = new Map(worklist.cases.map((entry) => [entry.testId, entry]));
  for (const item of list as unknown[]) {
    const entry = (item ?? {}) as Record<string, unknown>;
    const testId = typeof entry.testId === 'string' ? entry.testId : '';
    const target = cases.get(testId);
    if (target === undefined) {
      problems.push(`'${cleanSentence(testId, 20)}' is not on the worklist.`);
      continue;
    }
    if (decisions.has(testId)) {
      problems.push(`${testId}: decided more than once; the first decision stands.`);
      continue;
    }
    if (entry.evidence !== target.evidence) {
      problems.push(`${testId}: decided on other evidence than the worklist has.`);
      continue;
    }
    const why = cleanSentence(typeof entry.why === 'string' ? entry.why : '', MAX_WHY);
    if (entry.row === null) {
      decisions.set(testId, { testId, evidence: target.evidence, row: null, why });
      continue;
    }
    const row = (entry.row ?? {}) as Record<string, unknown>;
    const text = cleanSentence(typeof row.text === 'string' ? row.text : '', MAX_ROW_TEXT);
    if (!isReason(row.reason)) {
      problems.push(`${testId}: reason is not one of ${GAP_REASONS.join(', ')}.`);
      continue;
    }
    if (!text) {
      problems.push(`${testId}: a row with no text saying what is not checked.`);
      continue;
    }
    // `no test` says nothing carries the id; the specs decide that, not the reviewer.
    if ((row.reason === 'no test') !== (target.specs.length === 0)) {
      problems.push(
        target.specs.length === 0
          ? `${testId}: no test carries the case, so its row can only be 'no test'.`
          : `${testId}: 'no test', but ${target.specs.join(', ')} carries the case.`,
      );
      continue;
    }
    decisions.set(testId, {
      testId,
      evidence: target.evidence,
      row: { reason: row.reason, text },
      why,
    });
  }
  return { decisions: [...decisions.values()], problems };
}

function rowLine(testId: string, row: GapRow): string {
  return `| ${testId} | ${row.reason} | ${row.text.replace(/\|/g, '\\|')} |`;
}

function sameRow(a: GapRow | null, b: GapRow | null): boolean {
  return a?.reason === b?.reason && a?.text === b?.text;
}

export interface Proposal {
  /** `docs/coverage_gaps.md` with the changes made. */
  readonly markdown: string;
  readonly changes: readonly Change[];
  /** Worklist cases no decision covers. */
  readonly unreviewed: readonly string[];
}

/**
 * Edits the table: a decision that differs from the case's current row adds,
 * rewrites or removes one line, and rows of cases the plan no longer has go.
 * Every other line of the document is left exactly as it is. When there is
 * something to change and every case was reviewed, the "Reviewed against:"
 * line moves to the worklist's commit.
 *
 * @throws {Error} when the document has no table to edit.
 */
export function applyDecisions(
  markdown: string,
  worklist: Worklist,
  decisions: readonly Decision[],
  gaps: CoverageGaps,
): Proposal {
  const byId = new Map(decisions.map((decision) => [decision.testId, decision]));
  const changes: Change[] = [];
  const unreviewed: string[] = [];
  for (const entry of worklist.cases) {
    const decision = byId.get(entry.testId);
    if (decision === undefined || decision.evidence !== entry.evidence) {
      unreviewed.push(entry.testId);
    } else if (!sameRow(entry.row, decision.row)) {
      changes.push({
        testId: entry.testId,
        kind: entry.row === null ? 'add' : decision.row === null ? 'remove' : 'change',
        before: entry.row,
        after: decision.row,
        why: decision.why,
      });
    }
  }
  for (const testId of worklist.notInPlan) {
    const gap: CoverageGap | undefined = gaps.byTestId.get(testId);
    if (gap === undefined) continue;
    changes.push({
      testId,
      kind: 'remove',
      before: { reason: gap.reason, text: gap.text },
      after: null,
      why: `The ${worklist.release} test plan no longer has this case.`,
    });
  }
  changes.sort((a, b) => compareIds(a.testId, b.testId));
  if (changes.length === 0) return { markdown, changes, unreviewed };

  const lines = markdown.split('\n');
  const start = lines.findIndex((line) => line.includes(TABLE_START));
  const end = lines.findIndex((line) => line.includes(TABLE_END));
  if (start === -1 || end === -1 || end < start) {
    throw new Error(`No table between ${TABLE_START} and ${TABLE_END}.`);
  }
  const idOf = (line: string): string | undefined => /^\|\s*(TC-\d{4,})\s*\|/.exec(line)?.[1];
  const table = lines.slice(start + 1, end);
  for (const change of changes) {
    const at = table.findIndex((line) => idOf(line) === change.testId);
    if (change.after === null) {
      if (at !== -1) table.splice(at, 1);
    } else if (at !== -1) {
      table[at] = rowLine(change.testId, change.after);
    } else {
      const next = table.findIndex((line) => {
        const id = idOf(line);
        return id !== undefined && compareIds(id, change.testId) > 0;
      });
      const last = table.findLastIndex((line) => line.trim().startsWith('|'));
      table.splice(next !== -1 ? next : last + 1, 0, rowLine(change.testId, change.after));
    }
  }
  const edited = [...lines.slice(0, start + 1), ...table, ...lines.slice(end)];
  if (unreviewed.length === 0) {
    const at = edited.findIndex((line) => line.startsWith('Reviewed against:'));
    const line = edited[at];
    if (line !== undefined) {
      edited[at] = line.replace(
        /\bsuite at [0-9a-f]{7,40}\b/,
        `suite at ${worklist.head.slice(0, 7)}`,
      );
    }
  }
  return { markdown: edited.join('\n'), changes, unreviewed };
}

/** One value that changes whenever the proposed rows do, and not with the commit alone. */
export function proposalFingerprint(changes: readonly Change[]): string {
  return sha256(
    JSON.stringify(changes.map((change) => [change.testId, change.kind, change.after])),
  ).slice(0, 16);
}

/** The first line of the issue body: how the workflow finds the release's open issue. */
export function issueMarker(release: string): string {
  return `<!-- coverage-gaps: ${release} -->`;
}

export function fingerprintMarker(fingerprint: string): string {
  return `<!-- coverage-gaps-fingerprint: ${fingerprint} -->`;
}

export const ISSUE_TITLE = 'Coverage gaps: the manual-check table needs an update';

/** The longest issue body GitHub is sent; a longer diff stays in the artifact. */
export const MAX_ISSUE_BODY = 60_000;

function cell(value: string): string {
  return value.replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim();
}

function rowText(row: GapRow | null): string {
  return row === null ? 'no row' : `\`${row.reason}\`: ${cell(row.text)}`;
}

/** A fenced block whose fence is longer than any run of backticks inside it. */
function fenced(text: string, language: string): string[] {
  const longest = Math.max(2, ...[...text.matchAll(/`+/g)].map((match) => match[0].length));
  const fence = '`'.repeat(longest + 1);
  return [`${fence}${language}`, text.trimEnd(), fence];
}

export interface ProposalReport {
  readonly worklist: Worklist;
  readonly proposal: Proposal;
  /** `git diff` of the document, for the issue. */
  readonly diff: string;
  /** Where the proposed file can be downloaded, if the run uploads it. */
  readonly runUrl?: string;
}

/** The issue body (and job summary). */
export function renderProposal(report: ProposalReport, maxLength = MAX_ISSUE_BODY): string {
  const { worklist, proposal } = report;
  const { changes, unreviewed } = proposal;
  const head = [issueMarker(worklist.release), fingerprintMarker(proposalFingerprint(changes)), ''];
  const reviewed = worklist.cases.length - unreviewed.length;
  const scope =
    `${worklist.cases.length} ${worklist.cases.length === 1 ? 'case has' : 'cases have'} ` +
    `tests or wording that changed between \`${worklist.baseline.slice(0, 7)}\` (the table's ` +
    `"Reviewed against:" commit) and \`${worklist.head.slice(0, 7)}\`; ${reviewed} were read again.`;
  const left =
    unreviewed.length === 0
      ? []
      : [
          `Not reviewed in this run (${unreviewed.length}), and tried again in the next: ` +
            `${unreviewed.join(', ')}.`,
          '',
        ];
  if (changes.length === 0) {
    return [
      ...head,
      `The manual-check table of \`docs/coverage_gaps.md\` needs no change. ${scope}`,
      '',
      ...left,
    ].join('\n');
  }

  const body = [
    ...head,
    `The "Cases needing a manual check" table of \`docs/coverage_gaps.md\` decides which ` +
      `${worklist.release} cases the test plan sheet marks \`E2E Manual Check: yes\`. ${scope} ` +
      `${changes.length} ${changes.length === 1 ? 'row' : 'rows'} should change.`,
    '',
    '**The rows below were proposed by Claude Code reading each case against the tests that ' +
      'carry its id. Check each one before accepting it**: removing a row lets the sheet write ' +
      'the case up as `Passed` without a person looking.',
    '',
    '| Case | Change | Now | Proposed | Why |',
    '| --- | --- | --- | --- | --- |',
    ...changes.map(
      (change) =>
        `| ${change.testId} | ${change.kind} | ${rowText(change.before)} ` +
        `| ${rowText(change.after)} | ${cell(change.why)} |`,
    ),
    '',
    ...left,
    ...(worklist.changedWithoutRow > 0
      ? [
          `Not looked at: ${worklist.changedWithoutRow} cases that had tests and no row at the ` +
            'last review, in spec files that changed since.',
          '',
        ]
      : []),
    '## Applying it',
    '',
    report.runUrl === undefined
      ? 'Apply the diff below to `docs/coverage_gaps.md`.'
      : `The \`coverage-gaps\` artifact of [the run](${report.runUrl}) has the edited ` +
        '`coverage_gaps.md` and this diff as `coverage_gaps.patch` (`git apply`).',
    unreviewed.length === 0
      ? 'It also moves the "Reviewed against:" line to the commit reviewed.'
      : 'The "Reviewed against:" line stays where it is until every case has been read.',
    '',
    'This issue is rewritten when the proposal changes and closed once the table needs no change.',
    '',
  ];
  const diff = ['## Diff', '', ...fenced(report.diff, 'diff'), ''];
  const text = [...body, ...diff].join('\n');
  if (text.length <= maxLength) return text;
  return [...body, '_The diff is too long for an issue; it is in the artifact._', ''].join('\n');
}
