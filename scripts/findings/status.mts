/**
 * Compares the upstream issues and pull requests that `docs/findings.md` links
 * to with the state the log last accounted for. A finding's index row says
 * "filed", "fix PR open" or "closed by" in prose; upstream moves without this
 * repository hearing of it, and a fixed defect then keeps its `test.fail()` or
 * its workaround until somebody happens to look.
 *
 * A link the lock file (`.ci/findings-upstream.json`) does not name is expected
 * to be open. The lock holds only the other states the log already describes
 * (an issue closed as a duplicate, a merged fix that has not reached a release
 * yet), so adding a finding with an open issue needs no lock change.
 *
 * Pure: reading the document, the lock and GitHub is the caller's job.
 */

import { createHash } from 'node:crypto';

/**
 * What an issue or pull request is now. `missing` is a 404 or 410: deleted, or
 * moved somewhere this check cannot follow.
 */
export const LINK_STATES = [
  'open',
  'closed',
  'not-planned',
  'duplicate',
  'merged',
  'missing',
] as const;

export type LinkState = (typeof LINK_STATES)[number];

export interface FindingsLock {
  readonly schemaVersion: 1;
  /** `owner/repo#number` → the state other than `open` that the log accounts for. */
  readonly acknowledged: Readonly<Record<string, LinkState>>;
}

export interface FindingLink {
  /** `owner/repo#number`. */
  readonly key: string;
  readonly owner: string;
  readonly repo: string;
  readonly number: number;
  readonly url: string;
  /** The findings whose index row or write-up carries the link, in document order. */
  readonly findings: readonly string[];
}

export interface FindingsDocument {
  readonly links: readonly FindingLink[];
  /** Finding id → the Status cell of its index row, as written. */
  readonly statusById: ReadonlyMap<string, string>;
}

export interface MovedLink extends FindingLink {
  readonly from: LinkState;
  readonly to: LinkState;
}

export interface FindingsStatus {
  readonly linkCount: number;
  readonly moved: readonly MovedLink[];
  /** True when at least one link moved. */
  readonly drifted: boolean;
}

/** Thrown when GitHub could not be read, so an outage is never reported as movement. */
export class StatusReadError extends Error {}

const LINK = /https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/(?:issues|pull)\/(\d+)/g;
const INDEX_ROW = /^\|\s*`([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*-\d+)`\s*\|/;
const WRITE_UP = /^#{2,4}\s+`([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*-\d+)`/;
const HEADING = /^#{1,4}\s/;

/** Where a link outside every finding (the introduction) is filed. */
export const NO_FINDING = '(introduction)';

export function linkKey(owner: string, repo: string, number: number): string {
  return `${owner}/${repo}#${number}`;
}

/** Splits a Markdown table row into trimmed cells, honouring `\|` inside a cell. */
function cellsOf(line: string): string[] {
  return line
    .replace(/^\s*\|/, '')
    .replace(/\|\s*$/, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.replace(/\\\|/g, '|').trim());
}

/**
 * Reads every GitHub issue and pull-request link out of the findings log, with
 * the finding each belongs to: the index row it is in, or the write-up (the
 * section under a heading that starts with the finding's id).
 */
export function parseFindings(markdown: string): FindingsDocument {
  const byKey = new Map<string, { link: Omit<FindingLink, 'findings'>; findings: string[] }>();
  const statusById = new Map<string, string>();
  let section = NO_FINDING;
  for (const line of markdown.split('\n')) {
    let finding = section;
    const row = INDEX_ROW.exec(line);
    if (row?.[1] !== undefined) {
      finding = row[1];
      statusById.set(finding, cellsOf(line)[2] ?? '');
    } else if (HEADING.test(line)) {
      section = WRITE_UP.exec(line)?.[1] ?? NO_FINDING;
      finding = section;
    }
    for (const match of line.matchAll(LINK)) {
      const [url, owner = '', repo = '', digits = ''] = match;
      const number = Number(digits);
      const key = linkKey(owner, repo, number);
      const entry = byKey.get(key) ?? { link: { key, owner, repo, number, url }, findings: [] };
      if (!entry.findings.includes(finding)) entry.findings.push(finding);
      byKey.set(key, entry);
    }
  }
  return {
    links: [...byKey.values()].map(({ link, findings }) => ({ ...link, findings })),
    statusById,
  };
}

/**
 * The state GitHub's `GET /repos/{owner}/{repo}/issues/{number}` answer
 * describes. The endpoint serves pull requests too, with a `pull_request` key.
 */
export function stateOf(answer: unknown): LinkState {
  const issue = answer as {
    state?: unknown;
    state_reason?: unknown;
    pull_request?: { merged_at?: unknown } | null;
  };
  if (issue.state === 'open') return 'open';
  if (issue.state !== 'closed') {
    throw new StatusReadError(`GitHub answered an issue with state '${String(issue.state)}'.`);
  }
  if (issue.pull_request) {
    return typeof issue.pull_request.merged_at === 'string' ? 'merged' : 'closed';
  }
  if (issue.state_reason === 'not_planned') return 'not-planned';
  if (issue.state_reason === 'duplicate') return 'duplicate';
  return 'closed';
}

