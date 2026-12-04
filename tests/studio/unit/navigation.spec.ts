import { authorHtml, buildSection, fetchXBlockOutline } from '../../../src/api';
import { TIMEOUTS } from '../../../src/config';
import { expect, test } from '../../../src/fixtures';

/**
 * Moving around the unit page and naming the unit: the unit tabs switch units,
 * a rename from the title reaches the title and the tab, and a
 * component added behind the page's back shows once the author leaves the unit
 * and comes back inside the app.
 *
 * The UI drives; the unit's name is read back from `xblock/outline`. What is on
 * screen is the test's own data (unit and component names, usage keys), never
 * platform copy. Structure is built per test in a fresh course, so the
 * subsection's units are exactly the test's. No BTR case: these pin the unit
 * page's behaviour for the Redux-to-React-Query refactor
 * (`openedx/frontend-app-authoring#3400`).
 */
test.describe(
  'Studio unit page navigation',
  { tag: ['@regression', '@studio', '@author', '@mfe-authoring'] },
  () => {
    test.describe.configure({ timeout: TIMEOUTS.contentTest });

    test('the unit tabs switch units', async ({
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
        `E2E unit-tabs ${test.info().testId.slice(-6)}`,
        {
          subsections: [
            { units: [{ blocks: ['html'] }, { blocks: ['html'] }, { blocks: ['html'] }] },
          ],
        },
      );
      const units = section.units;
      await studioUnitPage.goto(units[0]!.usageKey);
      await expect(studioUnitPage.header).toContainText(units[0]!.displayName);

      // Last, middle, first: each tab shows its own unit, title and components.
      for (const unit of [units[2]!, units[1]!, units[0]!]) {
        await studioUnitPage.openUnitTab(unit.usageKey);
        await expect(studioUnitPage.header).toContainText(unit.displayName);
        await expect(studioUnitPage.component(unit.blocks[0]!.usageKey)).toBeVisible();
        for (const other of units.filter((u) => u !== unit)) {
          await expect(studioUnitPage.component(other.blocks[0]!.usageKey)).toHaveCount(0);
        }
      }
    });

    test('renaming the unit from its title updates the title and the tab', async ({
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
        `E2E unit-rename ${test.info().testId.slice(-6)}`,
        { subsections: [{ units: [{ blocks: ['html'] }, { blocks: ['html'] }] }] },
      );
      const unit = section.units[0]!;
      await studioUnitPage.goto(unit.usageKey);
      await expect(studioUnitPage.unitTab(unit.usageKey)).toHaveAttribute(
        'title',
        unit.displayName,
      );

      const renamed = `${unit.displayName} renamed`;
      const saved = await studioUnitPage.renameUnit(unit.usageKey, renamed);
      expect(saved.ok()).toBe(true);
      expect((await fetchXBlockOutline(page.request, config, unit.usageKey)).display_name).toBe(
        renamed,
      );

      // Every place the page names the unit follows, without a reload: the
      // title, the unit's tab and the document title. (The breadcrumb trail
      // stops at the subsection on this page, so it does not name the unit.)
      await expect(studioUnitPage.header).toContainText(renamed);
      await expect(studioUnitPage.unitTab(unit.usageKey)).toHaveAttribute('title', renamed);
      await expect(page).toHaveTitle(new RegExp(renamed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    });

    test(
      'a component added behind its back shows after leaving the unit and coming back',
      { tag: '@studio-sidebar' },
      async ({
        page,
        config,
        studioUnitPage,
        authoringSidebar,
        authoringCourse,
        studioAuthorSession,
      }) => {
        void studioAuthorSession;
        const section = await buildSection(
          page.request,
          config,
          authoringCourse.courseKey,
          `E2E unit-stale ${test.info().testId.slice(-6)}`,
          { subsections: [{ units: [{ blocks: ['html'] }, { blocks: ['html'] }] }] },
        );
        const [unit, sibling] = section.units;
        await studioUnitPage.goto(unit!.usageKey);
        // The sidebar's content summary counts the unit's components.
        await expect.poll(() => authoringSidebar.contentSummaryCount('html')).toBe(1);

        // A second text component, added elsewhere (a second tab) while the
        // unit is open.
        const name = `${unit!.displayName} added`;
        const added = await authorHtml(
          page.request,
          config,
          unit!.usageKey,
          name,
          `<p>${name}</p>`,
        );

        // To the sibling unit and back, through the tabs.
        await studioUnitPage.openUnitTab(sibling!.usageKey);
        await expect(studioUnitPage.header).toContainText(sibling!.displayName);
        await studioUnitPage.openUnitTab(unit!.usageKey);
        await expect(studioUnitPage.header).toContainText(unit!.displayName);

        // Both the components and the page's own count of them are current.
        await expect(studioUnitPage.component(added)).toBeVisible();
        await expect.poll(() => authoringSidebar.contentSummaryCount('html')).toBe(2);
      },
    );
  },
);
