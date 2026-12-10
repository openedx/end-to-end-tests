import type { APIRequestContext } from '@playwright/test';

import {
  buildSection,
  createXBlock,
  fetchContainerChildren,
  updateXBlock,
  type Clipboard,
} from '../../../src/api';
import { TIMEOUTS, type AppConfig } from '../../../src/config';
import { expect, test } from '../../../src/fixtures';
import { UnitComponentMenu } from '../../../src/pages/studio/unit-component-menu.block';
import { knownGap } from '../../../src/reporting';

/**
 * Acting on a component through its own three-dot menu inside the unit page's
 * component iframe — the path the sidebar's menu duplicates
 * (`sidebar/unit-components.spec.ts` covers that one): Duplicate puts the copy
 * right below, Delete removes it, Move takes it to another unit and "Undo
 * move" brings it back, and a copy pastes into a different unit.
 *
 * The UI drives; the units' children (the container API, in order) decide.
 * The iframe's rendering of the test's own components (by usage key) is the
 * page's reading. Menu items are activated from the keyboard (`STUDIO-013`,
 * see `UnitComponentMenu`). No BTR case: these pin the unit page's behaviour
 * for the Redux-to-React-Query refactor (`openedx/frontend-app-authoring#3400`).
 *
 * Every case is held (`fixme`): depending on load order, Studio's generic
 * dropdown toggle swallows clicks on the menu, so its items do nothing
 * (`STUDIO-013`).
 */
const MENU_GAP = knownGap(
  'STUDIO-013: Studio’s generic dropdown toggle can swallow clicks on a component’s menu in the unit iframe, so its items intermittently do nothing',
);

test.describe(
  'Studio unit component menu',
  { tag: ['@regression', '@studio', '@author', '@mfe-authoring'] },
  () => {
    test.describe.configure({ timeout: TIMEOUTS.contentTest });

    test.fixme(
      'duplicates a component right below itself, and deletes the copy',
      { annotation: MENU_GAP },
      async ({ page, config, studioUnitPage, authoringCourse, studioAuthorSession }) => {
        void studioAuthorSession;
        const label = `E2E comp-menu ${test.info().testId.slice(-6)}`;
        const section = await buildSection(page.request, config, authoringCourse.courseKey, label, {
          subsections: [{ units: [{ blocks: [] }] }],
        });
        const unit = section.units[0]!;
        // Word clouds (a core block): a duplicated Text, Problem or Video opens
        // its editor over the page, which is not what is under test here.
        const [first, second] = [
          await createXBlock(page.request, config, {
            parentLocator: unit.usageKey,
            category: 'word_cloud',
            displayName: `${label} first`,
          }),
          await createXBlock(page.request, config, {
            parentLocator: unit.usageKey,
            category: 'word_cloud',
            displayName: `${label} second`,
          }),
        ];
        const menu = new UnitComponentMenu(page, config);
        await studioUnitPage.goto(unit.usageKey);

        // The copy lands between the original and the next component.
        const copy = await menu.duplicate(first);
        expect(await childKeys(page.request, config, unit.usageKey)).toEqual([first, copy, second]);
        await expect(studioUnitPage.component(copy)).toBeVisible();

        // Deleting the copy, once confirmed, leaves the unit as it was.
        const deleted = await menu.delete(copy);
        expect(deleted.ok()).toBe(true);
        await expect(menu.confirmDialog).toBeHidden();
        expect(await childKeys(page.request, config, unit.usageKey)).toEqual([first, second]);
        await expect(studioUnitPage.component(copy)).toBeHidden();
        await expect(studioUnitPage.component(first)).toBeVisible();
      },
    );

    test.fixme(
      'moves a component to another unit, undoes the move, and moves it again to a renamed unit',
      { annotation: MENU_GAP },
      async ({ page, config, studioUnitPage, authoringCourse, studioAuthorSession }) => {
        void studioAuthorSession;
        const section = await buildSection(
          page.request,
          config,
          authoringCourse.courseKey,
          `E2E comp-move ${test.info().testId.slice(-6)}`,
          { subsections: [{ units: [{ blocks: ['html', 'html'] }, { blocks: ['html'] }] }] },
        );
        const subsection = section.subsections[0]!;
        const [from, to] = section.units;
        const moved = from!.blocks[0]!;
        const where = async () => ({
          from: (await childKeys(page.request, config, from!.usageKey)).includes(moved.usageKey),
          to: (await childKeys(page.request, config, to!.usageKey)).includes(moved.usageKey),
        });
        const menu = new UnitComponentMenu(page, config);
        await studioUnitPage.goto(from!.usageKey);

        // Moved: the dialog closes, the page says so, and the component is gone
        // from this unit.
        const response = await menu.moveTo(moved.usageKey, [
          section.displayName,
          subsection.displayName,
          to!.displayName,
        ]);
        expect(response.ok()).toBe(true);
        await expect(menu.moveDialog).toBeHidden();
        await expect(menu.movedAlert).toBeVisible();
        expect(await where()).toEqual({ from: false, to: true });
        await expect(studioUnitPage.component(moved.usageKey)).toBeHidden();

        // "Undo move" puts it back.
        const undone = await menu.undoMove();
        expect(undone.ok()).toBe(true);
        expect(await where()).toEqual({ from: true, to: false });
        await expect(studioUnitPage.component(moved.usageKey)).toBeVisible();

        // The target is renamed elsewhere meanwhile. The move dialog, opened
        // again, walks the course as it is now: the unit is there by its new name.
        const renamed = `${to!.displayName} renamed`;
        await updateXBlock(page.request, config, to!.usageKey, {
          metadata: { display_name: renamed },
        });
        const again = await menu.moveTo(moved.usageKey, [
          section.displayName,
          subsection.displayName,
          renamed,
        ]);
        expect(again.ok()).toBe(true);
        expect(await where()).toEqual({ from: false, to: true });
      },
    );

    test.fixme(
      'copies a component and pastes it into another unit',
      { annotation: MENU_GAP },
      async ({ page, config, studioUnitPage, authoringCourse, studioAuthorSession }) => {
        void studioAuthorSession;
        const section = await buildSection(
          page.request,
          config,
          authoringCourse.courseKey,
          `E2E comp-paste ${test.info().testId.slice(-6)}`,
          { subsections: [{ units: [{ blocks: ['html'] }, { blocks: ['html'] }] }] },
        );
        const [source, target] = section.units;
        const copied = source!.blocks[0]!;
        const menu = new UnitComponentMenu(page, config);
        await studioUnitPage.goto(source!.usageKey);

        const staged = await menu.copy(copied.usageKey);
        expect(staged.ok()).toBe(true);
        expect(((await staged.json()) as Clipboard).source_usage_key).toBe(copied.usageKey);

        // In the other unit (reached inside the app), the page offers the
        // clipboard's component, and pasting it adds a copy after what was there.
        await studioUnitPage.openUnitTab(target!.usageKey);
        await studioUnitPage.pasteComponent();
        const children = await childKeys(page.request, config, target!.usageKey);
        expect(children).toHaveLength(2);
        expect(children[0]).toBe(target!.blocks[0]!.usageKey);
        await expect(studioUnitPage.component(children[1]!)).toBeVisible();
        expect(await childKeys(page.request, config, source!.usageKey)).toEqual([copied.usageKey]);
      },
    );
  },
);

/** A unit's component usage keys, in the unit's order. */
async function childKeys(
  request: APIRequestContext,
  config: AppConfig,
  unitKey: string,
): Promise<string[]> {
  return (await fetchContainerChildren(request, config, unitKey)).map((child) => child.block_id);
}
