import { checkA11y } from '../../../src/a11y';
import { expect, test, type CourseSearchCourses } from '../../../src/fixtures';
import type { CompetencyTree } from '../../../src/fixtures';
import type { CourseSearchBlock } from '../../../src/pages/studio/taxonomies/course-search.block';
import { COMPETENCY, coursesStartingOn } from '../../../src/steps';

/**
 * The course search pane on the Competency Management page
 * (`/taxonomy/<id>/competencies`) and its start-date filter: a range picked on the
 * calendar is sent as the start of its first local day and the end of its last, as ISO
 * datetimes with the browser's UTC offset, so a course is found on the day Studio shows
 * for it (openedx-core #834 and the UI part of #842; frontend-app-authoring #3278 and
 * openedx-platform #39163). No BTR case maps to these.
 *
 * Each test runs in one browser time zone, opens the page as the worker author, selects
 * a competency so the pane appears, narrows the list to the worker's own four courses
 * ({@link courseSearchCourses}, started on days that differ between zones) and picks a
 * day. The expected courses are derived from the starts read back over the API by
 * {@link coursesStartingOn}, never typed by hand; the exact bounds the page sent are
 * asserted as well. The API contract of the filter (a date without an offset is refused
 * and so on) is not covered here.
 *
 * One more test scans the open pane, with the calendar closed, for accessibility.
 */
