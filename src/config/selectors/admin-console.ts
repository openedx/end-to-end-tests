/**
 * Anchors for the **Roles and Permissions console** (the admin-console MFE,
 * served at the `ADMIN_CONSOLE_URL` the authoring MFE config advertises).
 *
 * Little in the app's DOM identifies a control except its localized label,
 * tab title or tooltip, which the suite may not match (`RBAC-001`). So these
 * anchor on ARIA roles with no name and structural classes, and, where nothing
 * else tells a control apart, the test ids the app and Paragon already ship
 * (`toggle-scope-<key>`, Paragon's `dropdown`) — each with a note naming the
 * control it stands in for. Measured on Tutor `main` with openedx-authz 1.23.0
 * (2026-09-21); the Team Members table re-measured on `main` after
 * frontend-app-admin-console#222 (2026-10-13), which regrouped it from one row
 * per assignment to one row per user. Both layouts are anchored here:
 * `release/verawood` keeps the first.
 */
export const ADMIN_CONSOLE_SELECTORS = {
  /** The console's route under its origin; `?scope=` presets the Scope filter. */
  authzPath: '/authz',

  /** Page heading — "Roles and Permissions Management". Asserted structurally, never by text. */
  heading: 'h2',

  /** The tab strip; index 0 is Team Members, index 1 is Roles and Permissions. */
  tab: '[role="tab"]',
  /** The second tab carries the only stable id the app assigns a tab. */
  permissionsTab: '#libraries-permissions-roles-tab',
  /** Only one tab panel is shown; the others stay in the DOM `aria-hidden`. */
  activePanel: '[role="tabpanel"][aria-hidden="false"]',
  /**
   * A row's view / edit button in the roles list — the table the Roles and
   * Permissions tab shows in place of the matrix from frontend-app-admin-console
   * `898c7c0` (`RBAC-019`). Its presence is what tells that tab's two contents
   * apart.
   */
  rolesListAction: '.roles-table-action-button',
  /** The app's own region inside the active panel. */
  module: '.authz-module',

  /**
   * "Assign Role" — the console's only primary button with a leading icon (its
   * `+`). `main` also renders a plain primary "Courses" button beside it, so the
   * icon is what tells them apart (both releases render the icon).
   */
  assignRoleButton: 'button.btn-primary:not(.dropdown-toggle):has(> .btn-icon-before)',

  /** Search by name or email: the panel's single text input. */
  searchInput: 'input.form-control[type="text"]',

  /**
   * The three filter dropdowns, in render order: Organization, Role, Scope.
   * A filter that is applied renders its toggle as a *primary* button and an
   * unapplied one as *outline* — the structural way to read "this filter is on".
   */
  filterDropdown: '[data-testid="dropdown"]',
  filterToggle: 'button.dropdown-toggle',
  filterToggleApplied: 'button.dropdown-toggle.btn-primary',
  /** An open filter menu's checkbox group, rendered next to its toggle. */
  filterMenu: '.dropdown-menu.show .pgn__dropdown-filter-checkbox-group',
  filterOption: '.dropdown-menu.show input[type="checkbox"]',
  /** The chip a filter adds below the row; its button clears that filter. */
  filterChipClear: 'button.pgn__chip__icon-after, .pgn__chip button',
  /** One applied-filter chip ("Filtered by: …"), one per ticked option. */
  filterChip: '.pgn__chip',
  /** "Clear filters" — the link-styled button that closes the chip row. */
  clearFilters: '.pgn__chip ~ button.btn-link',
  /** A filter option by the key its checkbox carries (a role, org or scope key). */
  filterOptionByValue: (value: string): string =>
    `.dropdown-menu.show input[type="checkbox"][value="${value}"]`,
  /**
   * The headings a filter menu groups its options under — the Role and Scope
   * menus group by kind ("Courses", "Libraries", …); Organization has none.
   */
  filterGroupName: '.dropdown-menu.show .pgn__dropdown-filter-group-name',

  /** Paragon's data table, its rows and its footer. */
  table: 'table.pgn__data-table',
  columnHeader: 'th[role="columnheader"]',
  /** Sortable headers carry Paragon's sort-direction icon. */
  sortIcon: '[data-testid="arrow-drop-up-down"]',
  row: 'tbody tr.pgn__data-table-row',
  cell: 'td',
  footer: '[data-testid="table-footer"]',
  /**
   * The pager's two buttons, by position: **both** carry the `previous` class
   * (Paragon's `NextPageButton` copies it, `RBAC-005`,
   * https://github.com/openedx/paragon/issues/4499), so the class cannot tell
   * them apart and the list order does — previous first, next second.
   */
  pagerButton: '.pagination li.page-item button',

  /**
   * Row internals: the role a row shows. Assignment-grouped (`verawood`), the
   * Role cell carries `data-role` set to the console's display name — empty for
   * the three migrated course roles it cannot name (`RBAC-003`). User-grouped
   * (`main`), the first role is a badge reading the display name, or the raw
   * role key where it has none. Presence is the assertion; the label is not.
   */
  roleCell: '[data-role], .authz-role-badge',
  /** The badge form of {@link roleCell}, user-grouped only. */
  roleBadge: '.authz-role-badge',
  /**
   * The "(Me)" marker the assignment-grouped table appends to the signed-in
   * user's name. The user-grouped table wraps *every* name in this class, so
   * there the marker is read from the cell's text instead.
   */
  currentUserMarker: '.text-gray-500',
  /**
   * User-grouped only: the "+N more roles" toggle, a link-styled `<button>`
   * carrying `aria-expanded`. Absent on a user holding one role.
   */
  moreRolesToggle: 'button[aria-expanded]',
  /** The Actions cell's control: the eye button that opens a user's audit view. */
  rowActionButton: 'button.btn-icon',

  // --- the user audit view (`/authz/user/<username>`) ---------------------------------------

  /** Breadcrumb back to the Team Members table; the `href` is the stable part. */
  auditBreadcrumb: '.pgn__breadcrumb',
  auditBreadcrumbBack: '.pgn__breadcrumb a[href$="/authz"]',
  /** The subject's username, which is our own data in a test. */
  auditSubjectHeading: 'h2',
  /**
   * The permissions expander. On `verawood` it is a Paragon `Hyperlink` (an
   * `<a>`) inside the cell's `<div role="button">`; the wrapper has no handler
   * of its own, so a click on it toggles the row only when its centre happens to
   * fall on the link (an intermittent no-op in CI). On `main` it is a real
   * link-styled `<button>` carrying `aria-expanded` (#222), which no other
   * control in the row has.
   */
  auditExpandPermissions: '[role="button"] a, button[aria-expanded]',
  /**
   * The expanded permission list, inserted as an extra single-cell row after the
   * row it belongs to. The console keeps **one** open at a time, so counting
   * these rows is how "opening another closes the first" is asserted.
   */
  auditPermissionDetailRow: 'tbody tr:not(.pgn__data-table-row)',
  /**
   * Remove this assignment — the live control only. On `main` a row you may not
   * change (your own admin role, a scope you cannot manage) carries the same
   * danger-variant button, disabled; on `verawood` your own admin row has none.
   */
  auditDeleteRole: 'button.btn-icon-danger:not(:disabled)',
  /**
   * A greyed delete control (`main`): the disabled button sits in a wrapper
   * that carries its tooltip, because Paragon gives a disabled button
   * `pointer-events: none` and it cannot be hovered itself.
   */
  auditDisabledDeleteRole: 'span.d-inline-block:has(> button.btn-icon-danger:disabled)',

  // --- the remove-role confirmation and its toast -------------------------------------------

  confirmDialog: '[role="dialog"]',
  /**
   * The footer's Cancel. Paragon puts `.pgn__modal-close-button` on every
   * `ModalDialog.CloseButton`, and on `main` the dialog also has a header
   * close icon carrying it, so the footer is what tells the two apart.
   */
  confirmDialogCancel: '[role="dialog"] .pgn__modal-footer .pgn__modal-close-button',
  confirmDialogConfirm: '[role="dialog"] .pgn__stateful-btn',
  /**
   * Paragon's toast. The console shows one for a success (which auto-hides
   * after a few seconds) and one for a server failure (which carries a Retry).
   */
  toast: '.pgn__toast',
  toastRetry: '.pgn__toast button.btn-inverse-outline-primary',

  // --- the Assign Role wizard ---------------------------------------------------------------

  /**
   * The wizard's own route — `verawood` only. From
   * frontend-app-admin-console#283 (`rbac-console-next`) the wizard is a
   * full-screen modal opened by {@link assignRoleButton} and this route
   * renders the console's not-found view.
   */
  assignRolePath: '/authz/assign-role',
  /** Step 1's users field: a textarea taking usernames or e-mails, comma-separated. */
  wizardUsersInput: '#users-input',
  /**
   * The role radios, whose `value` is the **role key** — one of the few
   * non-localized anchors the console offers.
   */
  wizardRoleRadio: (role: string): string => `input[type="radio"][value="${role}"]`,
  wizardRoleRadios: 'input[type="radio"]',
  /** Paragon's stepper items, and the error bubble a rejected step gains. */
  wizardStep: '[data-testid="step"]',
  wizardStepError: '.pgn__stepper-header-step .pgn__bubble-error',
  /** The overlay that highlights an entry the platform did not recognise. */
  wizardUsersHighlight: '.highlighted-users-input__overlay',
  /** Step 2's scope picker: the app's own test id, one per course or library. */
  wizardScopeToggle: (scope: string): string => `[data-testid="toggle-scope-${scope}"]`,
  wizardScopeToggles: '[data-testid^="toggle-scope-"]',
  /** The footer's advance/save control (a stateful button) and its Cancel. */
  wizardAdvance: '.pgn__stateful-btn',
  /** Cancel. Excludes the footer's language dropdown, which shares its class. */
  wizardCancel: 'button.btn-outline-primary:not(.dropdown-toggle)',
  /**
   * How the wizard reports a save the server refused, and that report's retry.
   * `verawood` raises a toast carrying the retry. The modal wizard
   * (`rbac-console-next`) reports inside itself instead — a danger alert
   * between its body and footer, because a toast portals outside the modal —
   * whose actions are Paragon's tertiary Dismiss and the primary retry.
   */
  wizardSaveFailure: '.pgn__toast, .assign-role-wizard .alert-danger',
  wizardSaveFailureRetry:
    '.pgn__toast button.btn-inverse-outline-primary, ' +
    '.assign-role-wizard .alert-danger .pgn__alert-actions button:not(.btn-tertiary)',

  // --- the Roles and Permissions (permission matrix) tab ------------------------------------

  /**
   * The tab's scope switch: a `role="group"` of buttons, "Courses" then
   * "Libraries". The chosen one is Paragon's *primary* variant and the other
   * its *outline* variant, which is how "which half is shown" is read without
   * touching the labels. `verawood` always renders both; from
   * frontend-app-admin-console#268 (`rbac-console-next`) a button exists only
   * for a scope type the viewer may see a team for, so a library-only viewer
   * gets one button and nothing structural says which half it is.
   */
  matrixGroupButton: '[role="group"] button',
  matrixGroupButtonActive: '[role="group"] button.btn-primary',

  /**
   * The card around the matrix. At phone width it is the matrix's scroller, in
   * both directions (`overflow: auto`, `max-height: 80vh`); wider, the matrix
   * fits and only the page scrolls.
   */
  matrixScroller: '.permission-table-scroll',
  /**
   * The tab's scroll-to-top control (`AnchorButton`): an up-arrow icon button
   * pinned to the window's bottom corner, rendered only once the page has
   * scrolled more than 300 px. Its name ("Scroll to top") is localized.
   */
  matrixScrollToTop: 'button.fixed-bottom',
  /** The matrix itself, which carries its own class (not a Paragon data table). */
  permissionTable: 'table.permission-table',
  /** Header cells: the row-label column first, then one per role. */
  matrixHeader: 'table.permission-table thead th',
  /**
   * A role column the build offers but has not implemented — on `verawood`,
   * "Course Editor" and "Course Auditor", the sheet's *coming soon* pair. They
   * are greyed (`text-gray-200`) and their label carries a help cursor that
   * opens the explanatory tooltip. `main` has none (`rbac-console-next`).
   */
  matrixHeaderComingSoon: 'table.permission-table thead th.text-gray-200',
  matrixHelpCursor: 'span[style*="cursor: help"]',
  /** Paragon's tooltip, wherever it is anchored. Presence only — the copy is localized. */
  tooltip: '[role="tooltip"]',

  /**
   * A functional-area heading row (one `colspan` cell, `<strong>` label) and
   * its trailing info control, which carries that group's tooltip: a greyed
   * icon on `verawood`, an icon button opening a popover (still
   * `role="tooltip"`) on `rbac-console-next`.
   */
  matrixGroupRow: 'table.permission-table tbody tr.bg-info-100',
  matrixGroupInfoIcon: 'span.pgn__icon.text-gray-300, button.btn-icon',
  /** A permission row, and the cells of its Nth role column (1-based). */
  matrixRow: 'table.permission-table tbody tr.border-top',
  matrixRoleCell: (column: number): string =>
    `table.permission-table tbody tr.border-top td:nth-child(${column + 1})`,
  /**
   * What a cell says about one role: granted, not granted, or — in a
   * coming-soon column — greyed out, where the two states are not
   * distinguishable by anything but the localized label. `matrixCellMarker`
   * matches all three, so "every cell states something" is assertable.
   */
  matrixGranted: 'span.text-success',
  matrixDenied: 'span.text-danger',
  matrixComingSoonMarker: 'span.text-gray-200',
  matrixCellMarker: 'span.pgn__icon',

  // --- the error view an unknown console route renders --------------------------------------

  /**
   * The error view's single action ("Back to Studio"): the one link on the page
   * rendered as a primary button. On `main` it is an anchor with no `href` whose
   * handler does nothing (`RBAC-008`, TC-00442); `verawood` gives the same link a
   * URL. The shell's own links (header, footer) are plain `p-0` hyperlinks, so
   * this matches the view's action on both.
   */
  errorViewAction: 'a.btn.btn-primary',
} as const;
