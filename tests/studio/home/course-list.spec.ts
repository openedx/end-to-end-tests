import {
  COURSE_NUMBER_PREFIX,
  createCourse,
  listStudioCourses,
  type StudioCourseList,
} from '../../../src/api';
import { expect, test as base } from '../../../src/fixtures';
import { StudioHomePage } from '../../../src/pages/studio/home/studio-home.page';

/**
 * Studio Home's course list as a client of its own data: a course created
 * behind the page's back shows once the list is asked for again (no reload),
 * the pagination pages through the list, and a sort, filter or search started
 * from page 2 starts again at page 1. Plus the Libraries tab.
 *
 * The UI drives; what the list asked the platform for is read from the list
 * request itself (its `page` parameter), and what the platform knows from the
 * same list API. No BTR case: these pin behaviour of the authoring MFE's
 * Studio Home for the Redux-to-React-Query refactor
 * (`openedx/frontend-app-authoring#3400`).
 */
const test = base.extend<{ pagedAdminHome: StudioHomePage }>({
  /**
   * Studio Home in the administrator's browser, whose list (every course on the
   * target) runs to more than one page for the suite's number prefix — the
   * worker author's own list never does (a fresh author owns two or three
   * courses, and a spec may not create more to make one).
   */
  pagedAdminHome: async ({ adminPage, config }, use) => {
    const listed = await listStudioCourses(adminPage.request, config, {
      search: COURSE_NUMBER_PREFIX,
    });
    // skip-kind: content
    test.skip(
      listed.numPages < 2,
      `The target lists ${listed.count} suite course(s) to the administrator: one page, nothing to page through.`,
    );
    await use(new StudioHomePage(adminPage, config));
  },
});

test.describe('Studio Home course list', { tag: ['@studio', '@author', '@mfe-authoring'] }, () => {
  test(
    'lists a course created behind its back once the list is sorted again',
    { tag: '@regression' },
    async ({
      page,
      config,
      studioHomePage,
      authoredCourse,
      lifecycleCourse,
      studioAuthorSession,
    }) => {
      void studioAuthorSession;
      void authoredCourse;
      // Author Studio API off the browser's own session — see course-lifecycle.spec.ts.
      const api = page.request;

      // Shown newest first, then by name: both queries have been answered once.
      await studioHomePage.gotoSettled();
      await studioHomePage.sortBy('newest');
      await studioHomePage.sortBy('az');
      expect(await studioHomePage.renderedCourseKeys()).not.toContain(lifecycleCourse.courseKey);

      // A course created elsewhere (a second tab, another author) while the page
      // is open. The one course this test creates: its appearance is the case.
      await createCourse(api, config, lifecycleCourse);
      // The list reads the course overview, which a task fills in after the
      // create: wait until the platform lists it, so the UI's reading is the
      // only thing left to judge.
      await expect
        .poll(async () =>
          (await newestFirst(api, config)).courses.map((course) => course.courseKey),
        )
        .toContain(lifecycleCourse.courseKey);

      // Back to "Newest", a sort the page has shown before, without a reload:
      // the list is fetched again and the new course leads it.
      const query = await studioHomePage.sortBy('newest');
      expect(query.get('order')).toBe('-created');
      await expect
        .poll(async () => (await studioHomePage.renderedCourseKeys()).at(0))
        .toBe(lifecycleCourse.courseKey);
      await expect(studioHomePage.courseCardLink(lifecycleCourse.courseKey)).toBeVisible();
    },
  );

  test(
    'pages through the list, and a sort, filter or search from page 2 starts again at page 1',
    { tag: '@regression' },
    async ({ pagedAdminHome: home, adminPage, config }) => {
      // Studio Home loads its list more than once as it mounts: let every load
      // land, then start from a list of the test's own asking (a broad search
      // for the suite's prefix), whose cards are the API's first page for it.
      await home.gotoSettled();
      const broad = COURSE_NUMBER_PREFIX.slice(0, -1);
      const searched = await home.search(broad);
      await expect
        .poll(async () => {
          const shown = await home.renderedCourseKeys();
          const listed = await listStudioCourses(adminPage.request, config, {
            search: broad,
            order: searched.get('order') ?? 'display_name',
          });
          return shown.join() === listed.courses.map((course) => course.courseKey).join();
        })
        .toBe(true);

      // From page 1 to page 2 and back to 1, three ways. Each leaves a list
      // that still runs to a second page, for the next round.
      const resets = [
        () => home.sortBy('za'),
        async () => {
          const query = await home.filterBy('active');
          await home.filterBy('all');
          return query;
        },
        () => home.search(COURSE_NUMBER_PREFIX),
      ];
      for (const reset of resets) {
        const before = await home.renderedCourseKeys();
        // "Next" asks for page 2, highlights it, and shows other courses.
        const next = await home.nextPage();
        expect(next.get('page')).toBe('2');
        await expect(home.activePageButton).toHaveText(next.get('page') ?? '');
        await expect
          .poll(async () => {
            const shown = await home.renderedCourseKeys();
            return shown.length > 0 && shown.every((key) => !before.includes(key));
          })
          .toBe(true);

        // The sort / filter / search is asked for from page 1 again.
        const query = await reset();
        expect(query.get('page')).toBe('1');
        await expect(home.courseCards.first()).toBeVisible();
        await expect(home.activePageButton).toHaveText(query.get('page') ?? '');
      }
    },
  );

  test(
    'the Libraries tab lists and finds the author’s library',
    { tag: ['@regression', '@content-libraries'] },
    async ({ studioHomePage, authoringLibrary, studioAuthorSession }) => {
      void studioAuthorSession;
      await studioHomePage.goto();
      await studioHomePage.openLibrariesTab();
      await studioHomePage.searchLibraries(authoringLibrary.title);
      await expect(studioHomePage.libraryCardLink(authoringLibrary.id)).toBeVisible();
    },
  );
});

function newestFirst(
  api: Parameters<typeof listStudioCourses>[0],
  config: Parameters<typeof listStudioCourses>[1],
): Promise<StudioCourseList> {
  return listStudioCourses(api, config, { order: '-created' });
}
