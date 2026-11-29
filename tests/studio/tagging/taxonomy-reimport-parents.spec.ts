import { fetchObjectTagCounts, setObjectTags, tagCountFor } from '../../../src/api';
import { TIMEOUTS, getRunId } from '../../../src/config';
import { expect, test } from '../../../src/fixtures';
import {
  COMPETENCY_SETS,
  appliedValues,
  authorUnit,
  competencyImportFile,
  deleteTaxonomiesBestEffort,
  internalIdOf,
  readTagIds,
  reimportThroughApi,
  renameCompetencyIds,
  seedAndReimport,
  seedCompetencyTaxonomy,
  type TagIds,
} from '../../../src/steps';

/**
 * Re-importing a Competency taxonomy whose tags have parents (openedx-core #858,
 * https://github.com/openedx/openedx-core/issues/858, PR #877): a parent's ID can change
 * or two parents can exchange IDs, a child can move to another parent, and none of it
 * depends on the order of the rows in the file. No BTR case maps to these.
 *
 * Set G has two parents, each with one child. The "exchange" file gives each parent the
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
      `E2E ${getRunId()} competency-id ${variant} ${test.info().testId.slice(-6)}`;

    /** Set G with Parent One and Parent Three exchanging IDs; the children follow their parents. */
    const exchangeRows = (): ReturnType<typeof renameCompetencyIds> =>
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
        const { taxonomy, tags: before } = await seedCompetencyTaxonomy(request, config, {
          name: name('parents-swap-wizard'),
          rows: COMPETENCY_SETS.twoParents,
        });
        created.push(taxonomy.id);

        await detail.goto(taxonomy.id);
        await detail.reimport(
          taxonomy.id,
          competencyImportFile(exchangeRows(), { format: 'csv' }),
          // Six lines: two that move each parent off the ID the other takes, two that rename
          // the parents, and two that repoint the children at their parent's new ID. The
          // children's parents do not change as tags, so no line moves a child to the root.
          async () => {
            await expect(detail.wizard.planActions).toHaveCount(6);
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
          const seeded = await seedCompetencyTaxonomy(admin, config, {
            name: name('exchange-then-move'),
            rows: COMPETENCY_SETS.twoParents,
          });
          created.push(seeded.taxonomy.id);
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

    test('keeps the units tagged with the children after two parents exchange IDs', async ({
      contentCourse,
      studioAuthorSession,
      competencyAdminApi,
      page,
      config,
    }) => {
      void studioAuthorSession;
      const created: number[] = [];
      try {
        const childOneUnit = await authorUnit(
          page.request,
          config,
          contentCourse.courseKey,
          name('section one'),
        );
        const childThreeUnit = await authorUnit(
          page.request,
          config,
          contentCourse.courseKey,
          name('section two'),
        );
        const { taxonomy, tags: before } = await competencyAdminApi.asAdmin((admin) =>
          seedCompetencyTaxonomy(admin, config, {
            name: name('tagged-exchange'),
            rows: COMPETENCY_SETS.twoParents,
            org: competencyAdminApi.org,
          }),
        );
        created.push(taxonomy.id);
        await setObjectTags(page.request, config, childOneUnit, taxonomy.id, ['Child One']);
        await setObjectTags(page.request, config, childThreeUnit, taxonomy.id, ['Child Three']);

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
        expect(await appliedValues(page.request, config, childOneUnit, taxonomy.id)).toEqual([
          'Child One',
        ]);
        expect(await appliedValues(page.request, config, childThreeUnit, taxonomy.id)).toEqual([
          'Child Three',
        ]);
        const counts = await fetchObjectTagCounts(page.request, config, [
          childOneUnit,
          childThreeUnit,
        ]);
        expect(tagCountFor(counts, childOneUnit)).toBe(1);
        expect(tagCountFor(counts, childThreeUnit)).toBe(1);
      } finally {
        await competencyAdminApi.asAdmin((admin) =>
          deleteTaxonomiesBestEffort(admin, config, created),
        );
      }
    });
  },
);
