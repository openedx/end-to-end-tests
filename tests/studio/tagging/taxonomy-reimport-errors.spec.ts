import type { APIRequestContext } from '@playwright/test';

import { checkA11y } from '../../../src/a11y';
import {
  ApiError,
  importTags,
  nonJsonPreview,
  previewTagsImport,
  type TagsImportFile,
} from '../../../src/api';
import { TAXONOMY_SELECTORS, TIMEOUTS, type AppConfig } from '../../../src/config';
import { expect, test, type TaxonomyAdmin } from '../../../src/fixtures';
import {
  COMPETENCY_SETS,
  competencyImportFile,
  deleteTaxonomiesBestEffort,
  internalIdOf,
  readTagIds,
  reimportThroughApi,
  renameCompetencyIds,
  runUniqueName,
  seedCompetencyTaxonomy,
  type CompetencyRow,
} from '../../../src/steps';

/**
 * A re-import file the backend rejects (openedx-core #673,
 * https://github.com/openedx/openedx-core/issues/673, and #858,
 * https://github.com/openedx/openedx-core/issues/858). Choosing the file in the wizard
 * makes it ask for a plan; the backend answers 400, and the Upload step shows the error
 * block and disables its primary button. The "through the import endpoints" cases send the
 * file to the plan and import endpoints and need no browser. No BTR case maps to these.
 *
 * A rejection is shown by the 400 status, by the test's own IDs in the error lines of the
 * backend's log, and by the taxonomy staying as it was. The log is the plan (one line per
 * planned action) followed by one line per error; only the error lines are searched, for
 * whole IDs. The error wording is not asserted: it changes (openedx-core #892,
 * https://github.com/openedx/openedx-core/issues/892).
 *
 * Every case seeds its own taxonomy and deletes it in `finally`, although a rejection leaves
 * the taxonomy unchanged. Every case calls the plan and import endpoints, which only an
 * admin may call, so it takes the admin lock whether the taxonomy is shared or its own, and
 * a shared taxonomy would only save the seed and the delete. The wizard cases hold the lock
 * for the whole test through {@link competencyTaxonomyAdmin}; the endpoint cases take it
 * through {@link competencyAdminApi} for two calls, one for the case's work and one for the
 * delete. An own taxonomy keeps a
 * regression that lets one file through from changing the next case's starting point.
 * Every wizard run starts from a fresh page load, because choosing the same file again in
 * one page session leaves Continue doing nothing
 * (https://github.com/openedx/openedx-core/issues/827, TAG-005 in docs/findings.md).
 *
 * Accessibility: the Upload step with its error block is scanned once, inside the dialog
 * only. No other spec scans that state.
 *
 * Gated on `competencies`, which only `main` declares.
 */
