import { test, expect } from '@playwright/test';

import { parseCoverageGaps } from '../../scripts/btr-sheet/coverage-gaps.mts';
import { hashCase, type TestPlanLock } from '../../scripts/btr-sheet/drift.mts';
import {
  MAX_ROW_TEXT,
  applyDecisions,
  baselineCommit,
  buildWorklist,
  cleanSentence,
  fingerprintMarker,
  issueMarker,
  proposalFingerprint,
  renderProposal,
  validateReview,
  type Decision,
  type Worklist,
} from '../../scripts/btr-sheet/gaps-review.mts';

const DOC = [
  '# Coverage gaps',
  '',
  'Reviewed against: Sheet V2 (2026-11-19), suite at abc1234.',
  '',
  '<!-- manual-check-table:start -->',
  '',
  '| Test ID  | Reason  | What the suite does not check |',
  '| -------- | ------- | ----------------------------- |',
  '| TC-00002 | email | No test reads the mail. |',
  '| TC-00005 | no test | Needs a real identity provider. |',
  '| TC-00008 | wording | Expects the button to say "Enrolled". |',
  '| TC-00099 | partial | A case the plan dropped. |',
  '',
  '<!-- manual-check-table:end -->',
  '',
].join('\n');

function plan(ids: readonly string[], reworded: readonly string[] = []): TestPlanLock {
  const cases = Object.fromEntries(
    ids.map((id) => {
      const text = {
        title: `Title of ${id}`,
        setup: '',
        description: reworded.includes(id) ? 'New wording.' : 'Wording.',
      };
      return [id, { hash: hashCase(id, text), ...text }];
    }),
  );
  return {
    schemaVersion: 1,
    release: 'willow',
    source: { spreadsheetId: 'sheet', gid: '1' },
    sheetHash: 'hash',
    caseCount: ids.length,
    cases,
    withoutId: {},
  };
}

const IDS = ['TC-00001', 'TC-00002', 'TC-00003', 'TC-00004', 'TC-00005', 'TC-00008', 'TC-00009'];

function worklist(overrides: Partial<Parameters<typeof buildWorklist>[0]> = {}): Worklist {
  return buildWorklist({
    release: 'willow',
    baseline: 'abc1234',
    head: 'fedcba9876543210',
    gaps: parseCoverageGaps(DOC),
    plan: plan(IDS),
    specsNow: new Map([
      ['TC-00001', ['tests/a.spec.ts']], // carried before, no row, spec changed
      ['TC-00002', ['tests/a.spec.ts']], // has a row, spec changed
      ['TC-00003', ['tests/new.spec.ts']], // newly carried
      ['TC-00008', ['tests/same.spec.ts']], // has a row, nothing changed
      ['TC-00009', ['tests/same.spec.ts']], // no row, nothing changed
      ['TC-00777', ['tests/new.spec.ts']], // not in the plan
    ]),
    specsThen: new Map([
      ['TC-00001', ['tests/a.spec.ts']],
      ['TC-00002', ['tests/a.spec.ts']],
      ['TC-00004', ['tests/gone.spec.ts']], // no longer carried
      ['TC-00008', ['tests/same.spec.ts']],
      ['TC-00009', ['tests/same.spec.ts']],
    ]),
    changedSpecs: new Set(['tests/a.spec.ts', 'tests/new.spec.ts']),
    specHash: (path) => `hash-of-${path}`,
    ...overrides,
  });
}

function decide(list: Worklist, testId: string, row: Decision['row'], why = 'Read it.'): Decision {
  const entry = list.cases.find((c) => c.testId === testId);
  return { testId, evidence: entry?.evidence ?? '', row, why };
}