test.describe(
  'Course search start-date filter',
  { tag: ['@regression', '@studio', '@author', '@mfe-authoring', '@taxonomies', '@competencies'] },
  () => {
    test.describe('in Asia/Tbilisi', () => {
      test.use({ timezoneId: 'Asia/Tbilisi' });

      test('lists the courses starting on 1 February there, one of which starts on 31 January in UTC', async ({
        competencyTree,
        courseSearch,
        courseSearchCourses,
      }) => {
        const courses = requiredCourses(courseSearchCourses);
        const { year } = courses;

        const url = await pickSingleDay(competencyTree, courseSearch, courses, 2, 1);

        expect(boundsOf(url), 'Asia/Tbilisi, 1 February: bounds sent').toEqual({
          after: `${year}-02-01T00:00:00.000+04:00`,
          before: `${year}-02-01T23:59:59.999+04:00`,
        });
        await expect
          .poll(() => listedTitles(courseSearch), {
            message: `courses listed from ${year}-02-01 in Asia/Tbilisi`,
          })
          .toEqual(expectedTitles(courses, 'Asia/Tbilisi', `${year}-02-01`, `${year}-02-01`));
      });

      test('lists only the course starting on 31 January there', async ({
        competencyTree,
        courseSearch,
        courseSearchCourses,
      }) => {
        const courses = requiredCourses(courseSearchCourses);
        const { year } = courses;

        const url = await pickSingleDay(competencyTree, courseSearch, courses, 1, 31);

        expect(boundsOf(url), 'Asia/Tbilisi, 31 January: bounds sent').toEqual({
          after: `${year}-01-31T00:00:00.000+04:00`,
          before: `${year}-01-31T23:59:59.999+04:00`,
        });
        await expect
          .poll(() => listedTitles(courseSearch), {
            message: `courses listed from ${year}-01-31 in Asia/Tbilisi`,
          })
          .toEqual(expectedTitles(courses, 'Asia/Tbilisi', `${year}-01-31`, `${year}-01-31`));
      });

      test('bounds the list from below only after the first click of a range', async ({
        competencyTree,
        courseSearch,
        courseSearchCourses,
      }) => {
        const courses = requiredCourses(courseSearchCourses);
        const { year } = courses;
        await openPane(competencyTree, courseSearch, courses);
        await courseSearch.openCalendar();
        await courseSearch.gotoMonth(year, 1);

        const url = await courseSearch.pickDay(31);

        expect(boundsOf(url), 'Asia/Tbilisi, from 31 January: bounds sent').toEqual({
          after: `${year}-01-31T00:00:00.000+04:00`,
          before: null,
        });
        await expect
          .poll(() => listedTitles(courseSearch), {
            message: `courses listed from ${year}-01-31 in Asia/Tbilisi`,
          })
          .toEqual(expectedTitles(courses, 'Asia/Tbilisi', `${year}-01-31`));
      });

      test('lists every course again once the dates are cleared', async ({
        competencyTree,
        courseSearch,
        courseSearchCourses,
      }) => {
        const courses = requiredCourses(courseSearchCourses);
        const { year } = courses;
        await pickSingleDay(competencyTree, courseSearch, courses, 2, 1);
        await expect
          .poll(() => listedTitles(courseSearch), {
            message: `courses listed from ${year}-02-01 in Asia/Tbilisi, before clearing`,
          })
          .toEqual(expectedTitles(courses, 'Asia/Tbilisi', `${year}-02-01`, `${year}-02-01`));
        await expect(
          courseSearch.clearDatesButton,
          'Clear dates after picking 1 February',
        ).toHaveCount(1);

        // No response to wait for: the list without dates was asked for earlier in this
        // page load, so the query cache serves it.
        await courseSearch.clearDates();

        // Every course starts on or after 31 January there, the earliest local day of the four.
        await expect
          .poll(() => listedTitles(courseSearch), {
            message: 'courses listed after clearing the dates in Asia/Tbilisi',
          })
          .toEqual(expectedTitles(courses, 'Asia/Tbilisi', `${year}-01-31`));
        await expect(courseSearch.clearDatesButton, 'Clear dates after clearing').toHaveCount(0);
      });
    });

    test.describe('in America/New_York', () => {
      test.use({ timezoneId: 'America/New_York' });

      test('lists the courses starting on 31 January there, one of which starts on 1 February in UTC', async ({
        competencyTree,
        courseSearch,
        courseSearchCourses,
      }) => {
        const courses = requiredCourses(courseSearchCourses);
        const { year } = courses;

        const url = await pickSingleDay(competencyTree, courseSearch, courses, 1, 31);

        expect(boundsOf(url), 'America/New_York, 31 January: bounds sent').toEqual({
          after: `${year}-01-31T00:00:00.000-05:00`,
          before: `${year}-01-31T23:59:59.999-05:00`,
        });
        await expect
          .poll(() => listedTitles(courseSearch), {
            message: `courses listed from ${year}-01-31 in America/New_York`,
          })
          .toEqual(expectedTitles(courses, 'America/New_York', `${year}-01-31`, `${year}-01-31`));
      });

      test('lists the course starting at local midnight on 1 February, and none of 31 January', async ({
        competencyTree,
        courseSearch,
        courseSearchCourses,
      }) => {
        const courses = requiredCourses(courseSearchCourses);
        const { year } = courses;

        const url = await pickSingleDay(competencyTree, courseSearch, courses, 2, 1);

        expect(boundsOf(url), 'America/New_York, 1 February: bounds sent').toEqual({
          after: `${year}-02-01T00:00:00.000-05:00`,
          before: `${year}-02-01T23:59:59.999-05:00`,
        });
        await expect
          .poll(() => listedTitles(courseSearch), {
            message: `courses listed from ${year}-02-01 in America/New_York`,
          })
          .toEqual(expectedTitles(courses, 'America/New_York', `${year}-02-01`, `${year}-02-01`));
      });

      test('takes the upper bound from the second day of a range', async ({
        competencyTree,
        courseSearch,
        courseSearchCourses,
      }) => {
        const courses = requiredCourses(courseSearchCourses);
        const { year } = courses;
        await openPane(competencyTree, courseSearch, courses);
        await courseSearch.openCalendar();
        await courseSearch.gotoMonth(year, 1);
        await courseSearch.pickDay(31);
        await courseSearch.gotoMonth(year, 2);

        const url = await courseSearch.pickRangeEnd(1);

        expect(boundsOf(url), 'America/New_York, 31 January to 1 February: bounds sent').toEqual({
          after: `${year}-01-31T00:00:00.000-05:00`,
          before: `${year}-02-01T23:59:59.999-05:00`,
        });
        await expect
          .poll(() => listedTitles(courseSearch), {
            message: `courses listed from ${year}-01-31 in America/New_York`,
          })
          .toEqual(expectedTitles(courses, 'America/New_York', `${year}-01-31`, `${year}-02-01`));
      });
    });

    // No `test.use`: the suite's default browser time zone is UTC.
    test.describe('in UTC', () => {
      test('lists the courses starting on 31 January, with the offset +00:00', async ({
        competencyTree,
        courseSearch,
        courseSearchCourses,
      }) => {
        const courses = requiredCourses(courseSearchCourses);
        const { year } = courses;

        const url = await pickSingleDay(competencyTree, courseSearch, courses, 1, 31);

        expect(boundsOf(url), 'UTC, 31 January: bounds sent').toEqual({
          after: `${year}-01-31T00:00:00.000+00:00`,
          before: `${year}-01-31T23:59:59.999+00:00`,
        });
        await expect
          .poll(() => listedTitles(courseSearch), {
            message: `courses listed from ${year}-01-31 in UTC`,
          })
          .toEqual(expectedTitles(courses, 'UTC', `${year}-01-31`, `${year}-01-31`));
      });
    });

    test('passes the accessibility scan with the pane open and the calendar closed', async ({
      page,
      competencyTree,
      courseSearch,
      courseSearchCourses,
    }) => {
      const courses = requiredCourses(courseSearchCourses);
      const { year } = courses;
      await openPane(competencyTree, courseSearch, courses);
      // Scan the populated pane, not the spinner: all four courses are listed.
      await expect
        .poll(() => listedTitles(courseSearch), { message: 'courses listed before the scan' })
        .toEqual(expectedTitles(courses, 'UTC', `${year}-01-31`));

      // `TAG-004`: the page's breadcrumb (`ol.list-inline`) is the same markup as
      // the taxonomy page's. Baselined on this scan only.
      await checkA11y(page, {
        label: 'studio-competency-course-search',
        additionalBaseline: ['list'],
      });
    });
  },
);

