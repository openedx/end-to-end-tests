#!/usr/bin/env node
/**
 * Publishes one run's `test-results/btr-run.json` to a per-release BTR results
 * spreadsheet: bootstraps an empty sheet, overwrites `Latest` and `Export` (when
 * allowed), adds a timestamped run tab and appends a `Runs` row. `Export` is the
 * flat per-case view a BTR test-plan sheet imports; its manual-check column also
 * draws on the table in `docs/coverage_gaps.md`. Runs natively on Node 24
 * (type stripping); no build step.
 *
 *   node scripts/publish-btr-sheet.mts --release verawood --sheet <url> \
 *     [--from test-results/btr-run.json] [--update-latest true|false] \
 *     [--environment <github-environment>] [--coverage-gaps docs/coverage_gaps.md] \
 *     [--test-plan .ci/btr-test-plan/<plan>.json]
 *
 * `Export`'s plan-hash column comes from the release's locked test plan: the
 * file `--test-plan` names, or else `.ci/btr-test-plan/<plan>.json`, where
 * `<plan>` is the release's `testPlan` in `.ci/openedx-releases.json` or the
 * release's own name.
 *
 * Credentials come from the environment only, never from an argument: a
 * service-account JSON key in `BTR_SHEET_CREDENTIALS` (in CI, the secret of that
 * name) or a path to one in `BTR_SHEET_CREDENTIALS_FILE`. With neither set this
 * warns and exits 0 without touching the spreadsheet, so a repository without the
 * secret still runs the suite. The spreadsheet must be shared with the key's
 * `client_email` as an Editor.
 *
 * Policy: run from CI on `schedule` / `workflow_dispatch` only, never on PR/push;
 * locally only against a throwaway sheet (see `src/reporting/README.md`).
 */

import { appendFileSync, readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

import type { BtrRun } from '../src/reporting/btr-run.ts';

import { parseCoverageGaps, type CoverageGaps } from './btr-sheet/coverage-gaps.mts';
import type { TestPlanLock } from './btr-sheet/drift.mts';
import {
  SheetsClient,
  mintAccessToken,
  parseServiceAccountKey,
  parseSpreadsheetId,
} from './btr-sheet/google.mts';
import {
  EXPORT_TAB,
  LATEST_TAB,
  META_TAB,
  PlanRefusal,
  planPublish,
  type SpreadsheetState,
} from './btr-sheet/plan.mts';
import { staleGapRows } from './btr-sheet/render.mts';

const PUBLISHER = 'openedx/end-to-end-tests publish-btr-sheet v1';

function fail(message: string): never {
  console.error(`::error::${message}`);
  process.exit(1);
}

function parseBool(value: string, flag: string): boolean {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return fail(`${flag} must be 'true' or 'false', got '${value}'.`);
}

/** The key's text, or `undefined` when the environment carries no credentials. */
function loadCredentials(env: NodeJS.ProcessEnv): string | undefined {
  if (env.BTR_SHEET_CREDENTIALS) {
    return env.BTR_SHEET_CREDENTIALS;
  }
  if (env.BTR_SHEET_CREDENTIALS_FILE) {
    return readFileSync(env.BTR_SHEET_CREDENTIALS_FILE, 'utf8');
  }
  return undefined;
}

function loadRun(path: string): BtrRun {
  let text: string;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    return fail(`Run report '${path}' not found; did the suite run with the btr-run reporter?`);
  }
  const run = JSON.parse(text) as BtrRun;
  if (run.schemaVersion !== 1) {
    return fail(
      `Run report schema ${String(run.schemaVersion)} is not supported by this publisher.`,
    );
  }
  return run;
}

/**
 * The manual-check table, or `undefined` when the file is missing. Never fatal:
 * `Export` is still worth publishing by the run alone, and the `@unit` spec is
 * what keeps the committed table well-formed.
 */
function loadCoverageGaps(path: string, run: BtrRun): CoverageGaps | undefined {
  let text: string;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    console.warn(
      `::warning::Coverage gaps file '${path}' not found; Export's manual-check column goes by the run alone.`,
    );
    return undefined;
  }
  const gaps = parseCoverageGaps(text);
  for (const problem of gaps.problems) {
    console.warn(`::warning::${path}: ${problem}`);
  }
  const stale = staleGapRows(run, gaps);
  if (stale.length > 0) {
    console.log(
      `::notice::${path} lists ${stale.join(', ')} as 'no test', but this run has tests for ${stale.length === 1 ? 'it' : 'them'}; the ${stale.length === 1 ? 'row was' : 'rows were'} ignored. Refresh the table.`,
    );
  }
  return gaps;
}

/** Where the release's locked test plan would be, going by `.ci/openedx-releases.json`. */
function defaultTestPlanPath(release: string): string {
  let plan = release;
  try {
    const releases = JSON.parse(readFileSync('.ci/openedx-releases.json', 'utf8')) as Record<
      string,
      { testPlan?: string } | undefined
    >;
    plan = releases[release]?.testPlan ?? release;
  } catch {
    // No release table (an external checkout layout): go by the release's name.
  }
  return `.ci/btr-test-plan/${plan}.json`;
}

