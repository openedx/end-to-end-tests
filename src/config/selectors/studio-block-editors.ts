/**
 * Deeper anchors in the authoring MFE's block editors (text, problem, video)
 * than {@link STUDIO_EDITOR_SELECTORS} covers: the editor header's title, the
 * problem editor's feedback, hints, settings cards and advanced (OLX) editor,
 * the video editor's fallback sources, handout and license, and the text
 * editor's image gallery and raw HTML editor. The same editor dialog opens over
 * a course unit and over a v2 library, so every anchor serves both.
 *
 * Measured on Tutor `main` with authoring `master` (2026-12-03). These editors
 * carry no test ids and label most controls with localized text, so the anchors
 * are classes the editors set themselves, input `name`/`value` attributes (option
 * values are the OLX/metadata keys, never copy), TinyMCE's per-field iframe ids,
 * and, where nothing else tells two controls apart, their order.
 */
const DIALOG = '[role="dialog"].pgn__modal-xl';

export const BLOCK_EDITOR_SELECTORS = {
  /**
   * The editor header's title. The plain title is a truncating element whose
   * `title` attribute holds the whole display name (the visible text may be cut
   * with an ellipsis).
   */
  title: `${DIALOG} .pgn__modal-header h2 [title]`,
  /**
   * While the title is being edited: the input's trailing "Save" (check) and
   * "Cancel" (cross) buttons, in that order.
   */
  titleCommit: `${DIALOG} .pgn__modal-header .pgn__form-control-decorator-trailing button`,
  /** The editor's own Save, the footer's primary button ("Save"). */
  save: `${DIALOG} .pgn__modal-footer button.btn-primary`,

  /**
   * A raw code editor (CodeMirror): the problem editor's advanced (OLX) editor
   * (`data-language="xml"`) and the text editor's raw HTML editor
   * (`data-language="html"`).
   */
  codeEditor: (language: 'xml' | 'html') => `#CodeMirror .cm-content[data-language="${language}"]`,

  // --- problem editor ----------------------------------------------------------

  /**
   * An answer row's "Toggle feedback" control (a `role="button"` collapsible
   * trigger, so it carries `aria-expanded`), by the answer's key (`A`, `B`, …).
   */
  answerFeedbackToggle: (key: string) =>
    `.answers-container .answer-option:has(input[value="${key}"]) [role="button"][aria-expanded]`,
  /** An answer row's "Delete answer" icon button (the row's only `<button>` icon). */
  answerDelete: (key: string) =>
    `.answers-container .answer-option:has(input[value="${key}"]) button.btn-icon`,
  /** The "is selected" feedback field of an answer: a TinyMCE iframe per answer key. */
  selectedFeedbackFrame: (key: string) => `iframe#selectedFeedback-${key}_ifr`,
  /** The Hints card's "Add hint" button (the settings column's only `add` button). */
  addHint: '.settingsWidget .settingsOption button.button-variant-add',
  /** Each hint's field: a TinyMCE iframe whose id starts `hint-`. */
  hintFrame: '.settingsWidget iframe[id^="hint-"]',
  /** "Show advanced settings": the settings column's one inline link button. */
  showAdvancedSettings: '.settingsWidget button.btn-link.btn-inline',
  /** A settings card: the settings column is there once the first one is. */
  settingsCard: '.settingsWidget .settingsOption',
  /** A settings card's header toggle while the card is collapsed (`aria-expanded="false"`). */
  settingsCardCollapsed:
    '.settingsWidget .settingsOption .settingsCardTitleSection [aria-expanded="false"]',
  /**
   * The Scoring card (`scoringCard`): its number inputs are "Points" (weight)
   * then "Attempts"; the checkbox is "Unlimited attempts".
   */
  scoringNumberInput: '.settingsWidget .scoringCard input[type="number"]',
  scoringUnlimited: '.settingsWidget .scoringCard input[type="checkbox"]',
  /**
   * The Show Answer card's select: the only select offering the `finished`
   * value (option values are the `showanswer` keys).
   */
  showAnswerSelect: '.settingsWidget .settingsOption select:has(option[value="finished"])',
  /**
   * The Reset card (`resetCard`): "False" then "True"; the chosen one is the
   * solid `btn-primary`, the other `btn-outline-primary`.
   */
  resetButton: '.settingsWidget .resetCard .resetSettingsButtons button',
  /**
   * The Time-between-attempts card's "Seconds" input: once open, the only card
   * holding a number input and no select (Scoring has its grading-method
   * select; Show Answer its own).
   */
  timerInput:
    '.settingsWidget .settingsOption:not(.scoringCard):not(:has(select)) input[type="number"]',
  /** "Switch to advanced editor": the first switch card's link button. */
  switchToAdvanced: '.settingsWidget .card:not(.settingsOption) > button.btn-link',
  /**
   * The confirmation the switch raises ("Convert to OLX?"), a medium modal, and
   * its primary button.
   */
  switchConfirm: '[role="dialog"].pgn__modal-md .pgn__modal-footer button.btn-primary',
  /**
   * The "No answer specified" warning a save raises when no answer is marked
   * correct (a Paragon alert modal): "Cancel" (tertiary) and "Ok" (primary),
   * which saves anyway.
   */
  noAnswerWarning: '[role="dialog"].pgn__alert-modal',
  noAnswerWarningCancel: '[role="dialog"].pgn__alert-modal .pgn__modal-footer button.btn-tertiary',
  noAnswerWarningOk: '[role="dialog"].pgn__alert-modal .pgn__modal-footer button.btn-primary',

  // --- video editor ------------------------------------------------------------

  /**
   * The Video Source widget: the first of the video editor's widgets with a
   * collapsible header (the preview card above it has none). Use `.first()`.
   */
  videoSourceCard: `${DIALOG} .video-editor > .collapsible-card:has(.collapsible-trigger)`,
  /**
   * Inside the Video Source widget: one row per fallback source ("Fallback video
   * URL"), its "Add a video URL" link button (the widget's only link button), and
   * "Allow video downloads" (its only checkbox).
   */
  videoFallbackInput: '.form-row input.form-control',
  /** Every text field in the widget, in order: "Video ID", "Video URL", then the fallbacks. */
  videoSourceField: 'input.form-control',
  videoAddFallback: 'button.btn-link',
  videoSourceCheckbox: 'input.pgn__form-checkbox-input',
  /**
   * The Handout widget's hidden file input: a `FileInput` placed directly in its
   * card body (the transcript widget's inputs sit deeper, in each language row).
   * A video with an edX video id also shows the Thumbnail widget, whose input is
   * placed the same way and comes first, so take the last match.
   */
  handoutFileInput: `${DIALOG} .collapsible-body > input.upload[type="file"]`,
  /**
   * The Transcripts widget: the card whose "Add a transcript" link sits in its
   * own `mt-2` row at the foot of the widget's stack (the handout and license
   * widgets put their link buttons straight in theirs).
   */
  transcriptsCard: `${DIALOG} .collapsible-card:has(.pgn__vstack > div.mt-2 > button.btn-link)`,
  transcriptAdd: '.pgn__vstack > div.mt-2 > button.btn-link',
  /**
   * Inside the Transcripts widget, one per transcript row: its language dropdown
   * (`selectLanguage-form-…`) and its actions menu toggle. The actions menu
   * lists "Replace", "Download", "Delete", in that order; "Delete" asks first,
   * and the confirmation's danger button deletes.
   */
  transcriptLanguageToggle: '[id^="selectLanguage-form"]',
  transcriptActionsToggle: '[id="dropdown-toggle-with-iconbutton-video-transcript-widget"]',
  transcriptActionIndex: { replace: 0, download: 1, delete: 2 },
  transcriptDeleteConfirm: 'button.btn-danger',
  /** The open dropdown's items: an unavailable language is `disabled`. */
  openMenuItem: '.dropdown-menu.show .dropdown-item',
  openMenuEnabledItem: '.dropdown-menu.show .dropdown-item:not(.disabled)',
  /** The License widget's "License Type" select (option values are the license keys). */
  licenseSelect: `${DIALOG} .collapsible-card select:has(option[value="creative-commons"])`,
  /**
   * The License widget's "License Details" checkboxes for a Creative Commons
   * license, in order: Attribution, Noncommercial, No Derivatives, Share Alike.
   */
  licenseDetailCheckbox: `${DIALOG} .collapsible-card:has(select option[value="creative-commons"]) input.pgn__form-checkbox-input`,

  // --- text editor image gallery -----------------------------------------------

  /** The image gallery ("Add an image"): a large modal of selectable cards. */
  imageGallery: '[role="dialog"].selection-modal',
  /** A gallery card, by the asset key its (hidden) radio carries. */
  imageGalleryCard: (assetId: string) =>
    `.selection-modal .pgn__selectable_box:has(input[type="radio"][value="${assetId}"])`,
  /** Every gallery card's radio — its value is the asset key. */
  imageGalleryRadio: '.selection-modal .gallery input[type="radio"]',
  /** The gallery's "Next" (primary). */
  imageGalleryNext: '.selection-modal .pgn__modal-footer button.btn-primary',
  /** The gallery's hidden upload input ("Upload a new image"). */
  imageGalleryUpload: '.selection-modal input.upload[type="file"]',
  /**
   * The image settings step: its dialog (holding the settings form), the alt
   * text field (`name="altText"`) and Save (primary).
   */
  imageSettings: '[role="dialog"]:has(.img-settings-form-container)',
  imageAltText: '[role="dialog"] input[name="altText"]',
  /** "This image is decorative (no alt text required)" (`name="isDecorative"`). */
  imageDecorative: '[role="dialog"] input[name="isDecorative"]',
  imageSettingsSave:
    '[role="dialog"]:has(.img-settings-form-container) .pgn__modal-footer button.btn-primary',
} as const;

/**
 * A component's display name in the unit page's legacy iframe — its header's
 * `.xblock-display-name`, under the block's own `data-usage-id`.
 */
export function unitComponentDisplayName(usageKey: string): string {
  return `.xblock-header-primary[data-usage-id="${usageKey}"] .xblock-display-name`;
}
