import { fetchObjectTagCounts, setObjectTags, tagCountFor } from '../../../src/api';
import { TIMEOUTS } from '../../../src/config';
import { expect, test } from '../../../src/fixtures';
import { only } from '../outline/outline-helpers';
import {
  COMPETENCY_SETS,
  appliedValues,
  clearObjectTagsBestEffort,
  competencyImportFile,
  deleteTaxonomiesBestEffort,
  internalIdOf,
  readTagIds,
  reimportThroughApi,
  renameCompetencyIds,
  runUniqueName,
  seedAndReimport,
  seedCompetencyTaxonomy,
  type CompetencyRow,
  type TagIds,
} from '../../../src/steps';

/**
 * Re-importing a Competency taxonomy whose tags have parents (openedx-core #858,
 * https://github.com/openedx/openedx-core/issues/858, PR #877, and #893,
 * https://github.com/openedx/openedx-core/issues/893): a parent's ID can change or two
 * parents can exchange IDs, a child can move to another parent, and none of it depends on
 * the order of the rows in the file. A child whose parent the import deletes can become a
 * root or move under another kept tag. No BTR case maps to these.
 *
 * The `twoParents` set has two parents, each with one child. The "exchange" file gives each parent the
 * other's ID with `previous_id` and points each child at its own parent's new ID, so the
 * tree after the import has the same shape as before. Each case reads every tag's ids
 * before and after the import and compares them: a tag renamed in place keeps its
 * database id (`_id`). The cases that only vary the file go straight to the import
 * endpoints under {@link competencyAdminApi}; the case that exercises the wizard uses
 * {@link competencyTaxonomyAdmin}. Every case seeds its own taxonomy and deletes it in
 * `finally`: an import changes the taxonomy, so a second case could not reuse it.
 *
 * Every wizard run starts from a fresh page load, because choosing the same file again
 * in one page session leaves Continue doing nothing
 * (https://github.com/openedx/openedx-core/issues/827, TAG-005 in docs/findings.md).
 *
 * Gated on `competencies`, which only `main` declares.
 */
