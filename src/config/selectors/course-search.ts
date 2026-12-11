/**
 * The course search pane on the Competency Management page (`/taxonomy/<id>/competencies`),
 * shown beside the tree once a competency is selected. Read from frontend-app-authoring
 * `master` (`ca90aa65`, `taxonomy/competency-management/course-search/`). The pane ships no
 * test ids, so every anchor is a structural class of the repository's own SCSS, a role, or
 * a class of the third-party `react-datepicker`, none of them localized.
 */
export const COURSE_SEARCH_SELECTORS = {
  /** The whole pane, which is mounted only while a competency is selected. */
  panel: '.course-search-browse',
  /** The row above the list that holds the search box and the date button. */
  toolbar: '.course-search-browse__toolbar',
  /**
   * The Start Date button that opens the calendar (the label "Start Date"). Its `id` does not
   * reach the DOM, so the pane's own class is the anchor.
   */
  startDateButton: 'button.datepicker-custom-control',
  /**
   * The button that clears the picked dates (its label is "Clear dates"). An icon button with
   * no class of its own, drawn after the date picker's wrapper only while a start date is
   * picked.
   */
  clearDatesButton: '.react-datepicker-wrapper ~ button',
  /** The open calendar (a class of `react-datepicker`, not localized). */
  calendar: '.react-datepicker',
  /**
   * The days of the month the calendar shows, without the neighbouring months' days that
   * fill its first and last weeks, so that the n-th one is day n of the month.
   */
  calendarDay: '.react-datepicker__day:not(.react-datepicker__day--outside-month)',
  /** The calendar's "next month" arrow (its label is localized). */
  nextMonthButton: 'button.react-datepicker__navigation--next',
  /** The calendar's "previous month" arrow (its label is localized). */
  previousMonthButton: 'button.react-datepicker__navigation--previous',
  /**
   * The list under the "Courses & Content" label: a spinner while it loads, then the course
   * rows, the empty state or an error alert.
   */
  list: '.course-search-browse__list',
  /** A course's name in its row; its text is the course's `display_name`, the test's own data. */
  courseTitle: '.course-search-browse__course-title',
} as const;
