import { checkA11y } from '../../../src/a11y';
import { addTag, importTaxonomy } from '../../../src/api';
import { TIMEOUTS, getRunId } from '../../../src/config';
import { expect, test } from '../../../src/fixtures';
import {
  competencyImportFile,
  deleteTaxonomiesBestEffort,
  internalIdOf,
  readTagIds,
} from '../../../src/steps';

/**
 * Every tag has an external ID, generated from its name when none is given, and an ID
 * that is already set survives a rename and an import that replaces the tags (openedx-core
 * #758, https://github.com/openedx/openedx-core/issues/758, PR #825). No BTR case maps to
 * these.
 *
 * The taxonomies are of type Tags. Every case seeds its own taxonomy on the admin's
 * session and deletes it in `finally`. The oracle for what the page did is the
 * tag list read through the API: the tag's database id (`_id`) and its `external_id`.
 *
 * Every wizard run starts from a fresh page load, because choosing the same file again
 * in one page session leaves Continue doing nothing
 * (https://github.com/openedx/openedx-core/issues/827, TAG-005 in docs/findings.md).
 *
 * Accessibility: the taxonomy page with an empty create row open is scanned here. No other
 * spec scans that state; the page at rest is scanned in `taxonomies.spec.ts`, and the
 * breadcrumb debt (TAG-004) is baselined the same way.
 *
 * Gated on `competencies`, which only `main` declares: the generated ID ships with that
 * work.
 */