test.describe('coverage gaps review', { tag: '@unit' }, () => {
  test('reads the commit out of the review line', () => {
    expect(baselineCommit('Willow Test Sheet V2.0 (2026-11-19), suite at d551e7a.')).toBe(
      'd551e7a',
    );
    expect(baselineCommit('Willow Test Sheet V2.0')).toBeUndefined();
  });

  test('lists the cases whose tests changed, and why', () => {
    const list = worklist();
    expect(list.cases.map((entry) => [entry.testId, entry.why])).toEqual([
      ['TC-00002', ['specs changed']],
      ['TC-00003', ['newly carried']],
      ['TC-00004', ['no longer carried']],
    ]);
    expect(list.notInPlan).toEqual(['TC-00099']);
    expect(list.changedWithoutRow).toBe(1);
    const [first] = list.cases;
    expect(first?.row).toEqual({ reason: 'email', text: 'No test reads the mail.' });
    expect(first?.title).toBe('Title of TC-00002');
  });

  test('a reworded case is listed if it has tests or a row', () => {
    const list = worklist({
      plan: plan(IDS, ['TC-00005', 'TC-00008', 'TC-00009']),
      planThen: plan([...IDS, 'TC-00010']),
    });
    expect(
      list.cases.filter((entry) => entry.why.includes('reworded')).map((e) => e.testId),
    ).toEqual(['TC-00005', 'TC-00008', 'TC-00009']);
  });

  test('the evidence follows the wording, the spec contents and the row', () => {
    const evidence = (list: Worklist): string | undefined =>
      list.cases.find((entry) => entry.testId === 'TC-00002')?.evidence;
    const base = evidence(worklist());
    expect(evidence(worklist())).toBe(base);
    expect(evidence(worklist({ specHash: (path) => `other-${path}` }))).not.toBe(base);
    expect(evidence(worklist({ plan: plan(IDS, ['TC-00002']) }))).not.toBe(base);
    expect(
      evidence(
        worklist({ gaps: parseCoverageGaps(DOC.replace('No test reads', 'Nothing reads')) }),
      ),
    ).not.toBe(base);
  });

  test('cleans a sentence before it can reach the table', () => {
    expect(cleanSentence('  Only <b>one</b>\npath is driven, ask @someone or a@b.dev. ', 200)).toBe(
      'Only one path is driven, ask someone or [email].',
    );
    expect(cleanSentence('x'.repeat(700), MAX_ROW_TEXT)).toHaveLength(MAX_ROW_TEXT);
  });

  test('keeps only the decisions that fit the worklist', () => {
    const list = worklist();
    const review = validateReview(
      {
        decisions: [
          decide(list, 'TC-00002', null),
          decide(list, 'TC-00002', { reason: 'partial', text: 'Again.' }),
          decide(list, 'TC-00003', { reason: 'no test', text: 'Carried, though.' }),
          decide(list, 'TC-00004', { reason: 'partial', text: 'Nothing carries it.' }),
          { ...decide(list, 'TC-00003', null), evidence: 'stale' },
          decide(list, 'TC-00009', null),
          { testId: 'TC-00003', evidence: list.cases[1]?.evidence, row: { reason: 'maybe' } },
        ],
      },
      list,
    );
    expect(review.decisions).toEqual([decide(list, 'TC-00002', null)]);
    expect(review.problems).toEqual([
      'TC-00002: decided more than once; the first decision stands.',
      "TC-00003: 'no test', but tests/new.spec.ts carries the case.",
      "TC-00004: no test carries the case, so its row can only be 'no test'.",
      'TC-00003: decided on other evidence than the worklist has.',
      "'TC-00009' is not on the worklist.",
      'TC-00003: reason is not one of no test, gap, wording, email, visual, partial.',
    ]);
    expect(validateReview(undefined, list).problems).toEqual(['No `decisions` list.']);
    expect(validateReview({ decisions: 'none' }, list).decisions).toEqual([]);
  });

  test('edits only the rows that change, and moves the review line when all were read', () => {
    const list = worklist();
    const gaps = parseCoverageGaps(DOC);
    const proposal = applyDecisions(
      DOC,
      list,
      [
        decide(list, 'TC-00002', null, 'The mail is read now.'),
        decide(list, 'TC-00003', { reason: 'partial', text: 'Only a | b is driven.' }),
        decide(list, 'TC-00004', { reason: 'no test', text: 'Its spec was removed.' }),
      ],
      gaps,
    );
    expect(proposal.unreviewed).toEqual([]);
    expect(proposal.changes.map((change) => [change.testId, change.kind])).toEqual([
      ['TC-00002', 'remove'],
      ['TC-00003', 'add'],
      ['TC-00004', 'add'],
      ['TC-00099', 'remove'],
    ]);
    expect(proposal.markdown.split('\n').slice(8, 12)).toEqual([
      '| TC-00003 | partial | Only a \\| b is driven. |',
      '| TC-00004 | no test | Its spec was removed. |',
      '| TC-00005 | no test | Needs a real identity provider. |',
      '| TC-00008 | wording | Expects the button to say "Enrolled". |',
    ]);
    expect(proposal.markdown).toContain('suite at fedcba9.');
    const edited = parseCoverageGaps(proposal.markdown);
    expect(edited.problems).toEqual([]);
    expect([...edited.byTestId.keys()]).toEqual(['TC-00003', 'TC-00004', 'TC-00005', 'TC-00008']);
  });

  test('a decision that keeps the row changes nothing, and an unread case holds the review line', () => {
    const list = worklist();
    const gaps = parseCoverageGaps(
      DOC.replace('| TC-00099 | partial | A case the plan dropped. |\n', ''),
    );
    const doc = DOC.replace('| TC-00099 | partial | A case the plan dropped. |\n', '');
    const kept = applyDecisions(
      doc,
      { ...list, notInPlan: [] },
      [decide(list, 'TC-00002', { reason: 'email', text: 'No test reads the mail.' })],
      gaps,
    );
    expect(kept.changes).toEqual([]);
    expect(kept.markdown).toBe(doc);
    expect(kept.unreviewed).toEqual(['TC-00003', 'TC-00004']);

    const partial = applyDecisions(
      doc,
      { ...list, notInPlan: [] },
      [decide(list, 'TC-00002', null)],
      gaps,
    );
    expect(partial.changes).toHaveLength(1);
    expect(partial.markdown).toContain('suite at abc1234.');
  });

  test('the report carries the markers, the rows and the diff', () => {
    const list = worklist();
    const proposal = applyDecisions(
      DOC,
      list,
      [decide(list, 'TC-00002', null, 'The mail is read now.')],
      parseCoverageGaps(DOC),
    );
    const report = renderProposal({
      worklist: list,
      proposal,
      diff: '-| TC-00002 | email | No test reads the mail. |',
      runUrl: 'https://example.com/run/1',
    });
    const lines = report.split('\n');
    expect(lines[0]).toBe(issueMarker('willow'));
    expect(lines[1]).toBe(fingerprintMarker(proposalFingerprint(proposal.changes)));
    expect(report).toContain(
      '| TC-00002 | remove | `email`: No test reads the mail. | no row | The mail is read now. |',
    );
    expect(report).toContain(
      'Not reviewed in this run (2), and tried again in the next: TC-00003, TC-00004.',
    );
    expect(report).toContain('[the run](https://example.com/run/1)');
    expect(report).toContain('```diff\n-| TC-00002 | email | No test reads the mail. |\n```');
    expect(renderProposal({ worklist: list, proposal, diff: 'x'.repeat(500) }, 400)).toContain(
      'too long for an issue',
    );

    // The fingerprint is the rows', so the same proposal at a later commit is not news.
    expect(proposalFingerprint(proposal.changes)).toBe(
      proposalFingerprint(
        applyDecisions(
          DOC,
          { ...list, head: '0000000' },
          [decide(list, 'TC-00002', null)],
          parseCoverageGaps(DOC),
        ).changes,
      ),
    );
  });
});
