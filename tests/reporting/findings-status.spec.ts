import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { test, expect } from '@playwright/test';

import {
  ISSUE_MARKER,
  NO_FINDING,
  StatusReadError,
  acceptStatus,
  diffStatus,
  fingerprintMarker,
  lockProblems,
  parseFindings,
  renderStatus,
  stateOf,
  statusFingerprint,
  type FindingsLock,
  type LinkState,
} from '../../scripts/findings/status.mts';

const DOC = [
  '# Findings log',
  '',
  'See [the tracker](https://github.com/openedx/wg-build-test-release/issues/1).',
  '',
  '| ID | Repo | Status |',
  '| -- | ---- | ------ |',
  '| `PLAT-006` | `openedx/edx-platform` | **filed** - [#39094](https://github.com/openedx/openedx-platform/issues/39094), fix PR [#39328](https://github.com/openedx/openedx-platform/pull/39328) open |',
  '| `ASPECTS-A11Y-001` | `apache/superset` | open, no `fixme` \\| baselined |',
  '| `LTI-002` | `openedx/xblock-lti-consumer` | **filed** - [#745](https://github.com/openedx/xblock-lti-consumer/issues/745) ([#766](https://github.com/openedx/xblock-lti-consumer/issues/766) closed as its duplicate) |',
  '',
  '## Product findings',
  '',
  '### `PLAT-006` — `self_paced` is dropped',
  '',
  'Filed as [#39094](https://github.com/openedx/openedx-platform/issues/39094). Introduced in',
  '[#100](https://github.com/openedx/openedx-platform/pull/100).',
  '',
  '### `LTI-002` — AGS refuses every DELETE',
  '',
  'Nothing linked.',
  '',
].join('\n');

const EMPTY: FindingsLock = { schemaVersion: 1, acknowledged: {} };

function live(overrides: Record<string, LinkState> = {}): Map<string, LinkState> {
  const states = new Map<string, LinkState>(
    parseFindings(DOC).links.map((link) => [link.key, 'open']),
  );
  for (const [key, state] of Object.entries(overrides)) states.set(key, state);
  return states;
}

