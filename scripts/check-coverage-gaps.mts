#!/usr/bin/env node
/**
 * Finds the BTR cases whose row in the "Cases needing a manual check" table of
 * `docs/coverage_gaps.md` may be out of date, and turns a review of them into a
 * proposed edit of the table. Runs natively on Node 24 (type stripping); no
 * build step and no dependencies. Needs the repository's history back to the
 * commit the table's "Reviewed against:" line names.
 *
 *   node scripts/check-coverage-gaps.mts plan --release willow
 *   node scripts/check-coverage-gaps.mts propose --release willow --review review.json
 *
 * `plan` writes `worklist.json` (every case to read again, with its wording,
 * its specs and its current row) and `pending.json` (the ones no earlier
 * decision covers) to `--out` (default `test-results/coverage-gaps`).
 *
 * `propose` takes the decisions of a review (`--review`) and of earlier runs
 * (`--memo`), keeps those that fit the worklist, and writes `coverage-gaps.md`
 * (the issue body), `coverage-gaps.json`, the edited `coverage_gaps.md`,
 * `coverage_gaps.patch` and `memo.json` (the decisions to reuse next time).
 * It never edits `docs/coverage_gaps.md` itself.
 *
 * Exit status: 0 whatever the review said (`coverage-gaps.json` carries
 * `drifted`, and `inconclusive` when cases were left unread and nothing can be
 * said yet); 1 when the worklist cannot be built or the edited table would not
 * parse.
 */

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  appendFileSync,
  existsSync,
  globSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

import { parseCoverageGaps, type CoverageGaps } from './btr-sheet/coverage-gaps.mts';
import { specsByTestId, type TestPlanLock } from './btr-sheet/drift.mts';
import {
  ISSUE_TITLE,
  applyDecisions,
  baselineCommit,
  buildWorklist,
  proposalFingerprint,
  renderProposal,
  validateReview,
  type Decision,
  type Worklist,
} from './btr-sheet/gaps-review.mts';

const GAPS = 'docs/coverage_gaps.md';
const LOCK_DIR = '.ci/btr-test-plan';

/** Specs whose `testId(...)` calls are fixtures of the reporting code, not BTR coverage. */
const FIXTURE_SPECS = /^tests\/(reporting|conventions)\//;

function fail(message: string): never {
  console.error(`::error::${message}`);
  process.exit(1);
}

function git(...args: string[]): string {
  return execFileSync('git', args, {
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    // A failure is the caller's to report; git's own message would only confuse the log.
    stdio: ['ignore', 'pipe', 'ignore'],
  });
}

function isSpec(path: string): boolean {
  return path.endsWith('.spec.ts') && !FIXTURE_SPECS.test(path);
}

function readJson(path: string | undefined): unknown {
  if (path === undefined) return undefined;
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return undefined;
  }
}

function loadWorklist(release: string): { worklist: Worklist; gaps: CoverageGaps; text: string } {
  const text = readFileSync(GAPS, 'utf8');
  const gaps = parseCoverageGaps(text);
  if (gaps.problems.length > 0) fail(`${GAPS}: ${gaps.problems.join(' ')}`);
  const baseline = baselineCommit(gaps.reviewedAgainst);
  if (baseline === undefined) {
    fail(`${GAPS}: the "Reviewed against:" line names no commit ("suite at <sha>").`);
  }
  try {
    git('cat-file', '-e', `${baseline}^{commit}`);
  } catch {
    fail(`Commit ${baseline} of the "Reviewed against:" line is not in this checkout's history.`);
  }
  const lockPath = join(LOCK_DIR, `${release}.json`);
  let plan: TestPlanLock;
  try {
    plan = JSON.parse(readFileSync(lockPath, 'utf8')) as TestPlanLock;
  } catch {
    return fail(`${lockPath} not found: the release has no locked test plan.`);
  }
  let planThen: TestPlanLock | undefined;
  try {
    planThen = JSON.parse(git('show', `${baseline}:${lockPath}`)) as TestPlanLock;
  } catch {
    planThen = undefined; // the lock is newer than the last review
  }

  const now = globSync('tests/**/*.spec.ts')
    .map((path) => path.replaceAll('\\', '/'))
    .filter(isSpec)
    .map((path) => ({ path, text: readFileSync(path, 'utf8') }));
  const then = git('ls-tree', '-r', '--name-only', baseline, '--', 'tests')
    .split('\n')
    .filter(isSpec)
    .map((path) => ({ path, text: git('show', `${baseline}:${path}`) }));
  const contents = new Map(now.map((file) => [file.path, file.text]));
  const worklist = buildWorklist({
    release,
    baseline,
    head: git('rev-parse', 'HEAD').trim(),
    gaps,
    plan,
    planThen,
    specsNow: specsByTestId(now),
    specsThen: specsByTestId(then),
    // Against the working tree, so a local run sees uncommitted edits too.
    changedSpecs: new Set(git('diff', '--name-only', baseline, '--', 'tests').split('\n')),
    specHash: (path) =>
      createHash('sha256')
        .update(contents.get(path) ?? '', 'utf8')
        .digest('hex')
        .slice(0, 16),
  });
  return { worklist, gaps, text };
}

