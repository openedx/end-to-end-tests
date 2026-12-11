/**
 * The calendar day (`YYYY-MM-DD`) an instant falls on in an IANA time zone, which is the
 * day Studio shows for a course that starts then.
 */
function localDay(instant: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date(instant));
}

/**
 * The courses whose start falls on a local day from `fromDay` to `toDay` (both inclusive,
 * `YYYY-MM-DD`) in `timeZone`: what the course search's start-date filter must return for
 * a range picked in that zone. Without `toDay` the range has no end. `startUtc` is any
 * ISO 8601 instant.
 */
export function coursesStartingOn<T extends { readonly startUtc: string }>(
  courses: readonly T[],
  timeZone: string,
  fromDay: string,
  toDay?: string,
): T[] {
  return courses.filter((course) => {
    const day = localDay(course.startUtc, timeZone);
    return day >= fromDay && (toDay === undefined || day <= toDay);
  });
}
