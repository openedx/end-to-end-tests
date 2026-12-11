/**
 * The course outline in the authoring MFE (`/course/<key>`, redirected to the
 * MFE) — the section / subsection / unit tree an author builds.
 *
 * Measured on Tutor `main` (2026-09-10). Cards carry **no usage key** in their
 * markup except a unit card's title link (`unitCardTitleLink`), whose `href`
 * holds it. So a card is anchored either by that link (a unit, or an ancestor
 * `:has()`-containing it) or, during creation when no unit exists yet, by
 * position — see the page object.
 *
 * Each anchor names the localized string it stands in for, per
 * `src/config/selectors/README.md`.
 */
export const STUDIO_OUTLINE_PAGE_SELECTORS = {
  /** "Expand all" / "Collapse all" toggle in the outline header. */
  expandCollapseAllButton: '[data-testid="expand-collapse-all-button"]',
  /**
   * "Reindex" in the outline header, rendered only for a user who may edit the
   * course **and** gets a `reindex_link` (global staff, with courseware
   * indexing on). Disabled while a reindex runs.
   */
  reindexButton: '[data-testid="course-reindex"]',

  /**
   * Course highlight e-mails in the outline's status bar: "Enable now" while
   * highlights-for-messaging is off, and the "Enabled" note once it is on. The
   * button opens a confirm ("Enable highlight e-mails?") whose "Enable" is the
   * dialog's primary button ({@link dialogPrimaryButton}).
   */
  highlightsEnableButton: '[data-testid="highlights-enable-button"]',
  highlightsEnabledStatus: '[data-testid="highlights-enabled-span"]',
  /**
   * A section card's "Section highlights" badge (count + label), which opens the
   * highlights dialog. The app ships it as `data-destid` — a typo for
   * `data-testid`, but the only non-localized attribute the button has.
   */
  sectionHighlightsButton: '[data-destid="section-card-highlights-button"]',
  /** The highlights dialog ("Highlights for <section>") and its "Save" (the form's submit). */
  highlightsModal: '[role="dialog"]:has(.highlights-modal__header)',
  highlightsSaveButton: 'form button[type="submit"]',

  /** A section (chapter) card, and its header sub-parts. */
  sectionCard: '[data-testid="section-card"]',
  /** A subsection (sequential) card. */
  subsectionCard: '[data-testid="subsection-card"]',
  /** A unit (vertical) card. */
  unitCard: '[data-testid="unit-card"]',

  /**
   * A card header's title text (`TitleButton`), rendered while the card is
   * collapsed too — matched only against the test's own names.
   */
  sectionTitle: 'span.section-card-title',
  subsectionTitle: 'span.subsection-card-title',

  /** The expand/collapse chevron on a card header (`aria-expanded`). */
  sectionExpandButton: '[data-testid="section-card-header__expanded-btn"]',
  subsectionExpandButton: '[data-testid="subsection-card-header__expanded-btn"]',
  unitExpandButton: '[data-testid="unit-card-header__expanded-btn"]',

  /**
   * A card's own content row (`<level>-card__content`) — the header area, as
   * opposed to the child-cards container (`<level>-card__subsections` /
   * `…__units`). Clicking it selects the card in the Verawood sidebar; measured
   * as the reliable target at every level (the section header alone also selects,
   * but a subsection/unit header does not). Scope inside the card locator; the
   * level-named test id excludes nested child cards' content rows.
   */
  cardContent: (level: 'section' | 'subsection' | 'unit') =>
    `[data-testid="${level}-card__content"]`,
  /**
   * A unit card's header. On Verawood a unit selects only on a click whose
   * target is this element itself — its blank space between the title link and
   * the actions; a click on the title navigates to the unit page instead.
   */
  unitCardHeader: '[data-testid="unit-card-header"]',
  /**
   * From a card, the sortable row that wraps it (`SortableItem`'s `Row`, with
   * `tabindex="0"`): focused, it selects its card on Enter or Space.
   */
  focusableRowAncestor: 'xpath=ancestor::*[@tabindex="0"][1]',
  /** The class a selected card carries while the sidebar shows its Info. */
  selectedCardClass: 'outline-card-selected',

  /** The "Rename" pencil on a card header; opens the inline edit field. */
  sectionEditButton: '[data-testid="section-edit-button"]',
  subsectionEditButton: '[data-testid="subsection-edit-button"]',
  unitEditButton: '[data-testid="unit-edit-button"]',
  /** The inline rename field (`name="displayName"`); Enter commits it. */
  sectionEditField: '[data-testid="section-edit-field"]',
  subsectionEditField: '[data-testid="subsection-edit-field"]',
  unitEditField: '[data-testid="unit-edit-field"]',

  /**
   * A card menu's "Copy to clipboard" item. It is present on a **unit** card
   * (whether the unit is a draft or published; some component types may not be
   * copyable, but the suite's html/problem units are) and — alone among the menu
   * items — carries no test id, so it is anchored as the menu's only untagged
   * item. Stands in for the "Copy to clipboard" label.
   */
  copyToClipboardItem: '.dropdown-menu.show .pgn__dropdown-item:not([data-testid])',

  /**
   * Drag-and-drop: each card sits in a dnd-kit sortable row (Paragon `Row`,
   * `div.row`) whose **direct** child button is that card's drag handle ("Drag to
   * reorder" — dnd-kit's `aria-roledescription="sortable"`). Rows nest (a
   * section's row holds its subsections' rows), so the handle is taken as a
   * direct child of the card's own, innermost row.
   */
  sortableRow: 'div.row',
  ownDragHandle: ':scope > button[aria-roledescription="sortable"]',

  /** The 3-dot menu button on a card header. */
  sectionMenuButton: '[data-testid="section-card-header__menu-button"]',
  subsectionMenuButton: '[data-testid="subsection-card-header__menu-button"]',
  unitMenuButton: '[data-testid="unit-card-header__menu-button"]',

  /**
   * A card menu's items. `<level>` is `section` / `subsection` / `unit`; each
   * item carries `aria-disabled="true"` when it does not apply (e.g. Publish on a
   * unit with nothing to publish, Move up on the first card). The template is
   * completed by {@link outlineMenuItem}.
   */
  menuItemSuffixes: {
    publish: 'publish',
    configure: 'configure',
    manageTags: 'manage-tags',
    duplicate: 'duplicate',
    moveUp: 'move-up',
    moveDown: 'move-down',
    delete: 'delete',
  },

  /** A unit card's title link — the only card element whose `href` holds the usage key. */
  unitCardTitleLink: '[data-testid="unit-card-header__title-link"]',

  /**
   * The status line on a card ("Release Status: …", "Prerequisite: …", access
   * notes). Asserted for presence, never for its (localized) text.
   */
  releaseStatus: '[data-testid="release-status-div"]',
  statusMessages: '[data-testid="status-messages-div"]',
  gradingType: '[data-testid="grading-type-div"]',

  /**
   * The container of a section's subsection cards, and of a subsection's unit
   * cards. The "New subsection" / "New unit" buttons live at the end of these
   * containers (see {@link newChildButtonScope}); when the container has no
   * children yet, the "New …" button is the first `button.btn-block` in it.
   */
  sectionSubsections: '[data-testid="section-card__subsections"]',
  subsectionUnits: '[data-testid="subsection-card__units"]',

  /**
   * The add-child buttons. They carry no test id and share their class with the
   * "Use … from library" and "Paste …" buttons beside them; "New …" is the
   * **first** `button.btn-block` in its scope (verified). The course-level "New
   * section" button is the only such button **outside** any section card.
   */
  addChildButton: 'button.btn-block',
  newSectionButton: 'button.btn-block:not([data-testid="section-card"] button)',
  /**
   * One level's own add buttons, not a nested card's: "New …" then, where v2
   * libraries are on, "Use … from library". They sit in a horizontal stack
   * directly inside the course's outline (sections), a section card's
   * subsection container, or a subsection card's unit container. Scope the card
   * ones from the card: a card holds one such container of its own kind, as a
   * direct child on `main` and one wrapper deeper on `verawood`, so the
   * container is matched at any depth and the buttons as its own children.
   * Measured on Tutor `main` (2026-12-03).
   */
  courseAddChildButtons: 'section > div > .pgn__hstack > button.btn-block',
  sectionOwnAddChildButtons:
    '[data-testid="section-card__subsections"] > .pgn__hstack > button.btn-block',
  subsectionOwnAddChildButtons:
    '[data-testid="subsection-card__units"] > .pgn__hstack > button.btn-block',
  /**
   * The dashed "Adding a new …" placeholder that "Use … from library" puts in
   * the container the content will go to (with the sidebar's Add Existing pane
   * open beside the outline), just before the add buttons.
   */
  courseAddPlaceholder: 'section > div > .row.border-dashed',
  sectionOwnAddPlaceholder: '[data-testid="section-card__subsections"] > .row.border-dashed',
  subsectionOwnAddPlaceholder: '[data-testid="subsection-card__units"] > .row.border-dashed',
  addPlaceholder: '.row.border-dashed',

  /**
   * The primary (confirm) button of an outline modal — the "Publish" on the
   * publish confirmation, the "Delete" on a delete confirmation is a danger
   * variant (see {@link dialogDangerButton}). Paragon renders it as `btn-primary`.
   */
  dialogPrimaryButton: '[role="dialog"] button.btn-primary',
  /** The destructive-confirm button of a delete dialog (Paragon danger variant). */
  dialogDangerButton: '[role="dialog"] button.btn-danger',

  /**
   * The Configure dialog opened from a card's menu ("Configure"). One dialog is
   * open at a time, so its controls are page-scoped, not card-scoped. Sections
   * have Basic + Visibility tabs; subsections add an Advanced tab; a unit's
   * dialog is tab-less.
   */
  configureModal: '[data-testid="configure-modal"]',
  configureSaveButton: '[data-testid="configure-save-button"]',
  /** A dialog tab by its visible position, filtered to the shown (non-overflow) tabs. */
  configureTab: '[role="dialog"] [role="tab"]:not(.pgn__tab_invisible)',

  /**
   * The release date/time control on the Basic tab (a subsection's dialog also
   * has a due-date stack with the **same input ids**, so always scope inside the
   * stack). The date is `MM/DD/YYYY`, the time `HH:MM` UTC, behind a
   * react-datepicker committed with Enter — as on Schedule & Details.
   */
  releaseDateStack: '[data-testid="release-date-stack"]',
  configureDateInput: 'input[name="state-date"]',
  configureTimeInput: 'input[name="start-time"]',

  /** The "Grade as" assignment-type select on a subsection's Basic tab. */
  graderTypeSelect: '[data-testid="grader-type-select"]',

  /** "Hide from learners" on a section's Visibility tab. */
  sectionVisibilityCheckbox: '[data-testid="visibility-checkbox"]',
  /**
   * A subsection's Visibility tab radios: `show` (visible), `hideDue` (hide after
   * due date), `hide` (hidden entirely). Stands in for the three radio labels.
   */
  subsectionVisibilityRadio: (value: 'show' | 'hideDue' | 'hide') =>
    `input[name="subsectionVisibility"][value="${value}"]`,
  /** "Hide from learners" on a unit's (tab-less) configure dialog. */
  unitVisibilityCheckbox: '[data-testid="unit-visibility-checkbox"]',

  /**
   * Subsection prerequisite controls on the Advanced tab (present only when the
   * course's `enable_subsection_gating` advanced setting is on). The "Make this
   * subsection available as a prerequisite" checkbox has no test id and is the
   * only checkbox on the tab (the special-exam controls are radios); the
   * dependent side is a `<select>` of eligible prerequisites plus min-score and
   * min-completion number inputs (both defaulting to 100).
   */
  availableAsPrerequisiteCheckbox:
    '[role="dialog"] [role="tabpanel"]:not([hidden]) input[type="checkbox"]',
  prerequisiteSelect: '[role="dialog"] select[id="prereqForm.select"]',
  prerequisiteMinScore: 'input[name="prereqMinScore"]',
  prerequisiteMinCompletion: 'input[name="prereqMinCompletion"]',

  /** The outline header's "View live" link into the LMS (`/jump_to/`). */
  viewLiveLink: 'a[href*="/jump_to/"]',
  /** "You haven't added any content to this course yet." — an empty outline. */
  emptyPlaceholder: '[data-testid="empty-placeholder"]',
} as const;

/** A card menu item, e.g. `outlineMenuItem('unit', 'publish')`. */
export function outlineMenuItem(
  level: 'section' | 'subsection' | 'unit',
  action: keyof (typeof STUDIO_OUTLINE_PAGE_SELECTORS)['menuItemSuffixes'],
): string {
  const suffix = STUDIO_OUTLINE_PAGE_SELECTORS.menuItemSuffixes[action];
  return `[data-testid="${level}-card-header__menu-${suffix}-button"]`;
}

/** A unit card located by the usage key in its title link's `href`. */
export function unitCardFor(usageKey: string): string {
  return `[data-testid="unit-card"]:has(a[href*="${usageKey}"])`;
}

/** The subsection card containing the unit with `usageKey`. */
export function subsectionCardContaining(unitUsageKey: string): string {
  return `[data-testid="subsection-card"]:has(a[href*="${unitUsageKey}"])`;
}

/** The section card containing the unit with `usageKey`. */
export function sectionCardContaining(unitUsageKey: string): string {
  return `[data-testid="section-card"]:has(a[href*="${unitUsageKey}"])`;
}