function output(name: string, value: string): void {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
}

function main(): void {
  const { values: args, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      release: { type: 'string' },
      out: { type: 'string', default: 'test-results/coverage-gaps' },
      memo: { type: 'string' },
      review: { type: 'string' },
    },
  });
  const [command] = positionals;
  if (command !== 'plan' && command !== 'propose') fail('Say `plan` or `propose`.');
  if (!args.release) fail('--release is required (e.g. --release willow).');
  if (!/^[a-z][a-z0-9-]*$/.test(args.release)) fail(`'${args.release}' is not a release name.`);

  const { worklist, gaps, text } = loadWorklist(args.release);
  mkdirSync(args.out, { recursive: true });
  const remembered = validateReview(readJson(args.memo), worklist).decisions;

  if (command === 'plan') {
    const decided = new Set(remembered.map((decision) => decision.testId));
    const pending = worklist.cases.filter((entry) => !decided.has(entry.testId));
    writeFileSync(join(args.out, 'worklist.json'), `${JSON.stringify(worklist, null, 2)}\n`);
    writeFileSync(
      join(args.out, 'pending.json'),
      `${JSON.stringify({ schema: 1, release: worklist.release, cases: pending }, null, 2)}\n`,
    );
    output('pending', String(pending.length));
    console.log(
      `${worklist.cases.length} cases to read again since ${worklist.baseline.slice(0, 7)} ` +
        `(${pending.length} without a decision yet), ${worklist.notInPlan.length} rows for cases ` +
        `the plan no longer has. Worklist: ${join(args.out, 'pending.json')}`,
    );
    return;
  }

  const review = validateReview(readJson(args.review), worklist);
  // No file at all is a review that did not run, not one with something wrong in it.
  const problems = args.review !== undefined && existsSync(args.review) ? review.problems : [];
  // A fresh decision outranks a remembered one for the same case.
  const decisions = new Map<string, Decision>();
  for (const decision of [...remembered, ...review.decisions]) {
    decisions.set(decision.testId, decision);
  }
  const proposal = applyDecisions(text, worklist, [...decisions.values()], gaps);
  const proposed = parseCoverageGaps(proposal.markdown);
  if (proposed.problems.length > 0) {
    fail(`The edited table would not parse: ${proposed.problems.join(' ')}`);
  }

  const edited = join(args.out, 'coverage_gaps.md');
  writeFileSync(edited, proposal.markdown);
  let diff = '';
  try {
    git('diff', '--no-index', '--no-color', '--', GAPS, edited);
  } catch (error) {
    // `git diff --no-index` exits 1 when the files differ.
    // The header names the edited copy; a patch has to name the document.
    const { stdout } = error as { stdout?: unknown };
    diff = (typeof stdout === 'string' ? stdout : '')
      .replaceAll(`b/${edited}`, `b/${GAPS}`)
      .replaceAll(`b${edited}`, `b/${GAPS}`);
  }
  writeFileSync(join(args.out, 'coverage_gaps.patch'), diff);

  const drifted = proposal.changes.length > 0;
  const inconclusive = !drifted && proposal.unreviewed.length > 0;
  const report = renderProposal({ worklist, proposal, diff, runUrl: process.env.RUN_URL });
  writeFileSync(join(args.out, 'coverage-gaps.md'), report);
  writeFileSync(
    join(args.out, 'coverage-gaps.json'),
    `${JSON.stringify(
      {
        release: worklist.release,
        baseline: worklist.baseline,
        head: worklist.head,
        drifted,
        inconclusive,
        fingerprint: proposalFingerprint(proposal.changes),
        title: ISSUE_TITLE,
        cases: worklist.cases.length,
        changes: proposal.changes,
        unreviewed: proposal.unreviewed,
        problems,
      },
      null,
      2,
    )}\n`,
  );
  writeFileSync(
    join(args.out, 'memo.json'),
    `${JSON.stringify({ schema: 1, decisions: [...decisions.values()] }, null, 2)}\n`,
  );
  for (const problem of problems) console.warn(`::warning::${problem}`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
  output('drifted', String(drifted));
  output('inconclusive', String(inconclusive));
  console.log(
    `${proposal.changes.length} rows to change, ${proposal.unreviewed.length} of ` +
      `${worklist.cases.length} cases not reviewed. Report: ${join(args.out, 'coverage-gaps.md')}`,
  );
}

try {
  main();
} catch (error) {
  fail(error instanceof Error ? (error.stack ?? error.message) : String(error));
}
