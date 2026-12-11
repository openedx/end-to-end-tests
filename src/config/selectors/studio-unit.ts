/**
 * The unit (container) page in the authoring MFE (`/container/<vertical>`,
 * redirected to the MFE) — where an author edits a unit's components, sets its
 * visibility, and publishes it.
 *
 * Measured on Tutor `main` (2026-09-11). Several header controls carry no test id
 * and only localized text, so they are anchored structurally (a button's position
 * in a known button group), with the localized label named in the comment.
 */
export const STUDIO_UNIT_PAGE_SELECTORS = {
  /** The unit's title in the header. */
  unitHeaderTitle: '[data-testid="unit-header-title"]',

  /**
   * The header group holding "Preview" and "View live version" (in that order);
   * View live is disabled until the unit is published. A `btn-group-md` that is
   * not the visibility toggle (`btn-group-toggle`).
   */
  previewViewLiveGroup: '.btn-group-md:not(.btn-group-toggle)',

  /**
   * The sequence-navigation action buttons above the unit — "New unit" then
   * "Paste as new unit" (the paste button shows only while the clipboard holds a
   * unit). Neither carries a test id.
   */
  sequenceActionButton: '.sequence-navigation-tabs-action-btn',
  /** The "Previous"/"Next" unit links, present when the unit has a sibling. */
  previousUnitButton: 'a.sequence-navigation-prev-btn',
  nextUnitButton: 'a.sequence-navigation-next-btn',
  /** A sibling-unit tab; its `href` carries the unit's usage key, `title` its name. */
  unitTab: '[data-testid="course-unit-btn"]',

  /** The Info sidebar's Details / Settings tabs (ids are non-localized). */
  sidebarDetailsTab: '#unit-info-sidebar-tabs-tab-details',
  sidebarSettingsTab: '#unit-info-sidebar-tabs-tab-settings',
  /**
   * The visibility toggle on the Settings tab — "Student Visible" then "Staff
   * Only" (in that order). Clicking a choice republishes the unit with the new
   * `visible_to_staff_only`.
   */
  visibilityToggleGroup: '.btn-group-toggle',
  /** The content-group restriction select on the Settings tab. */
  groupTypeSelect: '[data-testid="group-type-select"]',
  /** The "Enable discussion" checkbox on the Settings tab. */
  discussionCheckbox: '.pgn__form-checkbox-input',

  /**
   * The sidebar Publish button (shown while the unit has unpublished changes).
   * It is the primary button on `main` and `verawood` and an outlined one on
   * `ulmo`, where "Copy unit" in the same footer is outlined too — so Publish is
   * the footer's button *before* the divider, which Copy unit always follows.
   */
  publishButton:
    '.course-unit-sidebar-visibility button:is(.btn-primary, .btn-outline-primary):not(.course-unit-sidebar-footer__divider ~ button)',

  /**
   * The sidebar "Item Menu" (3-dot) and its items: "Copy to Clipboard", "Copy
   * Location ID", "Delete". None carries a test id; Copy to Clipboard is the
   * first item, Delete the danger-styled one.
   */
  itemMenuButton: 'button[aria-label="Item Menu"]',
  itemMenuCopyItem: '.dropdown-menu.show .pgn__dropdown-item:not(.text-danger-700)',
  itemMenuDeleteItem: '.dropdown-menu.show .pgn__dropdown-item.text-danger-700',

  /** The one iframe the unit renders its components into (the legacy container view). */
  componentIframe: 'iframe.xblock-container-iframe',
  /**
   * Inside the iframe, scoped to a component's `[data-usage-id]` header: its
   * three-dot "Actions" menu button and the menu's "Copy to Clipboard" item
   * (legacy `studio_xblock_wrapper.html` classes).
   */
  componentActionsMenuButton: 'button.show-actions-menu-button',
  componentCopyItem: 'a.copy-button',
  /** A component's preview once its XBlock script has initialized it. */
  componentInitialized: 'div.xblock.xblock-initialized',
  /** One component's header (its title and action menus) in the component iframe. */
  componentHeader: (usageKey: string) => `.xblock-header-primary[data-usage-id="${usageKey}"]`,
  /** A link in a component's preview to `url` and beyond (an LTI block's tool launch). */
  linkTo: (url: string) => `a[href^="${url}"]`,
  /** The same menu's "Duplicate" item (legacy `studio_xblock_wrapper.html`). */
  componentDuplicateItem: 'a.duplicate-button',
  /** The "Add component" tiles, one per offered block type, in API order. */
  addComponentButton: 'button.add-component-button',
  /**
   * The "Paste Component" button, shown in the add-component area while the
   * clipboard holds a component. No test id; anchored by its class alongside the
   * add-component tiles.
   */
  pasteComponentButton: 'button.btn-block',

  /**
   * The template picker a multi-template tile opens — "Advanced" (one radio per
   * advanced block type), "Open Response" (one per assessment template), "Text":
   * a dialog of radios, each labelled with its localized display name, and a
   * "Select" button, the dialog's primary button. The radios' `value` is the
   * template's boilerplate name, else its block category — never the label. The
   * radio set's `name` is the tile's (localized) display name, so it is not an
   * anchor. Tiles with one template (Drag and Drop) create on click, no picker.
   */
  templatePickerDialog: '[role="dialog"]:has(input[type="radio"])',
  templatePickerSelect: 'button.btn-primary',

  // --- Title, breadcrumbs and the component menu's other items -------------
  // Measured on Tutor `main` (2026-12-03).

  /**
   * The header title's edit (pencil) button ("Edit"), and the text field it
   * swaps the title for; Enter or leaving the field saves the new name.
   */
  unitTitleEditButton: '[data-testid="unit-header-title"] button.edit-button',
  unitTitleInput: '[data-testid="unit-header-title"] input[name="displayName"]',
  /**
   * The rest of a component's three-dot menu in the unit iframe (legacy
   * `studio_xblock_wrapper.html`): "Manage Access", "Move", "Delete" and
   * "Unlink from Library" (the last only on a library-linked component).
   */
  componentAccessItem: 'a.access-button',
  componentMoveItem: 'a.move-button',
  componentDeleteItem: 'a.delete-button',
  componentUnlinkItem: 'a.unlink-button',
  /** The open three-dot menu of a component in the unit iframe. */
  componentActionsMenuOpen: '.wrapper-nav-sub.is-shown',
  /**
   * The MFE's confirmation dialog for a component's Delete ("Delete this
   * component?") or Unlink: its primary action is the Paragon danger / primary
   * button in the footer.
   */
  confirmDialog: '[role="dialog"]:has(.pgn__modal-footer button:is(.btn-danger, .btn-primary))',
  confirmDialogAction: '[role="dialog"] .pgn__modal-footer button:is(.btn-danger, .btn-primary)',
  /**
   * The success alert after a component is moved ("Success! … has been moved."),
   * and its actions: "Undo move" then "Take me to the new location" (the
   * dismiss button is the tertiary one).
   */
  movedAlert: '[data-testid="xblock-moved-alert"]',
  movedAlertAction: '[data-testid="xblock-moved-alert"] .pgn__alert-actions button.btn-primary',
  /**
   * The sidebar's "Discard changes" link (shown while a published unit has
   * unpublished changes), and the confirmation's "Discard changes", the
   * primary button of the alert dialog it opens.
   */
  discardChangesButton: '.course-unit-sidebar-footer__discard-changes__btn',
  discardConfirmButton: '[role="dialog"] .pgn__modal-footer button.btn-primary',
  /**
   * The MFE's "Editing access for: …" dialog a component's "Manage Access"
   * opens: the restriction type select (one option per group configuration,
   * labelled with the configuration's name), one checkbox per group (`value`
   * the group id) and "Save".
   */
  configureModal: '[data-testid="configure-modal"]',
  configureGroupTypeSelect: '[data-testid="configure-modal"] [data-testid="group-type-select"]',
  configureGroupCheckbox: (groupId: number) =>
    `[data-testid="configure-modal"] input[name="selectedGroups"][value="${groupId}"]`,
  configureSaveButton: '[data-testid="configure-save-button"]',
  /**
   * The unit Info sidebar's Settings tab access form: the same restriction type
   * select and group checkboxes, and its "Save" (the form's submit).
   */
  settingsGroupCheckbox: (groupId: number) =>
    `.sidebar-content input[name="selectedGroups"][value="${groupId}"]`,
  settingsAccessSaveButton: '.sidebar-content form button[type="submit"]',
  /** The status bar under the unit's title (draft / live badges, group access, discussions). */
  statusBar: '.unit-header-status-bar',
} as const;

/**
 * A template picker's radio, by its `value` (the boilerplate name, else the block
 * category — for the Advanced tile, the advanced block's category).
 */
export function componentTemplateOption(value: string): string {
  return `input[type="radio"][value="${value}"]`;
}