test.describe('findings status', { tag: '@unit' }, () => {
  test('the committed log and lock file read cleanly', () => {
    const document = parseFindings(
      readFileSync(join(process.cwd(), 'docs', 'findings.md'), 'utf8'),
    );
    expect(document.links.length).toBeGreaterThan(0);
    expect(document.statusById.size).toBeGreaterThan(0);
    // Every link belongs to a finding: one outside all of them has no row to update.
    expect(document.links.filter((link) => link.findings.includes(NO_FINDING))).toEqual([]);

    const lock = JSON.parse(
      readFileSync(join(process.cwd(), '.ci', 'findings-upstream.json'), 'utf8'),
    ) as FindingsLock;
    expect(lockProblems(lock)).toEqual([]);
    // An entry for a link the log no longer has is left over from a moved finding.
    const keys = new Set(document.links.map((link) => link.key));
    expect(Object.keys(lock.acknowledged).filter((key) => !keys.has(key))).toEqual([]);
  });

  test('reads each link once, with the findings that carry it', () => {
    const document = parseFindings(DOC);
    expect(document.links.map((link) => [link.key, link.findings])).toEqual([
      ['openedx/wg-build-test-release#1', [NO_FINDING]],
      ['openedx/openedx-platform#39094', ['PLAT-006']],
      ['openedx/openedx-platform#39328', ['PLAT-006']],
      ['openedx/xblock-lti-consumer#745', ['LTI-002']],
      ['openedx/xblock-lti-consumer#766', ['LTI-002']],
      ['openedx/openedx-platform#100', ['PLAT-006']],
    ]);
    expect(document.statusById.get('ASPECTS-A11Y-001')).toBe('open, no `fixme` | baselined');
  });

  test('reads the state out of an issue answer', () => {
    expect(stateOf({ state: 'open' })).toBe('open');
    expect(stateOf({ state: 'open', pull_request: { merged_at: null } })).toBe('open');
    expect(stateOf({ state: 'closed', state_reason: 'completed' })).toBe('closed');
    expect(stateOf({ state: 'closed', state_reason: 'not_planned' })).toBe('not-planned');
    expect(stateOf({ state: 'closed', state_reason: 'duplicate' })).toBe('duplicate');
    expect(stateOf({ state: 'closed', pull_request: { merged_at: '2026-12-01T00:00:00Z' } })).toBe(
      'merged',
    );
    expect(stateOf({ state: 'closed', pull_request: { merged_at: null } })).toBe('closed');
    expect(() => stateOf({ message: 'Not Found' })).toThrow(StatusReadError);
  });

  test('a link the lock does not name is expected to be open', () => {
    const document = parseFindings(DOC);
    expect(diffStatus(document, EMPTY, live()).drifted).toBe(false);

    const status = diffStatus(
      document,
      EMPTY,
      live({ 'openedx/openedx-platform#39328': 'merged' }),
    );
    expect(status.moved.map((link) => [link.key, link.from, link.to])).toEqual([
      ['openedx/openedx-platform#39328', 'open', 'merged'],
    ]);
  });

  test('an acknowledged state is not movement, and leaving it is', () => {
    const document = parseFindings(DOC);
    const lock: FindingsLock = {
      schemaVersion: 1,
      acknowledged: { 'openedx/xblock-lti-consumer#766': 'duplicate' },
    };
    const closed = live({ 'openedx/xblock-lti-consumer#766': 'duplicate' });
    expect(diffStatus(document, lock, closed).drifted).toBe(false);
    expect(
      diffStatus(document, lock, live()).moved.map((link) => [link.key, link.from, link.to]),
    ).toEqual([['openedx/xblock-lti-consumer#766', 'duplicate', 'open']]);
  });

  test('a link with no state read is an error, not movement', () => {
    const states = live();
    states.delete('openedx/openedx-platform#100');
    expect(() => diffStatus(parseFindings(DOC), EMPTY, states)).toThrow(StatusReadError);
  });

  test('accepting records only what is not open, sorted, and --only keeps the rest', () => {
    const document = parseFindings(DOC);
    const states = live({
      'openedx/xblock-lti-consumer#766': 'duplicate',
      'openedx/openedx-platform#39328': 'merged',
      'openedx/openedx-platform#100': 'merged',
    });
    const all = acceptStatus(document, EMPTY, states);
    expect(all.acknowledged).toEqual({
      'openedx/openedx-platform#100': 'merged',
      'openedx/openedx-platform#39328': 'merged',
      'openedx/xblock-lti-consumer#766': 'duplicate',
    });
    expect(lockProblems(all)).toEqual([]);
    expect(diffStatus(document, all, states).drifted).toBe(false);

    const one = acceptStatus(document, EMPTY, states, ['LTI-002']);
    expect(one.acknowledged).toEqual({ 'openedx/xblock-lti-consumer#766': 'duplicate' });
    expect(diffStatus(document, one, states).moved).toHaveLength(2);
    expect(() => acceptStatus(document, EMPTY, states, ['NOPE-001'])).toThrow(/NOPE-001/);

    // A reopened issue drops out of the lock again.
    expect(acceptStatus(document, all, live()).acknowledged).toEqual({});
  });

  test('reports a lock file that was edited by hand badly', () => {
    expect(
      lockProblems({
        schemaVersion: 1,
        acknowledged: {
          'openedx/b#2': 'merged',
          'openedx/a#1': 'open',
          nonsense: 'closed',
        },
      }),
    ).toEqual([
      "openedx/a#1: 'open' is not a state to acknowledge.",
      "'nonsense' is not owner/repo#number.",
      'entries are not sorted.',
    ]);
  });

  test('the report names the finding, the movement and its index row', () => {
    const document = parseFindings(DOC);
    const status = diffStatus(
      document,
      EMPTY,
      live({ 'openedx/openedx-platform#39328': 'merged' }),
    );
    const report = renderStatus(status, document);
    expect(report.split('\n')[0]).toBe(ISSUE_MARKER);
    expect(report).toContain(fingerprintMarker(statusFingerprint(status)));
    expect(report).toContain(
      '| `PLAT-006` | [openedx/openedx-platform#39328](https://github.com/openedx/openedx-platform/pull/39328) | open | **merged** |',
    );
    expect(report).toContain('- `PLAT-006`: **filed** - [#39094]');
    expect(report).toContain('--update --only PLAT-006');

    const quiet = diffStatus(document, EMPTY, live());
    expect(renderStatus(quiet, document)).toContain('is in the state the log accounts for');
    expect(statusFingerprint(quiet)).not.toBe(statusFingerprint(status));
  });
});