/** The worker's courses; the fixture is `undefined` only where the capability gate skips the test. */
function requiredCourses(courses: CourseSearchCourses | undefined): CourseSearchCourses {
  if (courses === undefined) throw new Error('The worker has no course-search courses.');
  return courses;
}

/**
 * Opens the page, selects a competency so the pane appears, and narrows the list to the
 * worker's courses. The search comes before the dates, so its debounced request cannot
 * arrive after theirs.
 */
async function openPane(
  { competency, taxonomy }: CompetencyTree,
  courseSearch: CourseSearchBlock,
  courses: CourseSearchCourses,
): Promise<void> {
  await competency.goto(taxonomy.id);
  await competency.clickNodeAt(competency.node(COMPETENCY.communication.value), 'center');
  await courseSearch.search(courses.searchTerm);
}

/**
 * Opens the pane and picks the single day `day` of `month` of the courses' year on the calendar. Returns
 * the URL of the list request that carries both bounds.
 */
async function pickSingleDay(
  competencyTree: CompetencyTree,
  courseSearch: CourseSearchBlock,
  courses: CourseSearchCourses,
  month: number,
  day: number,
): Promise<URL> {
  await openPane(competencyTree, courseSearch, courses);
  await courseSearch.openCalendar();
  await courseSearch.gotoMonth(courses.year, month);
  return courseSearch.pickSingleDay(day);
}

/** The bounds the page sent; `null` means the parameter was not sent. */
function boundsOf(url: URL): { after: string | null; before: string | null } {
  return {
    after: url.searchParams.get('start_date_on_or_after'),
    before: url.searchParams.get('start_date_on_or_before'),
  };
}

/** The names the list shows now, sorted; the list shows a spinner between requests. */
async function listedTitles(courseSearch: CourseSearchBlock): Promise<string[]> {
  return (await courseSearch.titles.allTextContents()).sort();
}

/**
 * The names of the courses that start on the local days `fromDay` to `toDay` in `timeZone`
 * (no end without `toDay`), sorted.
 */
function expectedTitles(
  { A, B, C, F }: CourseSearchCourses,
  timeZone: string,
  fromDay: string,
  toDay?: string,
): string[] {
  return coursesStartingOn([A, B, C, F], timeZone, fromDay, toDay)
    .map((course) => course.displayName)
    .sort();
}