/**
 * Each case's hash in the locked test plan, or `undefined` when the release
 * has none. Never fatal: results are worth publishing without the column.
 */
function loadPlanHashes(path: string): ReadonlyMap<string, string> | undefined {
  let text: string;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    console.log(
      `::notice::No locked test plan at '${path}'; Export's plan-hash column is left empty.`,
    );
    return undefined;
  }
  const lock = JSON.parse(text) as TestPlanLock;
  return new Map(Object.entries(lock.cases).map(([testId, locked]) => [testId, locked.hash]));
}

async function main(): Promise<void> {
  const { values: args } = parseArgs({
    options: {
      release: { type: 'string' },
      sheet: { type: 'string' },
      from: { type: 'string', default: 'test-results/btr-run.json' },
      'update-latest': { type: 'string', default: 'true' },
      environment: { type: 'string', default: '' },
      'coverage-gaps': { type: 'string', default: 'docs/coverage_gaps.md' },
      'test-plan': { type: 'string' },
    },
  });
  if (!args.release) fail('--release is required (e.g. --release verawood).');
  if (!args.sheet) fail('--sheet is required (the spreadsheet URL).');

  // Missing credentials are a configuration gap, not a run failure: warn and
  // leave the spreadsheet alone. btr-run.json is still uploaded, so the publish
  // can be redone once the BTR_SHEET_CREDENTIALS secret exists.
  const credentials = loadCredentials(process.env);
  if (!credentials) {
    const message =
      'No BTR sheet credentials: set the BTR_SHEET_CREDENTIALS secret ' +
      '(a service-account JSON key) on the repository or Environment.';
    console.warn(`::warning::${message} Skipping the publish.`);
    if (process.env.GITHUB_STEP_SUMMARY) {
      appendFileSync(
        process.env.GITHUB_STEP_SUMMARY,
        `### BTR results sheet\n\n- Not published. ${message}\n\n`,
      );
    }
    return;
  }

  const release = args.release;
  const spreadsheetId = parseSpreadsheetId(args.sheet);
  const updateLatest = parseBool(args['update-latest'], '--update-latest');
  const run = loadRun(args.from);
  const ctx = { release, environment: args.environment || undefined };
  // Only a run that replaces `Latest` rewrites `Export`, so only it needs the table.
  const gaps = updateLatest ? loadCoverageGaps(args['coverage-gaps'], run) : undefined;
  const planHashes = updateLatest
    ? loadPlanHashes(args['test-plan'] ?? defaultTestPlanPath(release))
    : undefined;

  const key = parseServiceAccountKey(credentials);
  const token = await mintAccessToken(key);
  const sheets = new SheetsClient(token, spreadsheetId, { clientEmail: key.client_email });

  // Observe before planning: tabs, `_meta`, and whether the default tab is empty.
  const resource = await sheets.get();
  const tabs = (resource.sheets ?? []).map((s) => ({
    sheetId: s.properties?.sheetId ?? 0,
    title: s.properties?.title ?? '',
    index: s.properties?.index ?? 0,
  }));
  const hasLatest = tabs.some((t) => t.title === LATEST_TAB);
  const hasMeta = tabs.some((t) => t.title === META_TAB);
  const state: SpreadsheetState = {
    title: resource.properties?.title ?? '',
    sheets: tabs,
    meta: hasMeta ? await sheets.valuesGet(`'${META_TAB}'!A1:B20`) : undefined,
    defaultSheetHasValues:
      !hasLatest && tabs.length === 1 && tabs[0]
        ? ((await sheets.valuesGet(`'${tabs[0].title}'!A1:Z50`)) ?? []).length > 0
        : undefined,
  };

  let plan;
  try {
    plan = planPublish({
      state,
      run,
      ctx,
      updateLatest,
      gaps,
      planHashes,
      now: new Date().toISOString(),
      publisher: PUBLISHER,
    });
  } catch (error) {
    if (error instanceof PlanRefusal) {
      return fail(error.message);
    }
    throw error;
  }

  await sheets.batchUpdate(plan.structure);
  for (const range of plan.clear) {
    await sheets.valuesClear(range);
  }
  await sheets.valuesBatchUpdate(plan.writes);
  await sheets.valuesAppend(plan.append.range, plan.append.values);
  await sheets.batchUpdate(plan.finish);

  const tabUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit#gid=${plan.runTab.sheetId}`;
  const what = [
    plan.bootstrapping ? 'bootstrapped the spreadsheet' : '',
    `added tab '${plan.runTab.title}'`,
    plan.updateLatest
      ? `updated '${LATEST_TAB}' and '${EXPORT_TAB}'`
      : `left '${LATEST_TAB}' and '${EXPORT_TAB}' unchanged (filtered, off-branch or incomplete run)`,
  ]
    .filter(Boolean)
    .join(', ');
  console.log(`::notice::BTR results for ${release}: ${what}. ${tabUrl}`);

  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `### BTR results sheet\n\n- Release **${release}**: ${what}.\n- [Open the run tab](${tabUrl})\n\n`,
    );
  }
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `tab_url=${tabUrl}\n`);
  }
}

main().catch((error: unknown) => {
  fail(error instanceof Error ? error.message : String(error));
});
