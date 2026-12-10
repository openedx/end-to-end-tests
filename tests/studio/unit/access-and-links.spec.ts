import type { APIRequestContext } from '@playwright/test';

import {
  buildSection,
  createContentGroups,
  fetchContainerChildren,
  fetchXBlockOutline,
  importLibraryContent,
  type AuthoredUnit,
  type GroupConfiguration,
} from '../../../src/api';
import { TIMEOUTS, type AppConfig } from '../../../src/config';
import { expect, test } from '../../../src/fixtures';
import { issue, knownGap } from '../../../src/reporting';
import { UnitComponentMenu } from '../../../src/pages/studio/unit-component-menu.block';

/**
 * Who may see a component or a unit, and a component's tie to its library,
 * changed from the unit page: "Manage Access" in a component's menu (the MFE's
 * access dialog), the unit's own access restriction on the Info sidebar's
 * Settings tab, and "Unlink from Library".
 *
 * The UI drives; `group_access` (`xblock/outline`) and the component's
 * `upstream_link` (the container API) decide. The page's reading is the
 * test's own data: the group's name in the status bar, a group's checkbox by
 * id. Groups are a content-group configuration of the test's own course. No BTR
 * case: these pin the unit page's behaviour for the Redux-to-React-Query
 * refactor (`openedx/frontend-app-authoring#3400`).
 *
 * The cases that go through the component's menu are held (`fixme`): depending
 * on load order, Studio's generic dropdown toggle swallows clicks on that menu,
 * so its items do nothing (`STUDIO-013`).
 */
const MENU_GAP = knownGap(
  'STUDIO-013: Studio’s generic dropdown toggle can swallow clicks on a component’s menu in the unit iframe, so its items intermittently do nothing',
);

