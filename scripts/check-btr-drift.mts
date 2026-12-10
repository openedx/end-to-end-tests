#!/usr/bin/env node
/**
 * Compares a BTR Release Test Plan sheet with the version the suite was written
 * against, `.ci/btr-test-plan/<release>.json`, and reports reworded, added,
 * removed and renumbered cases next to the specs that carry their ids. Runs
 * natively on Node 24 (type stripping); no build step and no dependencies.
 *
 *   node scripts/check-btr-drift.mts --release willow            # check
 *   node scripts/check-btr-drift.mts --release willow --update   # accept the sheet
 *   node scripts/check-btr-drift.mts --release willow --update --only TC-00012,TC-00340
 *   node scripts/check-btr-drift.mts --release willow --update --only without-id
 *   node scripts/check-btr-drift.mts --release xylo --update --sheet <url with gid=>
 *
 * Options: `--out <dir>` (default `test-results/btr-drift`) for `btr-drift.md`
 * and `btr-drift.json`; `--from <file.csv>` to read a saved export instead of
 * the network; `--sheet <url>` to lock a release for the first time or to move
 * a lock to another sheet.
 *
 * The sheet is only ever read: one unauthenticated GET of the tab's CSV
 * export. This script holds no Google credentials and has no code path that
 * writes to a spreadsheet. The sheet must be readable by anyone with the link.
 *
 * Exit status: 0 for "matches" and for "drifted" alike (`btr-drift.json` and
 * the `drifted` step output say which, and the workflow turns a drift into an
 * issue); 1 when the sheet could not be read as a test plan, so that an outage
 * or a restructured tab is never reported as every case having been removed.
 */

import { appendFileSync, globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';

import {
  SheetReadError,
  acceptCases,
  buildLock,
  diffLocks,
  driftFingerprint,
  exportUrl,
  issueTitle,
  parseCsv,
  parseSheetUrl,
  readCases,
  renderDrift,
  specsByTestId,
  type SheetSource,
  type TestPlanLock,
} from './btr-sheet/drift.mts';

const LOCK_DIR = '.ci/btr-test-plan';

/** Specs whose `testId(...)` calls are fixtures of the reporting code, not BTR coverage. */
const FIXTURE_SPECS = /^tests\/(reporting|conventions)\//;

function fail(message: string): never {
  console.error(`::error::${message}`);
  process.exit(1);
}

function readLock(path: string): TestPlanLock | undefined {
  let text: string;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    return undefined;
  }
  const lock = JSON.parse(text) as TestPlanLock;
  if (lock.schemaVersion !== 1) {
    return fail(`${path}: schema ${String(lock.schemaVersion)} is not supported.`);
  }
  return lock;
}

function writeLock(path: string, lock: TestPlanLock): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(lock, null, 2)}\n`);
}

async function fetchCsv(source: SheetSource): Promise<string> {
  const response = await fetch(exportUrl(source), {
    redirect: 'follow',
    signal: AbortSignal.timeout(60_000),
  });
  const type = response.headers.get('content-type') ?? '';
  if (!response.ok || !type.startsWith('text/csv')) {
    throw new SheetReadError(
      `The sheet's CSV export answered ${response.status} (${type || 'no content type'}). ` +
        'Is the sheet still readable by anyone with the link?',
    );
  }
  return response.text();
}

function loadSpecs(): Map<string, string[]> {
  const files = globSync('tests/**/*.spec.ts')
    .map((path) => path.replaceAll('\\', '/'))
    .filter((path) => !FIXTURE_SPECS.test(path))
    .map((path) => ({ path, text: readFileSync(path, 'utf8') }));
  return specsByTestId(files);
}