test.describe(
  'Re-import rejected by the backend',
  { tag: ['@regression', '@studio', '@author', '@mfe-authoring', '@taxonomies', '@competencies'] },
  () => {
    // A test can wait for the cross-worker admin lock, which the wizard cases hold for the
    // whole test, and the teardown delete can be slow (TAG-007 in docs/findings.md).
    test.describe.configure({ timeout: TIMEOUTS.contentTest });

    const name = (variant: string): string =>
      runUniqueName(test.info(), `competency-id ${variant}`);

    /**
     * The file that renames Parent One (`COMP-1`) to `COMP-50` while its child `COMP-1A` still
     * names `COMP-1`, or `staleParentId` (another spelling of it), as its parent. `childFirst`
     * puts the child's row before the parents'.
     */
    const staleChildFile = (
      format: 'csv' | 'json',
      options: { readonly childFirst?: boolean; readonly staleParentId?: string } = {},
    ): TagsImportFile => {
      const rows = renameCompetencyIds(COMPETENCY_SETS.twoParents, {
        'COMP-1': { id: 'COMP-50' },
      }).map((row) =>
        row.id === 'COMP-1A' ? { ...row, parentId: options.staleParentId ?? 'COMP-1' } : row,
      );
      const child = rows.filter((row) => row.id === 'COMP-1A');
      const others = rows.filter((row) => row.id !== 'COMP-1A');
      return competencyImportFile(options.childFirst ? [...child, ...others] : rows, { format });
    };

    /**
     * The error lines of a rejection log: a title and a rule, the plan's action lines
     * (`#<n>: ...`), then the errors' own title and rule, then one line per error. The
     * errors are the non-empty lines after the first rule that follows the last action
     * line. A log with no action line, or no rule after the last one, gives none: a 400
     * without a plan (a parser error, say) is not the rejection any case expects, so the
     * case fails on having no error lines.
     */
    const errorLines = (log: string): string[] => {
      const lines = log.split('\n');
      const lastAction = lines.findLastIndex((line) => /^#\d+: /.test(line));
      if (lastAction === -1) return [];
      const rule = lines.findIndex((line, index) => index > lastAction && /^-+$/.test(line.trim()));
      return rule === -1 ? [] : lines.slice(rule + 1).filter((line) => line.trim() !== '');
    };

    /** Whether `line` holds `id` as a whole ID: no ID character directly before or after it. */
    const namesId = (line: string, id: string): boolean =>
      new RegExp(`(?<![\\w-])${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`).test(line);

    /** Asserts that `lines` holds at least one error line, and `ids` each in one of them. */
    function expectErrorsNaming(lines: readonly string[], ids: readonly string[]): void {
      expect(lines, 'error lines').not.toHaveLength(0);
      for (const id of ids) {
        expect(
          lines.some((line) => namesId(line, id)),
          `an error line names ${id}`,
        ).toBe(true);
      }
    }

    /**
     * The rejection log in an error response: the `error` field of the plan endpoint's JSON
     * object, or the import endpoint's JSON string. Any other body fails with the URL and a
     * preview of the body.
     */
    function logOf(error: ApiError): string {
      let parsed: unknown;
      try {
        parsed = JSON.parse(error.body);
      } catch {
        parsed = undefined;
      }
      if (typeof parsed === 'string') return parsed;
      if (typeof parsed === 'object' && parsed !== null && 'error' in parsed) {
        if (typeof parsed.error === 'string') return parsed.error;
      }
      throw new Error(
        `${error.url} answered with no rejection log in its body: ${nonJsonPreview(error.body)}`,
      );
    }

    /**
     * Asserts that `call` is rejected with HTTP 400 and that the error lines of the log in
     * the response name every one of `ids`. The plan endpoint answers a JSON object with the
     * log in `error`; the import endpoint answers the log as a JSON string. Returns the
     * error lines.
     */
    async function expectRejectedWith(
      call: Promise<void>,
      ids: readonly string[],
    ): Promise<string[]> {
      const error = await call.then(
        () => undefined,
        (caught: unknown) => caught,
      );
      if (!(error instanceof ApiError)) {
        throw new Error(`The call was not rejected with an ApiError: ${String(error)}`);
      }
      expect(error.status, 'response status').toBe(400);
      const lines = errorLines(logOf(error));
      expectErrorsNaming(lines, ids);
      return lines;
    }

    /** Asserts that both the plan and the import endpoint reject `file`, naming `ids`. */
    async function expectRejectedByEndpoints(
      request: APIRequestContext,
      config: AppConfig,
      taxonomyId: number,
      file: TagsImportFile,
      ids: readonly string[],
    ): Promise<void> {
      await expectRejectedWith(previewTagsImport(request, config, taxonomyId, file), ids);
      await expectRejectedWith(importTags(request, config, taxonomyId, file), ids);
    }

    /**
     * Offers `file` to the re-import wizard of taxonomy `taxonomyId` and asserts that the
     * backend rejects it: the plan answers 400, the Upload step shows an error block whose
     * error lines name every one of `ids`, and the Upload step's primary button is disabled.
     */
    async function expectRejectedInWizard(
      detail: TaxonomyAdmin['detail'],
      taxonomyId: number,
      file: TagsImportFile,
      ids: readonly string[],
    ): Promise<void> {
      const { wizard } = detail;
      await detail.goto(taxonomyId);
      await detail.openReimport();
      const plan = await wizard.chooseFileForPlan(taxonomyId, file);

      expect(plan.status(), 'plan response status').toBe(400);
      await expect(wizard.uploadError).toBeVisible();
      // textContent keeps the log's line breaks, which innerText would fold into spaces.
      expectErrorsNaming(errorLines((await wizard.uploadError.textContent()) ?? ''), ids);
      await expect(wizard.primaryButton).toBeDisabled();
    }

    test('shows an unknown previous_id as an error and blocks the plan', async ({
      config,
      competencyTaxonomyAdmin,
    }) => {
      const { detail, request, page } = competencyTaxonomyAdmin;
      const created: number[] = [];
      try {
        const { taxonomy, tags: before } = await seedCompetencyTaxonomy(request, config, created, {
          name: name('unknown-previous-id'),
          rows: COMPETENCY_SETS.oneToRename,
        });
        const file = competencyImportFile(
          [
            ...COMPETENCY_SETS.oneToRename,
            { id: 'COMP-B', value: 'Competency B', previousId: 'COMP-GHOST' },
          ],
          { format: 'csv' },
        );

        await expectRejectedInWizard(detail, taxonomy.id, file, ['COMP-GHOST']);
        await checkA11y(page, {
          label: 'studio-taxonomy-reimport-upload-error',
          include: TAXONOMY_SELECTORS.dialog,
        });

        // The import endpoint rejects the same file.
        await expectRejectedWith(importTags(request, config, taxonomy.id, file), ['COMP-GHOST']);
        expect(await readTagIds(request, config, taxonomy.id), 'taxonomy unchanged').toEqual(
          before,
        );
      } finally {
        await deleteTaxonomiesBestEffort(request, config, created);
      }
    });

    test('shows every error of a file in one block', async ({
      config,
      competencyTaxonomyAdmin,
    }) => {
      const { detail, request } = competencyTaxonomyAdmin;
      const created: number[] = [];
      try {
        const { taxonomy, tags: before } = await seedCompetencyTaxonomy(request, config, created, {
          name: name('all-errors'),
          rows: COMPETENCY_SETS.rotation,
        });
        // Two unknown previous IDs, and COMP-B claimed by two rows.
        const rows: CompetencyRow[] = [
          { id: 'COMP-D', value: 'Competency D', previousId: 'COMP-GHOST1' },
          { id: 'COMP-E', value: 'Competency E', previousId: 'COMP-GHOST2' },
          { id: 'COMP-B', value: 'Competency X', previousId: 'COMP-A' },
          { id: 'COMP-B', value: 'Competency Y' },
          { id: 'COMP-C', value: 'Competency Z' },
        ];

        await expectRejectedInWizard(
          detail,
          taxonomy.id,
          competencyImportFile(rows, { format: 'csv' }),
          ['COMP-GHOST1', 'COMP-GHOST2', 'COMP-B'],
        );
        expect(await readTagIds(request, config, taxonomy.id), 'taxonomy unchanged').toEqual(
          before,
        );
      } finally {
        await deleteTaxonomiesBestEffort(request, config, created);
      }
    });

    test("rejects a child that names its renamed parent's old ID in the wizard", async ({
      config,
      competencyTaxonomyAdmin,
    }) => {
      const { detail, request } = competencyTaxonomyAdmin;
      const created: number[] = [];
      try {
        const { taxonomy, tags: before } = await seedCompetencyTaxonomy(request, config, created, {
          name: name('child-old-parent-id'),
          rows: COMPETENCY_SETS.twoParents,
        });
        await expectRejectedInWizard(detail, taxonomy.id, staleChildFile('json'), [
          'COMP-50',
          'COMP-1',
        ]);
        expect(await readTagIds(request, config, taxonomy.id), 'taxonomy unchanged').toEqual(
          before,
        );
      } finally {
        await deleteTaxonomiesBestEffort(request, config, created);
      }
    });

    test.describe('through the import endpoints', () => {
      test('rejects a rename onto an ID a tag kept in the file still holds', async ({
        config,
        competencyAdminApi,
      }) => {
        const created: number[] = [];
        try {
          await competencyAdminApi.asAdmin(async (admin) => {
            const { taxonomy, tags: before } = await seedCompetencyTaxonomy(
              admin,
              config,
              created,
              {
                name: name('rename-onto-kept'),
                rows: COMPETENCY_SETS.pair,
              },
            );
            const rows: CompetencyRow[] = [
              { id: 'COMP-B', value: 'Competency X', previousId: 'COMP-A' },
              { id: 'COMP-B', value: 'Competency Y' },
            ];
            await expectRejectedByEndpoints(
              admin,
              config,
              taxonomy.id,
              competencyImportFile(rows, { format: 'csv' }),
              ['COMP-B'],
            );
            expect(await readTagIds(admin, config, taxonomy.id), 'taxonomy unchanged').toEqual(
              before,
            );
          });
        } finally {
          await competencyAdminApi.asAdmin((admin) =>
            deleteTaxonomiesBestEffort(admin, config, created),
          );
        }
      });

      test('rejects a rename onto an ID whose holder the same import keeps', async ({
        config,
        competencyAdminApi,
      }) => {
        const created: number[] = [];
        try {
          await competencyAdminApi.asAdmin(async (admin) => {
            const { taxonomy, tags: before } = await seedCompetencyTaxonomy(
              admin,
              config,
              created,
              {
                name: name('rename-onto-holder'),
                rows: COMPETENCY_SETS.freedId,
              },
            );
            const rows: CompetencyRow[] = [
              { id: 'COMP-Z', value: 'Competency X' },
              { id: 'COMP-Z', value: 'Competency Y', previousId: 'COMP-A' },
              { id: 'COMP-N1', value: 'Neutral Competency 1' },
            ];
            await expectRejectedByEndpoints(
              admin,
              config,
              taxonomy.id,
              competencyImportFile(rows, { format: 'csv' }),
              ['COMP-Z'],
            );
            expect(await readTagIds(admin, config, taxonomy.id), 'taxonomy unchanged').toEqual(
              before,
            );
          });
        } finally {
          await competencyAdminApi.asAdmin((admin) =>
            deleteTaxonomiesBestEffort(admin, config, created),
          );
        }
      });

      test('rejects a whole rename chain when its last ID is still held', async ({
        config,
        competencyAdminApi,
      }) => {
        const created: number[] = [];
        try {
          await competencyAdminApi.asAdmin(async (admin) => {
            const { taxonomy, tags: before } = await seedCompetencyTaxonomy(
              admin,
              config,
              created,
              {
                name: name('rename-chain'),
                rows: COMPETENCY_SETS.rotation,
              },
            );
            const rows: CompetencyRow[] = [
              { id: 'COMP-B', value: 'Competency X', previousId: 'COMP-A' },
              { id: 'COMP-C', value: 'Competency Y', previousId: 'COMP-B' },
              { id: 'COMP-C', value: 'Competency Z' },
            ];
            await expectRejectedByEndpoints(
              admin,
              config,
              taxonomy.id,
              competencyImportFile(rows, { format: 'csv' }),
              ['COMP-C'],
            );
            expect(await readTagIds(admin, config, taxonomy.id), 'taxonomy unchanged').toEqual(
              before,
            );
          });
        } finally {
          await competencyAdminApi.asAdmin((admin) =>
            deleteTaxonomiesBestEffort(admin, config, created),
          );
        }
      });

      test("rejects a child that names its renamed parent's old ID when its row comes first", async ({
        config,
        competencyAdminApi,
      }) => {
        const created: number[] = [];
        try {
          await competencyAdminApi.asAdmin(async (admin) => {
            const { taxonomy, tags: before } = await seedCompetencyTaxonomy(
              admin,
              config,
              created,
              {
                name: name('child-first'),
                rows: COMPETENCY_SETS.twoParents,
              },
            );
            await expectRejectedByEndpoints(
              admin,
              config,
              taxonomy.id,
              staleChildFile('csv', { childFirst: true }),
              ['COMP-50'],
            );
            expect(await readTagIds(admin, config, taxonomy.id), 'taxonomy unchanged').toEqual(
              before,
            );
          });
        } finally {
          await competencyAdminApi.asAdmin((admin) =>
            deleteTaxonomiesBestEffort(admin, config, created),
          );
        }
      });

      test("rejects a child that names its renamed parent's old ID on import without a plan", async ({
        config,
        competencyAdminApi,
      }) => {
        const created: number[] = [];
        try {
          await competencyAdminApi.asAdmin(async (admin) => {
            const { taxonomy, tags: before } = await seedCompetencyTaxonomy(
              admin,
              config,
              created,
              {
                name: name('child-no-plan'),
                rows: COMPETENCY_SETS.twoParents,
              },
            );
            await expectRejectedWith(
              importTags(admin, config, taxonomy.id, staleChildFile('json')),
              ['COMP-50'],
            );
            expect(await readTagIds(admin, config, taxonomy.id), 'taxonomy unchanged').toEqual(
              before,
            );
          });
        } finally {
          await competencyAdminApi.asAdmin((admin) =>
            deleteTaxonomiesBestEffort(admin, config, created),
          );
        }
      });

      test('rejects an exchange of parent IDs when a child names the old ID', async ({
        config,
        competencyAdminApi,
      }) => {
        const created: number[] = [];
        try {
          await competencyAdminApi.asAdmin(async (admin) => {
            const { taxonomy, tags: before } = await seedCompetencyTaxonomy(
              admin,
              config,
              created,
              {
                name: name('exchange-stale'),
                rows: COMPETENCY_SETS.twoParents,
              },
            );
            const exchange = renameCompetencyIds(COMPETENCY_SETS.twoParents, {
              'COMP-1': { id: 'COMP-3' },
              'COMP-3': { id: 'COMP-1' },
            });
            /**
             * The exchange with both children pointed at `parentId`. After the exchange that ID
             * belongs to the other parent, so the child of the other parent is valid and only
             * the child whose own parent had that ID names its parent's old ID.
             */
            const withChildrenUnder = (parentId: string): TagsImportFile =>
              competencyImportFile(
                exchange.map((row) => (row.parentId === undefined ? row : { ...row, parentId })),
                { format: 'csv' },
              );

            for (const parentId of ['COMP-1', 'COMP-3']) {
              const file = withChildrenUnder(parentId);
              for (const call of [
                () => previewTagsImport(admin, config, taxonomy.id, file),
                () => importTags(admin, config, taxonomy.id, file),
              ]) {
                const lines = await expectRejectedWith(call(), [parentId]);
                expect(
                  lines.filter((line) => namesId(line, parentId)),
                  'one error line, for the child whose parent held the ID',
                ).toHaveLength(1);
              }
            }
            expect(await readTagIds(admin, config, taxonomy.id), 'taxonomy unchanged').toEqual(
              before,
            );
          });
        } finally {
          await competencyAdminApi.asAdmin((admin) =>
            deleteTaxonomiesBestEffort(admin, config, created),
          );
        }
      });

      test('rejects one previous_id named by two rows', async ({ config, competencyAdminApi }) => {
        const created: number[] = [];
        try {
          await competencyAdminApi.asAdmin(async (admin) => {
            const { taxonomy, tags: before } = await seedCompetencyTaxonomy(
              admin,
              config,
              created,
              {
                name: name('previous-id-twice'),
                rows: COMPETENCY_SETS.oneToRename,
              },
            );
            const [, ...neutral] = COMPETENCY_SETS.oneToRename;
            const rows: CompetencyRow[] = [
              { id: 'COMP-B', value: 'Competency B', previousId: 'COMP-A' },
              { id: 'COMP-C', value: 'Competency C', previousId: 'COMP-A' },
              ...neutral,
            ];
            // The error names no ID, so only the rejection and the unchanged taxonomy are checked.
            await expectRejectedByEndpoints(
              admin,
              config,
              taxonomy.id,
              competencyImportFile(rows, { format: 'csv' }),
              [],
            );
            expect(await readTagIds(admin, config, taxonomy.id), 'taxonomy unchanged').toEqual(
              before,
            );
          });
        } finally {
          await competencyAdminApi.asAdmin((admin) =>
            deleteTaxonomiesBestEffort(admin, config, created),
          );
        }
      });

      test("rejects a child that names its renamed parent's old ID in another letter case", async ({
        config,
        competencyAdminApi,
      }) => {
        const created: number[] = [];
        try {
          await competencyAdminApi.asAdmin(async (admin) => {
            const { taxonomy, tags: before } = await seedCompetencyTaxonomy(
              admin,
              config,
              created,
              {
                name: name('child-other-case'),
                rows: COMPETENCY_SETS.twoParents,
              },
            );
            await expectRejectedByEndpoints(
              admin,
              config,
              taxonomy.id,
              staleChildFile('csv', { staleParentId: 'comp-1' }),
              ['COMP-50'],
            );
            expect(await readTagIds(admin, config, taxonomy.id), 'taxonomy unchanged').toEqual(
              before,
            );
          });
        } finally {
          await competencyAdminApi.asAdmin((admin) =>
            deleteTaxonomiesBestEffort(admin, config, created),
          );
        }
      });

      test("rejects every child that names its renamed parent's old ID", async ({
        config,
        competencyAdminApi,
      }) => {
        const created: number[] = [];
        try {
          await competencyAdminApi.asAdmin(async (admin) => {
            const { taxonomy, tags: before } = await seedCompetencyTaxonomy(
              admin,
              config,
              created,
              {
                name: name('every-child'),
                rows: COMPETENCY_SETS.parentWithTwoChildren,
              },
            );
            const rows: CompetencyRow[] = [
              { id: 'COMP-P2', value: 'Parent P', previousId: 'COMP-P' },
              { id: 'COMP-C1', value: 'Child C1', parentId: 'COMP-P' },
              { id: 'COMP-C2', value: 'Child C2', parentId: 'COMP-P' },
            ];
            const file = competencyImportFile(rows, { format: 'csv' });
            // One error per child row, each naming the parent's new ID.
            for (const call of [
              () => previewTagsImport(admin, config, taxonomy.id, file),
              () => importTags(admin, config, taxonomy.id, file),
            ]) {
              const lines = await expectRejectedWith(call(), ['COMP-P2']);
              expect(
                lines.filter((line) => namesId(line, 'COMP-P2')),
                'one error line per child',
              ).toHaveLength(2);
            }
            expect(await readTagIds(admin, config, taxonomy.id), 'taxonomy unchanged').toEqual(
              before,
            );
          });
        } finally {
          await competencyAdminApi.asAdmin((admin) =>
            deleteTaxonomiesBestEffort(admin, config, created),
          );
        }
      });

      test('rejects a parent cycle among existing tags', async ({ config, competencyAdminApi }) => {
        const created: number[] = [];
        try {
          await competencyAdminApi.asAdmin(async (admin) => {
            const { taxonomy, tags: before } = await seedCompetencyTaxonomy(
              admin,
              config,
              created,
              {
                name: name('parent-cycle'),
                rows: COMPETENCY_SETS.twoParents,
              },
            );
            const rows: CompetencyRow[] = [
              { id: 'COMP-1', value: 'Parent One', parentId: 'COMP-1A' },
              { id: 'COMP-1A', value: 'Child One', parentId: 'COMP-1' },
              { id: 'COMP-3', value: 'Parent Three' },
              { id: 'COMP-3A', value: 'Child Three', parentId: 'COMP-3' },
            ];
            await expectRejectedByEndpoints(
              admin,
              config,
              taxonomy.id,
              competencyImportFile(rows, { format: 'csv' }),
              ['COMP-1A'],
            );
            expect(await readTagIds(admin, config, taxonomy.id), 'taxonomy unchanged').toEqual(
              before,
            );
          });
        } finally {
          await competencyAdminApi.asAdmin((admin) =>
            deleteTaxonomiesBestEffort(admin, config, created),
          );
        }
      });

      test('rejects a child whose parent is not in the taxonomy or the file', async ({
        config,
        competencyAdminApi,
      }) => {
        const created: number[] = [];
        try {
          await competencyAdminApi.asAdmin(async (admin) => {
            const { taxonomy, tags: before } = await seedCompetencyTaxonomy(
              admin,
              config,
              created,
              {
                name: name('unknown-parent'),
                rows: COMPETENCY_SETS.twoParents,
              },
            );
            const rows: CompetencyRow[] = [
              ...COMPETENCY_SETS.twoParents,
              { id: 'COMP-9', value: 'Tag 9', parentId: 'COMP-100' },
            ];
            await expectRejectedByEndpoints(
              admin,
              config,
              taxonomy.id,
              competencyImportFile(rows, { format: 'csv' }),
              ['COMP-100'],
            );
            expect(await readTagIds(admin, config, taxonomy.id), 'taxonomy unchanged').toEqual(
              before,
            );
          });
        } finally {
          await competencyAdminApi.asAdmin((admin) =>
            deleteTaxonomiesBestEffort(admin, config, created),
          );
        }
      });

      /**
       * The `twoParents` set plus a chain of `levels` tags, `COMP-D1` (a root, "Depth 1")
       * down to `COMP-D<levels>`, each under the one before and listed after its parent.
       */
      const withDepthChain = (levels: number): CompetencyRow[] => [
        ...COMPETENCY_SETS.twoParents,
        ...Array.from({ length: levels }, (_, index): CompetencyRow => {
          const level = index + 1;
          return {
            id: `COMP-D${level}`,
            value: `Depth ${level}`,
            ...(level === 1 ? {} : { parentId: `COMP-D${level - 1}` }),
          };
        }),
      ];

      test('rejects a tree one level deeper than the limit and accepts one at the limit', async ({
        config,
        competencyAdminApi,
      }) => {
        const created: number[] = [];
        try {
          await competencyAdminApi.asAdmin(async (admin) => {
            const { taxonomy, tags: before } = await seedCompetencyTaxonomy(
              admin,
              config,
              created,
              {
                name: name('depth-limit'),
                rows: COMPETENCY_SETS.twoParents,
              },
            );

            // The backend allows six levels (TAXONOMY_MAX_DEPTH is 5, counted from 0), so a
            // seventh is one too many.
            await expectRejectedByEndpoints(
              admin,
              config,
              taxonomy.id,
              competencyImportFile(withDepthChain(7), { format: 'csv' }),
              ['COMP-D7'],
            );
            expect(await readTagIds(admin, config, taxonomy.id), 'taxonomy unchanged').toEqual(
              before,
            );

            await reimportThroughApi(
              admin,
              config,
              taxonomy.id,
              competencyImportFile(withDepthChain(6), { format: 'csv' }),
            );
            const after = await readTagIds(admin, config, taxonomy.id);
            expect(Object.keys(after)).toHaveLength(10);
            expect(after['Depth 6']?.parentValue).toBe('Depth 5');
            expect(after['Depth 1']?.parentValue).toBeNull();
            for (const value of Object.keys(before)) {
              expect(internalIdOf(after, value), `${value} keeps its database id`).toBe(
                internalIdOf(before, value),
              );
            }
          });
        } finally {
          await competencyAdminApi.asAdmin((admin) =>
            deleteTaxonomiesBestEffort(admin, config, created),
          );
        }
      });
    });
  },
);