test.describe(
  'Tag external ID',
  { tag: ['@regression', '@studio', '@author', '@mfe-authoring', '@taxonomies', '@competencies'] },
  () => {
    // The admin fixture holds the cross-worker admin lock for the whole test, and the
    // wizard case deletes in teardown, which can be slow (TAG-007 in docs/findings.md).
    test.describe.configure({ timeout: TIMEOUTS.contentTest });

    const suffix = (): string => test.info().testId.slice(-6);

    test('gives a tag created on the taxonomy page an ID from its name', async ({
      config,
      competencyTaxonomyAdmin,
    }) => {
      const { detail, request, page } = competencyTaxonomyAdmin;
      const created: number[] = [];
      try {
        const taxonomy = await importTaxonomy(request, config, {
          name: `E2E ${getRunId()} tag-id create ${suffix()}`,
          file: competencyImportFile([{ id: 'SEED-1', value: 'Seed Tag' }], { format: 'json' }),
          taxonomyType: 'tags',
        });
        created.push(taxonomy.id);
        const value = `E2E Created ${getRunId()} ${suffix()}`;

        await detail.goto(taxonomy.id);
        const response = await detail.createTag(taxonomy.id, value, async () => {
          await checkA11y(page, {
            label: 'studio-taxonomy-detail-create-tag',
            additionalBaseline: ['list'],
          });
        });
        expect(response.status()).toBe(201);

        const after = await readTagIds(request, config, taxonomy.id);
        // With no ID given the backend uses the stripped name as the ID, as typed.
        expect(after[value]?.externalId, 'generated ID').toBe(value);
        expect(after['Seed Tag']?.externalId, 'seed tag ID').toBe('SEED-1');
      } finally {
        await deleteTaxonomiesBestEffort(request, config, created);
      }
    });

    test('gives a tag a different ID when its name is already another tag ID', async ({
      config,
      competencyTaxonomyAdmin,
    }) => {
      const { detail, request } = competencyTaxonomyAdmin;
      const created: number[] = [];
      try {
        // The taxonomy is this test's own, so the literal ID cannot collide with another test.
        const taxonomy = await importTaxonomy(request, config, {
          name: `E2E ${getRunId()} tag-id collision ${suffix()}`,
          file: competencyImportFile([{ id: 'Colliding Name', value: 'Other Tag' }], {
            format: 'json',
          }),
          taxonomyType: 'tags',
        });
        created.push(taxonomy.id);

        await detail.goto(taxonomy.id);
        const response = await detail.createTag(taxonomy.id, 'Colliding Name');
        expect(response.status()).toBe(201);

        const after = await readTagIds(request, config, taxonomy.id);
        const generated = after['Colliding Name']?.externalId;
        expect(generated, 'generated ID').toBeTruthy();
        expect(generated?.toLowerCase(), 'generated ID').not.toBe('colliding name');
        expect(after['Other Tag']?.externalId, 'existing ID').toBe('Colliding Name');
        const ids = Object.values(after).map((tag) => tag.externalId?.toLowerCase());
        expect(new Set(ids).size, 'IDs distinct whatever the letter case').toBe(ids.length);
      } finally {
        await deleteTaxonomiesBestEffort(request, config, created);
      }
    });

    test('keeps a tag ID when the tag is renamed on the taxonomy page', async ({
      config,
      competencyTaxonomyAdmin,
    }) => {
      const { detail, request } = competencyTaxonomyAdmin;
      const created: number[] = [];
      try {
        const taxonomy = await importTaxonomy(request, config, {
          name: `E2E ${getRunId()} tag-id rename ${suffix()}`,
          file: competencyImportFile([{ id: 'SEED-1', value: 'Seed Tag' }], { format: 'json' }),
          taxonomyType: 'tags',
        });
        created.push(taxonomy.id);
        const oldValue = `E2E Rename ${getRunId()} ${suffix()}`;
        const newValue = `E2E Renamed ${getRunId()} ${suffix()}`;
        await addTag(request, config, taxonomy.id, { tag: oldValue });
        const before = await readTagIds(request, config, taxonomy.id);

        await detail.goto(taxonomy.id);
        const response = await detail.renameTag(
          taxonomy.id,
          internalIdOf(before, oldValue),
          newValue,
        );
        expect(response.status()).toBe(200);

        const after = await readTagIds(request, config, taxonomy.id);
        expect(Object.keys(after)).not.toContain(oldValue);
        expect(internalIdOf(after, newValue), 'renamed in place').toBe(
          internalIdOf(before, oldValue),
        );
        expect(after[newValue]?.externalId, 'ID after the rename').toBe(
          before[oldValue]?.externalId,
        );
      } finally {
        await deleteTaxonomiesBestEffort(request, config, created);
      }
    });

    test('deletes the tags a re-import leaves out and keeps the orphaned child as a root', async ({
      config,
      competencyTaxonomyAdmin,
    }) => {
      const { detail, request } = competencyTaxonomyAdmin;
      const created: number[] = [];
      try {
        const taxonomy = await importTaxonomy(request, config, {
          name: `E2E ${getRunId()} tag-id replace ${suffix()}`,
          file: competencyImportFile(
            [
              { id: 'R1', value: 'Root Tag One' },
              { id: 'C1', value: 'Child Of One', parentId: 'R1' },
              { id: 'O1', value: 'Other Tag' },
            ],
            { format: 'json' },
          ),
          taxonomyType: 'tags',
        });
        created.push(taxonomy.id);
        const before = await readTagIds(request, config, taxonomy.id);

        await detail.goto(taxonomy.id);
        await detail.reimport(
          taxonomy.id,
          competencyImportFile(
            [
              { id: 'C1', value: 'Child Of One' },
              { id: 'O1', value: 'Other Tag' },
            ],
            { format: 'csv' },
          ),
          // Three lines: the child moves to the root before the delete, the root tag is
          // deleted, and the child's own row sets its parent to none. The unchanged tag is a
          // "no changes" line the wizard drops.
          async () => {
            await expect(detail.wizard.planActions).toHaveCount(3);
          },
        );

        const after = await readTagIds(request, config, taxonomy.id);
        expect(Object.keys(after).sort()).toEqual(['Child Of One', 'Other Tag']);
        expect(after['Child Of One']?.parentValue, 'orphaned child').toBeNull();
        expect(internalIdOf(after, 'Child Of One'), 'child kept').toBe(
          internalIdOf(before, 'Child Of One'),
        );
        expect(after['Other Tag'], 'untouched tag').toEqual(before['Other Tag']);
      } finally {
        await deleteTaxonomiesBestEffort(request, config, created);
      }
    });
  },
);