async function main(): Promise<void> {
  const { values: args } = parseArgs({
    options: {
      release: { type: 'string' },
      sheet: { type: 'string' },
      from: { type: 'string' },
      out: { type: 'string', default: 'test-results/btr-drift' },
      update: { type: 'boolean', default: false },
      only: { type: 'string' },
    },
  });
  if (!args.release) fail('--release is required (e.g. --release willow).');
  if (!/^[a-z][a-z0-9-]*$/.test(args.release)) fail(`'${args.release}' is not a release name.`);
  if (args.only !== undefined && !args.update) fail('--only goes with --update.');
  // A new sheet replaces the lock's source and every case with it; `--only` keeps both.
  if (args.only !== undefined && args.sheet !== undefined) {
    fail('--only and --sheet do not go together: moving a lock to another sheet locks all of it.');
  }
  const lockPath = join(LOCK_DIR, `${args.release}.json`);
  const lock = readLock(lockPath);
  if (lock === undefined && !(args.update && args.sheet)) {
    fail(`${lockPath} not found. Lock the release first: --update --sheet <url with gid=>.`);
  }
  if (args.sheet !== undefined && !args.update) fail('--sheet goes with --update.');
  const source = args.sheet !== undefined ? parseSheetUrl(args.sheet) : lock!.source;

  const csv = args.from !== undefined ? readFileSync(args.from, 'utf8') : await fetchCsv(source);
  const sheet = readCases(parseCsv(csv));
  if (sheet.cases.size === 0) {
    throw new SheetReadError('The sheet has a header row but no case with a test id.');
  }
  const live = buildLock(args.release, source, sheet);
  for (const problem of sheet.problems) {
    console.warn(`::warning::${problem}`);
  }

  if (args.update) {
    let next = live;
    if (args.only !== undefined) {
      if (lock === undefined) fail('--only needs an existing lock file.');
      const ids = args.only.split(',').map((id) => id.trim());
      next = acceptCases(lock, live, ids.filter(Boolean));
    } else if (lock !== undefined && args.sheet === undefined) {
      // The same floor a check applies, so a broken export cannot be locked in.
      diffLocks(lock, live, new Map());
    }
    writeLock(lockPath, next);
    const settled =
      next.sheetHash === live.sheetHash &&
      Object.keys(next.withoutId).join() === Object.keys(live.withoutId).join();
    const rest = settled ? '' : ' Other rows still differ.';
    console.log(`${lockPath}: ${next.caseCount} cases locked.${rest}`);
    return;
  }

  const drift = diffLocks(lock!, live, loadSpecs(), sheet.problems);
  const fingerprint = driftFingerprint(drift);
  mkdirSync(args.out, { recursive: true });
  writeFileSync(join(args.out, 'btr-drift.md'), renderDrift(drift, source));
  // The whole report, for the job summary and the artifact; an issue gets the capped one.
  const full = renderDrift(drift, source, Number.MAX_SAFE_INTEGER);
  writeFileSync(join(args.out, 'btr-drift-full.md'), full);
  writeFileSync(
    join(args.out, 'btr-drift.json'),
    `${JSON.stringify({ ...drift, fingerprint, title: issueTitle(drift.release) }, null, 2)}\n`,
  );
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `drifted=${String(drift.drifted)}\n`);
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    // A step summary is capped at 1 MiB.
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      full.length < 900_000 ? full : full.slice(0, 900_000),
    );
  }
  if (!drift.drifted) {
    console.log(`${args.release}: the sheet matches ${lockPath} (${drift.liveCount} cases).`);
    return;
  }
  const withSpecs = drift.changed.filter((entry) => entry.specs.length > 0).length;
  console.log(
    `${args.release}: drifted. ${drift.changed.length} reworded (${withSpecs} with specs), ` +
      `${drift.added.length} added, ${drift.removed.length} removed, ` +
      `${drift.renumbered.length} renumbered. Report: ${join(args.out, 'btr-drift-full.md')}`,
  );
}

main().catch((error: unknown) => {
  if (error instanceof SheetReadError) fail(error.message);
  fail(error instanceof Error ? (error.stack ?? error.message) : String(error));
});
