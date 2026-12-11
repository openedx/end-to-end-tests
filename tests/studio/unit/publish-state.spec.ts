import { buildSection, fetchXBlockOutline } from '../../../src/api';
import { TIMEOUTS } from '../../../src/config';
import { expect, test } from '../../../src/fixtures';

/**
 * A published unit's draft state on the unit page: a change made on the page
 * puts the unit back to draft (the page offers Publish and "Discard changes"),
 * and "Discard changes" restores the published version, on the server and on
 * the page.
 *
 * The UI drives; `xblock/outline` (`has_changes`, `display_name`) decides. The
 * page's reading is structural: whether the Publish and Discard controls are
 * offered, and the unit's own name in the title. No BTR case: this pins the
 * unit page's behaviour for the Redux-to-React-Query refactor
 * (`openedx/frontend-app-authoring#3400`).
 */
test.describe(
  'Studio unit draft state',
  { tag: ['@regression', '@studio', '@author', '@mfe-authoring'] },
  () => {
    test.describe.configure({ timeout: TIMEOUTS.contentTest });

    test('a change puts a published unit back to draft, and Discard changes restores it', async ({
      page,
      config,
      studioUnitPage,
      authoringCourse,
      studioAuthorSession,
    }) => {
      void studioAuthorSession;
      const section = await buildSection(
        page.request,
        config,
        authoringCourse.courseKey,
        `E2E unit-discard ${test.info().testId.slice(-6)}`,
        { subsections: [{ units: [{ blocks: ['html'] }] }], publish: true },
      );
      const unit = section.units[0]!;
      const outline = () => fetchXBlockOutline(page.request, config, unit.usageKey);
      expect((await outline()).has_changes).toBe(false);

      // Published and unchanged: nothing to publish or discard.
      await studioUnitPage.goto(unit.usageKey);
      await expect(studioUnitPage.header).toContainText(unit.displayName);
      await expect(studioUnitPage.publishButton).toHaveCount(0);
      await expect(studioUnitPage.discardChangesButton).toHaveCount(0);

      // A change on the page (a new name) makes a draft, and the page says so.
      const renamed = `${unit.displayName} draft`;
      await studioUnitPage.renameUnit(unit.usageKey, renamed);
      expect(await outline()).toMatchObject({ has_changes: true, display_name: renamed });
      await expect(studioUnitPage.publishButton).toBeVisible();
      await expect(studioUnitPage.discardChangesButton).toBeVisible();

      // Discarding it brings the published version back, there and here.
      const discarded = await studioUnitPage.discardChanges();
      expect(discarded.ok()).toBe(true);
      await expect
        .poll(async () => {
          const { has_changes, display_name } = await outline();
          return { has_changes, display_name };
        })
        .toEqual({ has_changes: false, display_name: unit.displayName });
      await expect(studioUnitPage.discardChangesButton).toHaveCount(0);
      await expect(studioUnitPage.publishButton).toHaveCount(0);
      await expect(studioUnitPage.header).toContainText(unit.displayName);
      await expect(studioUnitPage.header).not.toContainText(renamed);
    });
  },
);