test.describe(
  'Studio unit access and library links',
  { tag: ['@regression', '@studio', '@author', '@mfe-authoring'] },
  () => {
    test.describe.configure({ timeout: TIMEOUTS.contentTest });

    test.fixme(
      'restricts a component to a content group from its menu',
      { annotation: MENU_GAP },
      async ({ page, config, studioUnitPage, authoringCourse, studioAuthorSession }) => {
        void studioAuthorSession;
        const { unit, component, groups } = await componentWithGroups(
          page.request,
          config,
          authoringCourse.courseKey,
          `E2E comp-access ${test.info().testId.slice(-6)}`,
        );
        const groupA = groups.groups[0]!;
        const menu = new UnitComponentMenu(page, config);
        await studioUnitPage.goto(unit.usageKey);

        await menu.openAccess(component);
        const saved = await menu.restrictAccess(component, groups.name, groupA.id);
        expect(saved.ok()).toBe(true);
        await expect(menu.accessDialog).toBeHidden();
        expect((await fetchXBlockOutline(page.request, config, component)).group_access).toEqual({
          [String(groups.id)]: [groupA.id],
        });
      },
    );

    // Gated on `component-access-reopen`: on `master` the dialog opened again
    // shows no restriction (`STUDIO-014`), so `main` leaves it undeclared.
    test.fixme(
      'after a component’s access changes, the dialog opened again starts from the change',
      {
        tag: '@component-access-reopen',
        annotation: [
          issue('https://github.com/openedx/frontend-app-authoring/issues/3407'),
          MENU_GAP,
        ],
      },
      async ({ page, config, studioUnitPage, authoringCourse, studioAuthorSession }) => {
        void studioAuthorSession;
        const { unit, component, groups } = await componentWithGroups(
          page.request,
          config,
          authoringCourse.courseKey,
          `E2E comp-access2 ${test.info().testId.slice(-6)}`,
        );
        const [groupA, groupB] = groups.groups;
        const menu = new UnitComponentMenu(page, config);
        await studioUnitPage.goto(unit.usageKey);
        await expect(studioUnitPage.header).toHaveText(unit.displayName);

        await menu.openAccess(component);
        await menu.restrictAccess(component, groups.name, groupA!.id);
        await expect(menu.accessDialog).toBeHidden();

        // The page is still this unit's, and the dialog, opened again, starts
        // from the restriction just saved.
        await expect(studioUnitPage.header).toHaveText(unit.displayName);
        await menu.openAccess(component);
        await expect(menu.accessGroupCheckbox(groupA!.id)).toBeChecked();
        await expect(menu.accessGroupCheckbox(groupB!.id)).not.toBeChecked();
      },
    );

    test(
      'restricts the unit to a content group from the Settings tab, and the status bar follows',
      { tag: '@studio-sidebar' },
      async ({ page, config, studioUnitPage, authoringCourse, studioAuthorSession }) => {
        void studioAuthorSession;
        const label = `E2E unit-access ${test.info().testId.slice(-6)}`;
        const groups = await createContentGroups(
          page.request,
          config,
          authoringCourse.courseKey,
          [`${label} A`, `${label} B`],
          `${label} groups`,
        );
        const groupA = groups.groups[0]!;
        const section = await buildSection(page.request, config, authoringCourse.courseKey, label, {
          subsections: [{ units: [{ blocks: ['html'] }] }],
        });
        const unit = section.units[0]!;
        await studioUnitPage.goto(unit.usageKey);
        await expect(studioUnitPage.statusBar).not.toContainText(groupA.name);

        const saved = await studioUnitPage.restrictUnitAccess(
          unit.usageKey,
          groups.name,
          groupA.id,
        );
        expect(saved.ok()).toBe(true);
        expect(
          (await fetchXBlockOutline(page.request, config, unit.usageKey)).group_access,
        ).toEqual({ [String(groups.id)]: [groupA.id] });
        // The status bar names the one group the unit is now restricted to.
        await expect(studioUnitPage.statusBar).toContainText(groupA.name);
      },
    );

    test.fixme(
      'unlinks a library component from its menu',
      { tag: '@content-libraries', annotation: MENU_GAP },
      async ({
        page,
        config,
        studioUnitPage,
        studioAuthorSession,
        resyncStudioAuthor,
        seededLibrary,
        contentCourse,
      }) => {
        void studioAuthorSession;
        const { text } = seededLibrary.blocks;
        // The fixture seeded the library on `page.request`; re-sync before any
        // course-side legacy write (CONVENTIONS.md, "Library round trips").
        await resyncStudioAuthor();
        const section = await buildSection(
          page.request,
          config,
          contentCourse.courseKey,
          `E2E comp-unlink ${test.info().testId.slice(-6)}`,
          { subsections: [{ units: [{ blocks: [] }] }] },
        );
        const unit = section.units[0]!;
        const imported = await importLibraryContent(page.request, config, {
          parentLocator: unit.usageKey,
          category: 'html',
          libraryContentKey: text.id,
        });
        const link = async () =>
          (await fetchContainerChildren(page.request, config, unit.usageKey)).find(
            (child) => child.block_id === imported.locator,
          )?.upstream_link?.upstream_ref ?? null;
        expect(await link()).toBe(text.id);

        const menu = new UnitComponentMenu(page, config);
        await studioUnitPage.goto(unit.usageKey);
        const unlinked = await menu.unlink(imported.locator);
        expect(unlinked.ok()).toBe(true);
        await expect(menu.confirmDialog).toBeHidden();
        await expect.poll(link).toBeNull();
        // The component stays, now the course's own.
        await expect(studioUnitPage.component(imported.locator)).toBeVisible();
        await expect(menu.confirmDialog).toBeHidden();
      },
    );
  },
);

/**
 * A content-group configuration of two groups in `courseKey`, and a fresh unit
 * of two text components (the first is the one the case restricts).
 */
async function componentWithGroups(
  request: APIRequestContext,
  config: AppConfig,
  courseKey: string,
  label: string,
): Promise<{
  readonly unit: AuthoredUnit;
  readonly component: string;
  readonly groups: GroupConfiguration;
}> {
  const groups = await createContentGroups(
    request,
    config,
    courseKey,
    [`${label} A`, `${label} B`],
    `${label} groups`,
  );
  const section = await buildSection(request, config, courseKey, label, {
    subsections: [{ units: [{ blocks: ['html', 'html'] }] }],
  });
  const unit = section.units[0]!;
  return { unit, component: unit.blocks[0]!.usageKey, groups };
}
