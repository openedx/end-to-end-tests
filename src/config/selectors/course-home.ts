/**
 * Course home (the learning MFE's course outline tab).
 */
/**
 * The course's tab bar, whichever frontend rendered it: the legacy learning
 * MFE's own `#courseTabsNavigation` (every named release), or the
 * frontend-base shell's `nav.course-tabs-navigation`, which the shell's header
 * renders on course pages once the learning app is part of the site (`main`
 * from `@openedx/frontend-app-learning` 1.0.0-alpha.1). The shell links its
 * own site's tabs by route (`/learning/course/<key>/dates`), so tabs are
 * matched by how their `href` ends.
 */
export const COURSE_TAB_BAR = ':is(#courseTabsNavigation, nav.course-tabs-navigation)';

export const COURSE_HOME_SELECTORS = {
  /** One collapsible section in the outline. `aria-expanded` carries its state. */
  sectionTrigger: '.collapsible-trigger[aria-expanded]',

  /** Sections currently expanded — the state the expand/collapse control changes. */
  expandedSectionTrigger: '.collapsible-trigger[aria-expanded="true"]',

  /**
   * The one control that expands or collapses every section — the sheet's "Expand
   * all" / "Collapse all", which is a single button whose label alternates. It is
   * anchored on Paragon's block-button class scoped to the main landmark (the only
   * such button on the page) because the MFE gives it no test ID; the assertion is
   * on the resulting `aria-expanded` counts, never on the label.
   */
  expandAllToggle: 'main button.btn-block',

  /** Begin/Resume card — one affordance whose label changes with progress. */
  startResumeCard: '[data-testid="start-resume-card"]',

  /**
   * First-visit tour modal. Its `aria-label` ("New user course home prompt") is
   * localized, so the dialog is anchored by its own class instead. Its backdrop
   * swallows clicks aimed at the page beneath, which is why it has to be dismissed
   * before anything else on course home can be driven.
   */
  tourDialog: '.new-user-tour-dialog',
  modalBackdrop: '[data-testid="modal-backdrop"]',

  /** The tour dialog's "Begin tour" (brand) button; "Skip for now" is tertiary. */
  tourBegin: '.new-user-tour-dialog button.btn-brand',

  /**
   * One step of the product tour — a Paragon checkpoint, "1 of 3" and so on.
   * Its title and body are localized.
   */
  tourCheckpoint: '#pgn__checkpoint[role="dialog"]',

  /** The checkpoint's advance button — "Next", and "Okay" on the last step. */
  tourAdvance: '#pgn__checkpoint .pgn__checkpoint-button_advance',

  /** "Launch tour" in the course-home sidebar. */
  tourLaunch: '#courseHome-launchTourLink button',

  /**
   * The link inside the Begin/Resume card — "Start Course" / "Resume Course" —
   * pointing at the block the learner resumes at.
   */
  resumeLink: '[data-testid="start-resume-card"] a',

  /**
   * The course's tabs — "Course", "Progress", "Dates", "Discussion", "Wiki" —
   * read by the URL each tab links to.
   */
  courseTab: `${COURSE_TAB_BAR} a.nav-link[href]`,
  /**
   * The "Instructor" tab, shown to course staff and global staff: it links to
   * the instructor dashboard for this course, under the dashboard's mount path
   * ({@link mfeMountPath}).
   */
  instructorTab: (courseKey: string, dashboardPath = '/instructor-dashboard') =>
    `${COURSE_TAB_BAR} a.nav-link[href$="${dashboardPath}/${courseKey}"]`,
} as const;

/**
 * The course-home fragment frame (handouts, welcome message) whose HTML holds
 * `text` — the course home renders author HTML in `srcdoc` iframes, so the
 * test's own content in that HTML is what picks the frame out.
 */
export function courseHomeFragmentHolding(text: string): string {
  return `iframe[srcdoc*="${text}"]`;
}

/**
 * The effort estimate beside one subsection in the outline ("5 min + 2
 * activities"), anchored by the subsection's own link.
 */
export function subsectionEffort(sequenceId: string): string {
  return `.row:has(a[href$="/${sequenceId}"]) .text-monospace`;
}

/**
 * A course-home tool link ("Bookmarks", "Updates") — anchored by the URL the
 * outline API gives the tool, never by its title.
 */
export function courseToolLink(url: string): string {
  return `a[href="${url}"]`;
}

/**
 * The course tools that are still LMS-rendered pages: Bookmarks, Updates and
 * the Notes tab. Their markup is the LMS's own (themable) template, so these are
 * the structural classes and data attributes the pages' scripts key off.
 */
export const COURSE_TOOLS_SELECTORS = {
  /** A bookmarked unit's row, keyed by the unit's usage id. */
  bookmarkRow: 'a.bookmarks-results-list-item[data-usage-id]',
  /** "You have not bookmarked any courseware pages yet". */
  bookmarksEmpty: '.bookmarks-empty',
  /**
   * One course update (date and content). The legacy Updates page has no `main`
   * landmark to scope it to; it is the only page element that uses `article`.
   */
  update: 'article',
  /** One note on the Notes page. */
  note: '#main article.note',
  /** The Notes page's empty state ("You have not made any notes in this course yet"). */
  notesEmpty: '#main section.placeholder.is-empty',
} as const;

/** The Bookmarks row for one unit. */
export function bookmarkRowFor(usageId: string): string {
  return `a.bookmarks-results-list-item[data-usage-id="${usageId}"]`;
}
