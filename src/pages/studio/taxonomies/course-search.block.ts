import type { Locator, Page, Response } from '@playwright/test';

import { COURSE_SEARCH_SELECTORS, TIMEOUTS } from '../../../config';
import { STUDIO_COURSES_PATH } from '../../../api';

/** Whether a response is the pane's course list, not the `page_size=1` count request. */
function isCourseList(response: Response): boolean {
  const url = new URL(response.url());
  return (
    response.request().method() === 'GET' &&
    url.pathname.endsWith(STUDIO_COURSES_PATH) &&
    url.searchParams.get('page_size') !== '1'
  );
}

/**
 * The course search pane beside the Competency Management tree, which the page draws once
 * a competency is selected: a search box, a start-date range calendar and the list of
 * courses. Selecting the competency is the page object's action
 * (`CompetencyManagementPage.clickNodeAt`).
 *
 * The pane asks `GET /api/contentstore/v2/home/courses` for every change: the search term
 * (after a 400 ms debounce) and each click on a day. The first click of a range sends only
 * the lower bound, the second both bounds. An action waits for the list response it
 * causes and returns that response's URL, so the spec can read the parameters the page
 * sent. Within one page load, a parameter set asked for before is served from the query
 * cache with no request, so {@link clearDates} waits for none.
 */
export class CourseSearchBlock {
  private readonly s = COURSE_SEARCH_SELECTORS;
  private readonly root: Locator;
  /** The course names of the rows the list shows now. */
  readonly titles: Locator;
  /** The button that clears the picked dates, present only while a start date is picked. */
  readonly clearDatesButton: Locator;
  private readonly searchBox: Locator;
  private readonly startDateButton: Locator;
  private readonly calendar: Locator;
  private readonly days: Locator;
  /** The month the open calendar shows, as `year * 12 + month index`; unknown until paged. */
  private shownMonth: number | undefined;

  constructor(private readonly page: Page) {
    this.root = page.locator(this.s.panel);
    const toolbar = this.root.locator(this.s.toolbar);
    this.titles = this.root.locator(this.s.list).locator(this.s.courseTitle);
    this.clearDatesButton = toolbar.locator(this.s.clearDatesButton);
    this.searchBox = toolbar.getByRole('searchbox');
    this.startDateButton = toolbar.locator(this.s.startDateButton);
    this.calendar = this.root.locator(this.s.calendar);
    this.days = this.calendar.locator(this.s.calendarDay);
  }

  /** Types `term` into the search box and waits for the list that was asked for with it. */
  async search(term: string): Promise<void> {
    await Promise.all([
      this.page.waitForResponse(
        (response) => isCourseList(response) && this.paramsOf(response).get('search') === term,
        { timeout: TIMEOUTS.navigation },
      ),
      this.searchBox.fill(term),
    ]);
  }

  /** Opens the start-date calendar. */
  async openCalendar(): Promise<void> {
    await this.startDateButton.click();
    await this.calendar.waitFor();
    this.shownMonth = undefined;
  }

  /**
   * Pages the open calendar to `month` (1 to 12) of `year`. The first call counts from the
   * browser's current month, which the calendar opens on; it is read in the browser so that
   * its time zone applies. A later call, such as one between the two clicks of a range,
   * counts from the month the previous call left the calendar on.
   */
  async gotoMonth(year: number, month: number): Promise<void> {
    const from =
      this.shownMonth ??
      (await this.page.evaluate(() => {
        const now = new Date();
        return now.getFullYear() * 12 + now.getMonth();
      }));
    const target = year * 12 + (month - 1);
    const steps = target - from;
    const arrow = steps > 0 ? this.s.nextMonthButton : this.s.previousMonthButton;
    for (let step = 0; step < Math.abs(steps); step += 1) {
      await this.calendar.locator(arrow).click();
    }
    await this.days.first().waitFor();
    this.shownMonth = target;
  }

  /**
   * Clicks day `day` of the shown month as the first click of a range and returns the URL of
   * the list request, which carries the lower bound only.
   */
  async pickDay(day: number): Promise<URL> {
    return this.clickDay(
      day,
      (params) => params.has('start_date_on_or_after') && !params.has('start_date_on_or_before'),
    );
  }

  /**
   * Clicks day `day` of the shown month as the last click of a range begun with
   * {@link pickDay}, which closes the calendar, and returns the URL of the list request,
   * which carries both bounds.
   */
  async pickRangeEnd(day: number): Promise<URL> {
    return this.clickDay(
      day,
      (params) => params.has('start_date_on_or_after') && params.has('start_date_on_or_before'),
    );
  }

  /** Picks one day as a range of a single day (two clicks on it); see {@link pickRangeEnd}. */
  async pickSingleDay(day: number): Promise<URL> {
    await this.pickDay(day);
    return this.pickRangeEnd(day);
  }

  /**
   * Clicks "Clear dates" and waits for no response; see the class description for why. The
   * list without dates was already requested earlier in the page load, by `search`, so the
   * cache answers it.
   */
  async clearDates(): Promise<void> {
    await this.clearDatesButton.click();
  }

  private async clickDay(day: number, wanted: (params: URLSearchParams) => boolean): Promise<URL> {
    const [response] = await Promise.all([
      this.page.waitForResponse(
        (candidate) => isCourseList(candidate) && wanted(this.paramsOf(candidate)),
        { timeout: TIMEOUTS.navigation },
      ),
      this.days.nth(day - 1).click(),
    ]);
    return new URL(response.url());
  }

  private paramsOf(response: Response): URLSearchParams {
    return new URL(response.url()).searchParams;
  }
}