/** Everything wrong with a lock file as committed. */
export function lockProblems(lock: FindingsLock): string[] {
  const problems: string[] = [];
  if (lock.schemaVersion !== 1) {
    problems.push(`schema ${String(lock.schemaVersion)} is not supported.`);
  }
  const keys = Object.keys(lock.acknowledged);
  for (const [key, state] of Object.entries(lock.acknowledged)) {
    if (!/^[\w.-]+\/[\w.-]+#\d+$/.test(key)) problems.push(`'${key}' is not owner/repo#number.`);
    if (!(LINK_STATES as readonly string[]).includes(state) || state === 'open') {
      problems.push(`${key}: '${state}' is not a state to acknowledge.`);
    }
  }
  if (keys.join('\n') !== [...keys].sort(compareKeys).join('\n')) {
    problems.push('entries are not sorted.');
  }
  return problems;
}

function compareKeys(a: string, b: string): number {
  return a.localeCompare(b, 'en', { numeric: true });
}

/** The links whose state is not the one the lock (or, without an entry, `open`) expects. */
export function diffStatus(
  document: FindingsDocument,
  lock: FindingsLock,
  live: ReadonlyMap<string, LinkState>,
): FindingsStatus {
  const moved: MovedLink[] = [];
  for (const link of document.links) {
    const to = live.get(link.key);
    if (to === undefined) {
      throw new StatusReadError(`No state was read for ${link.key}.`);
    }
    const from = lock.acknowledged[link.key] ?? 'open';
    if (from !== to) moved.push({ ...link, from, to });
  }
  return { linkCount: document.links.length, moved, drifted: moved.length > 0 };
}

/**
 * The lock that accounts for the links as they are now. With `only`, just the
 * links of those findings are accepted and every other entry is kept.
 *
 * @throws {Error} when `only` names a finding the log has no link for.
 */
export function acceptStatus(
  document: FindingsDocument,
  lock: FindingsLock,
  live: ReadonlyMap<string, LinkState>,
  only?: readonly string[],
): FindingsLock {
  if (only !== undefined) {
    const known = new Set(document.links.flatMap((link) => link.findings));
    const unknown = only.filter((id) => !known.has(id));
    if (unknown.length > 0) {
      throw new Error(`No link in the findings log belongs to ${unknown.join(', ')}.`);
    }
  }
  const acknowledged = new Map<string, LinkState>();
  for (const link of document.links) {
    const accepted = only === undefined || link.findings.some((id) => only.includes(id));
    const state = accepted ? live.get(link.key) : (lock.acknowledged[link.key] ?? 'open');
    if (state !== undefined && state !== 'open') acknowledged.set(link.key, state);
  }
  return {
    schemaVersion: 1,
    acknowledged: Object.fromEntries(
      [...acknowledged.entries()].sort(([a], [b]) => compareKeys(a, b)),
    ),
  };
}

/** One value that changes whenever the reported movement does. */
export function statusFingerprint(status: FindingsStatus): string {
  const moved = status.moved.map((link) => [link.key, link.from, link.to]);
  return createHash('sha256').update(JSON.stringify(moved), 'utf8').digest('hex').slice(0, 16);
}

/** The first line of the issue body: how the workflow finds the open issue. */
export const ISSUE_MARKER = '<!-- findings-status: upstream -->';

export function fingerprintMarker(fingerprint: string): string {
  return `<!-- findings-status-fingerprint: ${fingerprint} -->`;
}

export const ISSUE_TITLE = 'Findings log: linked upstream issues or pull requests changed state';

const STATE_LABELS: Readonly<Record<LinkState, string>> = {
  open: 'open',
  closed: 'closed',
  'not-planned': 'closed as not planned',
  duplicate: 'closed as a duplicate',
  merged: 'merged',
  missing: 'not found',
};

/** Keeps a table cell on one line and its pipes out of the table's way. */
function cell(value: string): string {
  return value.replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim();
}

/** The issue body (and job summary). */
export function renderStatus(status: FindingsStatus, document: FindingsDocument): string {
  const head = [ISSUE_MARKER, fingerprintMarker(statusFingerprint(status)), ''];
  if (!status.drifted) {
    return [
      ...head,
      `Every upstream issue and pull request linked from \`docs/findings.md\` ` +
        `(${status.linkCount}) is in the state the log accounts for.`,
      '',
    ].join('\n');
  }
  const findings = [...new Set(status.moved.flatMap((link) => link.findings))];
  const count = status.moved.length;
  const body = [
    ...head,
    `${count} upstream ${count === 1 ? 'link' : 'links'} in \`docs/findings.md\` changed state ` +
      'since the log last accounted for them.',
    '',
    '| Finding | Link | The log expects | Now |',
    '| --- | --- | --- | --- |',
    ...status.moved.map(
      (link) =>
        `| ${link.findings.map((id) => `\`${id}\``).join(', ')} | [${link.key}](${link.url}) ` +
        `| ${STATE_LABELS[link.from]} | **${STATE_LABELS[link.to]}** |`,
    ),
    '',
    '## What the index says now',
    '',
    ...findings.map((id) => {
      const text = document.statusById.get(id);
      return `- \`${id}\`: ${text === undefined ? 'no index row' : cell(text)}`;
    }),
    '',
    '## What to do',
    '',
    'For each finding above:',
    '',
    '1. Read what happened upstream, and whether the fix has reached the releases the suite runs on.',
    '2. Update its index row. If the finding is no longer open, move the row and the write-up to ' +
      '`docs/findings_resolved.md`, and drop the `test.fail()`, `test.fixme()`, baseline entry or ' +
      'workaround that cites its id.',
    '3. Record the state the log now describes, and commit the lock file with the change:',
    '',
    '```sh',
    `GH_TOKEN=$(gh auth token) npm run findings:status -- --update --only ${findings.filter((id) => id !== NO_FINDING)[0] ?? 'PLAT-001'}`,
    'GH_TOKEN=$(gh auth token) npm run findings:status -- --update',
    '```',
    '',
    'This issue is rewritten when a link moves again and closed once the lock file matches.',
    '',
  ];
  return body.join('\n');
}
