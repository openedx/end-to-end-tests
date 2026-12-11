/**
 * Studio Home (`frontend-app-course-authoring`, reached through the Studio
 * `/home/` route which redirects to the MFE's `home` route — the MFE mount path
 * differs by release, so nothing here or in the page object depends on it).
 *
 * Measured on Tutor `main`, `redwood` and `verawood` (2026-09-08). The MFE places
 * test IDs on its list controls and on the create-course form, but not on the
 * "New course" button, the course cards or the org dropdown, which are anchored
 * structurally.
 */
export const STUDIO_HOME_SELECTORS = {
  /** The page header ("Studio home") — marks the MFE route as rendered. */
  header: '.studio-home-sub-header header.sub-header',

  /**
   * The header's "New course" and "New library" action buttons. Both actions are
   * **absent** — not disabled — while the session has no course-creator status,
   * so the row is empty then (TC-00310). "New course" is always the first action;
   * the page object takes `.first()` to get it. It is not the *only* button: on
   * `main` "New library" is an `<a>` (so `button.btn` matched only "New course"),
   * but on `verawood` "New library" is a `<button>` with the same classes and
   * icon and no distinguishing attribute, so only its position sets it apart.
   */
  newCourseButton: '.studio-home-sub-header .sub-header-actions button.btn',

  /** The "Create a new course" form the button reveals. */
  createCourseForm: '[data-testid="create-course-form"]',

  /** "Course name" (`display_name`). */
  courseNameInput: '[data-testid="create-course-form"] input[name="displayName"]',

  /**
   * "Organization" when the session may **not** create organizations
   * (`allow_to_create_new_org: false`): a dropdown of the allowed orgs.
   */
  orgDropdownToggle: '[data-testid="create-course-form"] #org-dropdown',

  /** One entry of the open org dropdown; its text is the org short name. */
  orgDropdownItem: '.dropdown-menu.show a[role="button"]',

  /**
   * "Organization" when the session **may** create organizations
   * (`allow_to_create_new_org: true`): a free-text field with suggestions.
   */
  orgInput: '[data-testid="create-course-form"] input[name="org"]',

  /** One suggestion under the free-text org field; `value` is the short name. */
  orgSuggestion: '[data-testid="create-course-form"] button.dropdown-item',

  /** "Course number" (`number`). */
  courseNumberInput: '[data-testid="create-course-form"] input[name="number"]',

  /** "Course run" (`run`). */
  courseRunInput: '[data-testid="create-course-form"] input[name="run"]',

  /** The form's "Create" button (a stateful button; disabled until valid). */
  createButton: '[data-testid="create-course-form"] button.btn-primary',

  /** The form's "Cancel" button. */
  cancelButton: '[data-testid="create-course-form"] button.btn-outline-primary',

  /** The course list's search field. */
  searchInput: '[data-testid="input-filter-courses-search"] input',

  /** "All courses / Active / Archived" filter toggle. */
  courseTypeMenu: '[data-testid="dropdown-toggle-course-type-menu"]',

  /** One filter option, by kind: `all` / `active` / `archived`. */
  courseTypeItem: (kind: 'all' | 'active' | 'archived') =>
    `[data-testid="item-menu-${kind}-courses"]`,

  /** "Name A-Z / …" sort toggle. */
  courseOrderMenu: '[data-testid="dropdown-toggle-courses-order-menu"]',

  /** One sort option, by kind: `az` / `za` / `newest` / `oldest`. */
  courseOrderItem: (kind: 'az' | 'za' | 'newest' | 'oldest') =>
    `[data-testid="item-menu-${kind}-courses"]`,

  /**
   * The notice shown in place of the cards when the search and filter match no
   * course ("We could not find any result … There are no courses with the
   * current filters."), and its one action, "Clear filters". Measured on Tutor
   * `main` (2026-11-24).
   */
  coursesNotFoundAlert: '[role="alert"]:has([data-testid="courses-not-found-alert"])',
  coursesNotFoundClearButton:
    '[role="alert"]:has([data-testid="courses-not-found-alert"]) button.btn-primary',

  /** The open card / sort / filter dropdown menu. */
  openMenu: '.dropdown-menu.show',

  /** The "View live" link inside an open card menu (to the LMS course). */
  cardViewLiveLink: '.dropdown-menu.show a[href*="/courses/"]',
  /**
   * "Re-run course" inside an open card menu — a link to the authoring MFE's
   * own re-run page. Rendered for global staff only (Studio's re-run creator
   * status); a course author's menu offers View live alone.
   */
  cardRerunLink: '.dropdown-menu.show a[href*="/course_rerun/"]',
  /**
   * The re-run page's form (the create-course form, prefilled from the source):
   * the run field, and "Create re-run" — the form's primary button.
   */
  rerunRunInput: 'form input[name="run"]',
  rerunSubmitButton: 'form button.btn-primary',

  /**
   * The Studio brand logo; its `alt` is `Studio <platform name>`, the rendered
   * slot for the platform name (TC-00254).
   */
  brandLogo: 'img.logo',

  /** "Showing N of M". */
  paginationInfo: '[data-testid="pagination-info"]',

  /** One course card in the list; the course-name link inside carries the key. */
  courseCard: '.pgn__card',

  /** The card's course-name link (`/course/<key>` on the MFE). */
  courseCardLink: 'a[href*="/course/"]',

  /** The card's three-dot "Course actions" menu toggle. */
  courseCardActions: '.pgn__dropdown-toggle-iconbutton',

  /**
   * The collapsible shown **instead of** the "New course" button while the
   * session is not a course creator: "Becoming a course creator in Studio" when
   * `unrequested`, "Your course creator request status" once `pending`.
   */
  creatorStatusPanel: '[data-testid="collapsible-state-with-action"]',

  /** The collapsible's header row, which toggles it open. */
  creatorStatusPanelToggle: '[data-testid="collapsible-state-with-action"] .collapsible-trigger',

  /** "Request the ability to create courses" — the only button in the panel. */
  requestCreatorAccessButton: '[data-testid="collapsible-state-with-action"] button.btn',

  /** Empty-list card action "Create your first course". */
  createFirstCourseButton: '[data-testid="contact-admin-create-course"]',

  /**
   * The course list's Paragon pagination (shown only with more than one page),
   * scoped to the Courses tab (the one holding `pagination-info`; the Libraries
   * tab reuses the container class). Its last item is "Next", its highlighted
   * item (`li.active`) the page on show, whose label is the page number.
   * Measured on Tutor `main` (2026-12-03).
   */
  coursesPaginationNext:
    '.courses-tab-container:has([data-testid="pagination-info"]) ul.pagination > li:last-child > button',
  coursesPaginationActive:
    '.courses-tab-container:has([data-testid="pagination-info"]) ul.pagination > li.page-item.active > button',

  /**
   * A field of the create / re-run course form flagged invalid ("Required",
   * "Please do not use any spaces or special characters in this field."): the
   * control carries Bootstrap's `is-invalid` and the group shows a
   * `.feedback-error` message. By the control's `name`.
   */
  courseFormInvalidField: (name: 'displayName' | 'org' | 'number' | 'run') =>
    `.create-or-rerun-course-form input[name="${name}"].is-invalid`,
  courseFormFieldError: (name: 'displayName' | 'org' | 'number' | 'run') =>
    `.create-or-rerun-course-form .form-group-custom:has(input[name="${name}"]) .feedback-error`,
  /**
   * The form's error banner (Studio's refusal, e.g. "There is already a course
   * defined with the same organization and course number. Please change at least
   * one field to be unique.", or the total-length rule): a danger alert above
   * the fields.
   */
  courseFormErrorBanner: '.create-or-rerun-course-form .alert-danger',

  /** The Libraries tab's own search field ("Search libraries"), in the open tab pane. */
  librariesSearchInput: '.tab-pane.active input[name="searchfield-input"]',

  /** The re-run page's fields, prefilled from the source course (the run starts empty). */
  rerunField: (name: 'displayName' | 'org' | 'number' | 'run') => `form input[name="${name}"]`,
  /** The re-run page's org dropdown, where the session may not create organizations. */
  rerunOrgDropdownToggle: 'form #org-dropdown',
  /** The re-run form's "Cancel" (back to Studio Home, inside the app). */
  rerunCancelButton: '.create-or-rerun-course-form button.btn-outline-primary',
} as const;
