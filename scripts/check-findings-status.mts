#!/usr/bin/env node
/**
 * Asks GitHub for the state of every issue and pull request `docs/findings.md`
 * links to, and reports the ones that are no longer in the state the log
 * accounts for (`.ci/findings-upstream.json`; a link it does not name is
 * expected to be open). Runs natively on Node 24 (type stripping); no build
 * step and no dependencies.
 *
 *   node scripts/check-findings-status.mts                          # check
 *   node scripts/check-findings-status.mts --update                 # accept every link as it is
 *   node scripts/check-findings-status.mts --update --only PLAT-006,LIB-001
 *
 * Options: `--out <dir>` (default `test-results/findings-status`) for
 * `findings-status.md` and `findings-status.json`; `--from <file.json>` to read
 * saved states (`{"owner/repo#1": "merged"}`) instead of the network.
 *
 * Only reads: one GET of the public REST API per link. `GH_TOKEN` (or
 * `GITHUB_TOKEN`) is sent if set and needs no permission at all; without one
 * GitHub allows 60 requests an hour, fewer than the log has links.
 *
 * Exit status: 0 for "nothing moved" and for "moved" alike
 * (`findings-status.json` says which, and the workflow turns movement into an
 * issue); 1 when GitHub could not be read, so that an outage or a rate limit is
 * never reported as every finding having moved.
 */

import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

import {
  ISSUE_TITLE,
  StatusReadError,
  acceptStatus,
  diffStatus,
  lockProblems,
  parseFindings,
  renderStatus,
  stateOf,
  statusFingerprint,
  type FindingLink,
  type FindingsLock,
  type LinkState,
} from './findings/status.mts';

const FINDINGS = 'docs/findings.md';
const LOCK = '.ci/findings-upstream.json';
const CONCURRENCY = 6;

function fail(message: string): never {
  console.error(`::error::${message}`);
  process.exit(1);
}

function readLock(): FindingsLock {
  let text: string;
  try {
    text = readFileSync(LOCK, 'utf8');
  } catch {
    return { schemaVersion: 1, acknowledged: {} };
  }
  const lock = JSON.parse(text) as FindingsLock;
  const problems = lockProblems(lock);
  if (problems.length > 0) fail(`${LOCK}: ${problems.join(' ')}`);
  return lock;
}

async function fetchState(link: FindingLink, token: string | undefined): Promise<LinkState> {
  const url = `https://api.github.com/repos/${link.owner}/${link.repo}/issues/${link.number}`;
  const response = await fetch(url, {
    headers: {
      accept: 'application/vnd.github+json',
      'user-agent': 'findings-status-check',
      'x-github-api-version': '2022-11-28',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(30_000),
  });
  if (response.status === 404 || response.status === 410) return 'missing';
  if (!response.ok) {
    const hint =
      response.status === 403 || response.status === 429
        ? ' A rate limit, most likely: set GH_TOKEN (`GH_TOKEN=$(gh auth token)`).'
        : '';
    throw new StatusReadError(`${link.key}: GitHub answered ${response.status}.${hint}`);
  }
  return stateOf(await response.json());
}

async function fetchStates(links: readonly FindingLink[]): Promise<Map<string, LinkState>> {
  const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || undefined;
  const states = new Map<string, LinkState>();
  const queue = [...links];
  const worker = async (): Promise<void> => {
    for (let link = queue.shift(); link !== undefined; link = queue.shift()) {
      states.set(link.key, await fetchState(link, token));
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  return states;
}

async function main(): Promise<void> {
  const { values: args } = parseArgs({
    options: {
      from: { type: 'string' },
      out: { type: 'string', default: 'test-results/findings-status' },
      update: { type: 'boolean', default: false },
      only: { type: 'string' },
    },
  });
  if (args.only !== undefined && !args.update) fail('--only goes with --update.');

  const document = parseFindings(readFileSync(FINDINGS, 'utf8'));
  if (document.links.length === 0) {
    fail(`${FINDINGS} links to no GitHub issue or pull request: has its layout changed?`);
  }
  const lock = readLock();
  const live =
    args.from !== undefined
      ? new Map(
          Object.entries(JSON.parse(readFileSync(args.from, 'utf8')) as Record<string, LinkState>),
        )
      : await fetchStates(document.links);

  if (args.update) {
    const only = args.only
      ?.split(',')
      .map((id) => id.trim())
      .filter(Boolean);
    const next = acceptStatus(document, lock, live, only);
    writeFileSync(LOCK, `${JSON.stringify(next, null, 2)}\n`);
    const left = diffStatus(document, next, live).moved.length;
    console.log(
      `${LOCK}: ${Object.keys(next.acknowledged).length} of ${document.links.length} links ` +
        `acknowledged as not open.${left > 0 ? ` ${left} still differ.` : ''}`,
    );
    return;
  }

  const status = diffStatus(document, lock, live);
  const report = renderStatus(status, document);
  mkdirSync(args.out, { recursive: true });
  writeFileSync(join(args.out, 'findings-status.md'), report);
  writeFileSync(
    join(args.out, 'findings-status.json'),
    `${JSON.stringify({ ...status, fingerprint: statusFingerprint(status), title: ISSUE_TITLE }, null, 2)}\n`,
  );
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
  }
  if (!status.drifted) {
    console.log(`${FINDINGS}: all ${status.linkCount} upstream links are as the log expects.`);
    return;
  }
  for (const link of status.moved) {
    console.log(`${link.findings.join(', ')}: ${link.key} ${link.from} -> ${link.to}`);
  }
  console.log(`Report: ${join(args.out, 'findings-status.md')}`);
}

main().catch((error: unknown) => {
  if (error instanceof StatusReadError) fail(error.message);
  fail(error instanceof Error ? (error.stack ?? error.message) : String(error));
});
