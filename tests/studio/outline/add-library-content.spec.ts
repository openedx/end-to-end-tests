import { TIMEOUTS, STUDIO_SIDEBAR_SELECTORS as S } from '../../../src/config';
import { expect, test } from '../../../src/fixtures';

/**
 * The outline's own "Use … from library" buttons, beside each level's "New …":
 * at the end of the course (a section), of a section card (a subsection) and of
 * a subsection card (a unit). With v2 libraries on, each is offered and starts
 * an add flow for its own container: the Add sidebar opens on Add Existing, and
 * the "Adding a new …" placeholder shows in that container and nowhere else.
 * (The Add sidebar itself, and adding a library unit from it, are
 * `tests/studio/sidebar/add-sidebar.spec.ts`.)
 *
 * Nothing is added: the flows are opened, not completed, in a section of the
 * test's own. Gated on `content-libraries` (the buttons) and `studio-sidebar`
 * (the surface they open). No BTR case covers the buttons (the Redux-removal
 * test plan, section 6), so no `test_id`.
 */
test.describe(
  'Course outline — use library content',
  {
    tag: [
      '@regression',
      '@studio',
      '@author',
      '@mfe-authoring',
      '@content-libraries',
      '@studio-sidebar',
    ],
  },
  () => {
    test.describe.configure({ timeout: TIMEOUTS.contentTest });

    test('offers it for a section, a subsection and a unit, each in its own container', async ({
      ownSection,
      authoringSidebar,
      studioCourseOutlinePage,
      studioAuthorSession,
    }) => {
      void studioAuthorSession;
      const outline = studioCourseOutlinePage;
      // The fixture's default shape: one subsection.
      const subsection = ownSection.subsections[0]!;
      await outline.goto(ownSection.courseKey);
      const sectionCard = outline.sectionTitled(ownSection.displayName);
      await outline.expand(sectionCard, 'section');
      const subsectionCard = outline.subsectionTitled(subsection.displayName);
      await outline.expand(subsectionCard, 'subsection');

      const levels = [
        { level: 'section', parent: undefined },
        { level: 'subsection', parent: sectionCard },
        { level: 'unit', parent: subsectionCard },
      ] as const;
      for (const { level, parent } of levels) {
        // "New …" and "Use … from library", side by side.
        await expect(outline.ownAddButtons(level, parent), level).toHaveCount(2);

        // The library one opens the Add sidebar on Add Existing, with the
        // placeholder in this container only.
        expect(await outline.openUseLibraryContent(level, parent), level).toBe('sidebar');
        await expect(authoringSidebar.tab(S.outlineAddTab('addExisting')), level).toHaveAttribute(
          'aria-selected',
          'true',
        );
        await expect(outline.ownAddPlaceholder(level, parent), level).toBeVisible();
        await expect(outline.addPlaceholders, level).toHaveCount(1);
      }
    });
  },
);