test.describe(
  'Re-import with parents',
  { tag: ['@regression', '@studio', '@author', '@mfe-authoring', '@taxonomies', '@competencies'] },
  () => {
    // A test can wait for the cross-worker admin lock, which the wizard case holds for the
    // whole test; the wizard case also deletes in teardown, which can be slow (TAG-007 in
    // docs/findings.md).
    test.describe.configure({ timeout: TIMEOUTS.contentTest });

    const name = (variant: string): string =>
      runUniqueName(test.info(), `competency-id ${variant}`);

    /** The `twoParents` set with Parent One and Parent Three exchanging IDs; the children follow their parents. */
    const exchangeRows = (): CompetencyRow[] =>
      renameCompetencyIds(COMPETENCY_SETS.twoParents, {
        'COMP-1': { id: 'COMP-3' },
        'COMP-3': { id: 'COMP-1' },
      });

    /** The tree an exchange leaves: new IDs on the parents, each child under its own parent. */
    const EXCHANGED = {
      'Parent One': { externalId: 'COMP-3', parentValue: null },
      'Parent Three': { externalId: 'COMP-1', parentValue: null },
      'Child One': { externalId: 'COMP-1A', parentValue: 'Parent One' },
      'Child Three': { externalId: 'COMP-3A', parentValue: 'Parent Three' },
    };

    /** Each tag's Competency ID and parent, without its database id. */
    const shapeOf = (tags: Record<string, TagIds>): Record<string, unknown> =>
      Object.fromEntries(
        Object.entries(tags).map(([value, { externalId, parentValue }]) => [
          value,
          { externalId, parentValue },
        ]),
      );

    /** Each tag's database id, which an in-place rename leaves as it was. */
    const dbIdsOf = (tags: Record<string, TagIds>): Record<string, number> =>
      Object.fromEntries(Object.keys(tags).map((value) => [value, internalIdOf(tags, value)]));

    test('exchanges the IDs of two parents when the child rows come before the parent rows', async ({
      config,
      competencyAdminApi,
    }) => {
      const created: number[] = [];
      try {
        const { before, after } = await competencyAdminApi.asAdmin((admin) =>
          seedAndReimport(
            admin,
            config,
            created,
            name('parents-swap-children-first'),
            COMPETENCY_SETS.twoParents,
            // The parents-first file with its last two rows (the children) moved to the top.
            competencyImportFile([...exchangeRows().slice(2), ...exchangeRows().slice(0, 2)], {
              format: 'csv',
            }),
          ),
        );
        expect(shapeOf(after)).toEqual(EXCHANGED);
        expect(dbIdsOf(after), 'renamed in place').toEqual(dbIdsOf(before));
      } finally {
        await competencyAdminApi.asAdmin((admin) =>
          deleteTaxonomiesBestEffort(admin, config, created),
        );
      }
    });

    test('exchanges the IDs of two parents through the wizard and shows the plan', async ({
      config,
      competencyTaxonomyAdmin,
    }) => {
      const { detail, request } = competencyTaxonomyAdmin;
      const created: number[] = [];
      try {
        const { taxonomy, tags: before } = await seedCompetencyTaxonomy(request, config, created, {
          name: name('parents-swap-wizard'),
          rows: COMPETENCY_SETS.twoParents,
        });

        await detail.goto(taxonomy.id);
        await detail.reimport(
          taxonomy.id,
          competencyImportFile(exchangeRows(), { format: 'csv' }),
          async () => {
            await expect(detail.wizard.planActions).not.toHaveCount(0);
            await expect(detail.wizard.continueButton).toBeEnabled();
          },
        );

        const after = await readTagIds(request, config, taxonomy.id);
        expect(shapeOf(after)).toEqual(EXCHANGED);
        expect(dbIdsOf(after), 'renamed in place').toEqual(dbIdsOf(before));
      } finally {
        await deleteTaxonomiesBestEffort(request, config, created);
      }
    });

    test('moves both children under the parent that holds the ID after an exchange', async ({
      config,
      competencyAdminApi,
    }) => {
      const created: number[] = [];
      try {
        const { taxonomy, before, exchanged } = await competencyAdminApi.asAdmin(async (admin) => {
          const seeded = await seedCompetencyTaxonomy(admin, config, created, {
            name: name('exchange-then-move'),
            rows: COMPETENCY_SETS.twoParents,
          });
          await reimportThroughApi(
            admin,
            config,
            seeded.taxonomy.id,
            competencyImportFile(exchangeRows(), { format: 'csv' }),
          );
          return {
            taxonomy: seeded.taxonomy,
            before: seeded.tags,
            exchanged: await readTagIds(admin, config, seeded.taxonomy.id),
          };
        });
        expect(shapeOf(exchanged), 'after the exchange').toEqual(EXCHANGED);

        const after = await competencyAdminApi.asAdmin(async (admin) => {
          // The parents keep the IDs the exchange gave them, written as plain rows, and both
          // children name COMP-1, which Parent Three holds now.
          await reimportThroughApi(
            admin,
            config,
            taxonomy.id,
            competencyImportFile(
              [
                { id: 'COMP-3', value: 'Parent One' },
                { id: 'COMP-1', value: 'Parent Three' },
                { id: 'COMP-1A', value: 'Child One', parentId: 'COMP-1' },
                { id: 'COMP-3A', value: 'Child Three', parentId: 'COMP-1' },
              ],
              { format: 'csv' },
            ),
          );
          return readTagIds(admin, config, taxonomy.id);
        });
        expect(shapeOf(after), 'after the move').toEqual({
          ...EXCHANGED,
          'Child One': { externalId: 'COMP-1A', parentValue: 'Parent Three' },
          'Child Three': { externalId: 'COMP-3A', parentValue: 'Parent Three' },
        });
        expect(dbIdsOf(after), 'renamed and moved in place').toEqual(dbIdsOf(before));
      } finally {
        await competencyAdminApi.asAdmin((admin) =>
          deleteTaxonomiesBestEffort(admin, config, created),
        );
      }
    });

    test('moves a child under another parent when no ID changes', async ({
      config,
      competencyAdminApi,
    }) => {
      const created: number[] = [];
      try {
        const { before, after } = await competencyAdminApi.asAdmin((admin) =>
          seedAndReimport(
            admin,
            config,
            created,
            name('child-moved'),
            COMPETENCY_SETS.twoParents,
            competencyImportFile(
              COMPETENCY_SETS.twoParents.map((row) =>
                row.id === 'COMP-1A' ? { ...row, parentId: 'COMP-3' } : row,
              ),
              { format: 'csv' },
            ),
          ),
        );
        expect(shapeOf(after)).toEqual({
          ...shapeOf(before),
          'Child One': { externalId: 'COMP-1A', parentValue: 'Parent Three' },
        });
        expect(dbIdsOf(after), 'moved in place').toEqual(dbIdsOf(before));
      } finally {
        await competencyAdminApi.asAdmin((admin) =>
          deleteTaxonomiesBestEffort(admin, config, created),
        );
      }
    });

    test('creates a new child whose row comes before its new parent row', async ({
      config,
      competencyAdminApi,
    }) => {
      const created: number[] = [];
      try {
        const { before, after } = await competencyAdminApi.asAdmin((admin) =>
          seedAndReimport(
            admin,
            config,
            created,
            name('new-child-first'),
            COMPETENCY_SETS.twoParents,
            competencyImportFile(
              [
                ...COMPETENCY_SETS.twoParents,
                { id: 'COMP-N6', value: 'Tag N6', parentId: 'COMP-N5' },
                { id: 'COMP-N5', value: 'Tag N5' },
              ],
              { format: 'csv' },
            ),
          ),
        );
        expect(shapeOf(after)).toEqual({
          ...shapeOf(before),
          'Tag N6': { externalId: 'COMP-N6', parentValue: 'Tag N5' },
          'Tag N5': { externalId: 'COMP-N5', parentValue: null },
        });
        expect(
          Object.fromEntries(
            Object.keys(before).map((value) => [value, internalIdOf(after, value)]),
          ),
          'existing tags untouched',
        ).toEqual(dbIdsOf(before));
      } finally {
        await competencyAdminApi.asAdmin((admin) =>
          deleteTaxonomiesBestEffort(admin, config, created),
        );
      }
    });

    test('accepts a child that names its renamed parent in another letter case', async ({
      config,
      competencyAdminApi,
    }) => {
      const created: number[] = [];
      try {
        const { before, after } = await competencyAdminApi.asAdmin((admin) =>
          seedAndReimport(
            admin,
            config,
            created,
            name('parent-id-case'),
            COMPETENCY_SETS.twoParents,
            competencyImportFile(
              renameCompetencyIds(COMPETENCY_SETS.twoParents, { 'COMP-1': { id: 'COMP-50' } }).map(
                (row) => (row.id === 'COMP-1A' ? { ...row, parentId: 'comp-50' } : row),
              ),
              { format: 'csv' },
            ),
          ),
        );
        // The parent keeps the letter case its own row writes.
        expect(after['Parent One']?.externalId).toBe('COMP-50');
        expect(internalIdOf(after, 'Parent One')).toBe(internalIdOf(before, 'Parent One'));
        expect(after['Child One']?.parentValue).toBe('Parent One');
      } finally {
        await competencyAdminApi.asAdmin((admin) =>
          deleteTaxonomiesBestEffort(admin, config, created),
        );
      }
    });

    test('keeps a unit tagged with both children after two parents exchange IDs', async ({
      ownSection,
      competencyAdminApi,
      request: authorRequest,
      config,
    }) => {
      const unit = only(ownSection.units).usageKey;
      const created: number[] = [];
      const applied: { objectId: string; taxonomyId: number }[] = [];
      try {
        const { taxonomy, tags: before } = await competencyAdminApi.asAdmin((admin) =>
          seedCompetencyTaxonomy(admin, config, created, {
            name: name('tagged-exchange'),
            rows: COMPETENCY_SETS.twoParents,
            org: competencyAdminApi.org,
          }),
        );
        applied.push({ objectId: unit, taxonomyId: taxonomy.id });
        await setObjectTags(authorRequest, config, unit, taxonomy.id, ['Child One', 'Child Three']);

        const after = await competencyAdminApi.asAdmin(async (admin) => {
          await reimportThroughApi(
            admin,
            config,
            taxonomy.id,
            competencyImportFile(exchangeRows(), { format: 'csv' }),
          );
          return readTagIds(admin, config, taxonomy.id);
        });
        expect(shapeOf(after)).toEqual(EXCHANGED);
        expect(dbIdsOf(after), 'renamed in place').toEqual(dbIdsOf(before));
        expect(await appliedValues(authorRequest, config, unit, taxonomy.id)).toEqual([
          'Child One',
          'Child Three',
        ]);
        const counts = await fetchObjectTagCounts(authorRequest, config, [unit]);
        expect(tagCountFor(counts, unit)).toBe(2);
      } finally {
        await clearObjectTagsBestEffort(authorRequest, config, applied);
        await competencyAdminApi.asAdmin((admin) =>
          deleteTaxonomiesBestEffort(admin, config, created),
        );
      }
    });

    test('makes a kept child a root and keeps its unit tag when the file omits its parent', async ({
      ownSection,
      competencyAdminApi,
      request: authorRequest,
      config,
    }) => {
      const unit = only(ownSection.units).usageKey;
      const created: number[] = [];
      const applied: { objectId: string; taxonomyId: number }[] = [];
      try {
        const { taxonomy, tags: before } = await competencyAdminApi.asAdmin((admin) =>
          seedCompetencyTaxonomy(admin, config, created, {
            name: name('kept-child-root'),
            rows: COMPETENCY_SETS.twoParents,
            org: competencyAdminApi.org,
          }),
        );
        applied.push({ objectId: unit, taxonomyId: taxonomy.id });
        await setObjectTags(authorRequest, config, unit, taxonomy.id, ['Child Three']);

        // Only the child's row, without a parent_id; its parent and the other tags have no row.
        const after = await competencyAdminApi.asAdmin(async (admin) => {
          await reimportThroughApi(
            admin,
            config,
            taxonomy.id,
            competencyImportFile([{ id: 'COMP-3A', value: 'Child Three' }], { format: 'csv' }),
          );
          return readTagIds(admin, config, taxonomy.id);
        });
        expect(shapeOf(after)).toEqual({
          'Child Three': { externalId: 'COMP-3A', parentValue: null },
        });
        expect(internalIdOf(after, 'Child Three'), 'same tag').toBe(
          internalIdOf(before, 'Child Three'),
        );
        expect(await appliedValues(authorRequest, config, unit, taxonomy.id)).toEqual([
          'Child Three',
        ]);
        const counts = await fetchObjectTagCounts(authorRequest, config, [unit]);
        expect(tagCountFor(counts, unit)).toBe(1);
      } finally {
        await clearObjectTagsBestEffort(authorRequest, config, applied);
        await competencyAdminApi.asAdmin((admin) =>
          deleteTaxonomiesBestEffort(admin, config, created),
        );
      }
    });

    test('moves a kept child under another kept tag when its old parent is deleted', async ({
      config,
      competencyAdminApi,
    }) => {
      const created: number[] = [];
      try {
        const parent: CompetencyRow = { id: 'COMP-1', value: 'Parent One' };
        const child: CompetencyRow = { id: 'COMP-3A', value: 'Child Three', parentId: 'COMP-1' };
        // Parent Three has no row, so the import deletes it. Each row order runs on its own taxonomy.
        for (const [order, rows] of [
          ['parent-first', [parent, child]],
          ['child-first', [child, parent]],
        ] as const) {
          const { before, after } = await competencyAdminApi.asAdmin((admin) =>
            seedAndReimport(
              admin,
              config,
              created,
              name(`child-moves-${order}`),
              COMPETENCY_SETS.twoParents.filter((row) => row.id !== 'COMP-1A'),
              competencyImportFile(rows, { format: 'csv' }),
            ),
          );
          expect(shapeOf(after), order).toEqual({
            'Parent One': { externalId: 'COMP-1', parentValue: null },
            'Child Three': { externalId: 'COMP-3A', parentValue: 'Parent One' },
          });
          for (const value of ['Parent One', 'Child Three']) {
            expect(internalIdOf(after, value), `${value} keeps its database id (${order})`).toBe(
              internalIdOf(before, value),
            );
          }
        }
      } finally {
        await competencyAdminApi.asAdmin((admin) =>
          deleteTaxonomiesBestEffort(admin, config, created),
        );
      }
    });

    test('moves a child under the tag renamed onto the ID it names', async ({
      config,
      competencyAdminApi,
    }) => {
      const created: number[] = [];
      try {
        const renamed: CompetencyRow = { id: 'COMP-3', value: 'Parent One', previousId: 'COMP-1' };
        const childUnder = (parentId: string): CompetencyRow => ({
          id: 'COMP-3A',
          value: 'Child Three',
          parentId,
        });
        // The tag that held COMP-3 has no row, so the import deletes it, and Parent One takes
        // its ID. The child names that ID, in the same case, in another case, or before the row.
        for (const [variant, rows] of [
          ['same-case', [renamed, childUnder('COMP-3')]],
          ['other-case', [renamed, childUnder('comp-3')]],
          ['child-first', [childUnder('COMP-3'), renamed]],
        ] as const) {
          const { before, after } = await competencyAdminApi.asAdmin((admin) =>
            seedAndReimport(
              admin,
              config,
              created,
              name(`renamed-onto-${variant}`),
              COMPETENCY_SETS.twoParents.filter((row) => row.id !== 'COMP-1A'),
              competencyImportFile(rows, { format: 'csv' }),
            ),
          );
          expect(shapeOf(after), variant).toEqual({
            'Parent One': { externalId: 'COMP-3', parentValue: null },
            'Child Three': { externalId: 'COMP-3A', parentValue: 'Parent One' },
          });
          for (const value of ['Parent One', 'Child Three']) {
            expect(internalIdOf(after, value), `${value} keeps its database id (${variant})`).toBe(
              internalIdOf(before, value),
            );
          }
        }
      } finally {
        await competencyAdminApi.asAdmin((admin) =>
          deleteTaxonomiesBestEffort(admin, config, created),
        );
      }
    });
  },
);
