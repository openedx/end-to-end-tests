/**
 * The ORA staff grading MFE (`frontend-app-ora-grading`), served at
 * `{ORA_GRADING_MFE}/<ORA usage key>` and driven by the LMS
 * `/api/ora_staff_grader/` API.
 *
 * Measured on the MFE's `master` (2026-12-04, the frontend-platform build with
 * React Query) and read against its frontend-base conversion. Every label,
 * heading and column header is localized, and the MFE ships almost no
 * attributes of its own, so the anchors are the class names the MFE's own
 * components set (`review-modal`, `review-actions`, `grading-rubric-footer`,
 * …), the rubric's radio `name`/`value` (the ORA's own criterion and option
 * names, from its OLX), Paragon's structural classes, and the **request an
 * action fires**. Nothing here touches the page chrome (header, footer), which
 * the frontend-base shell replaces.
 */

/** Path (on the MFE host) of one ORA's submissions list, under the MFE's mount path. */
export function oraGradingPath(oraUsageKey: string, mountPath = '/ora-grading'): string {
  return `${mountPath}/${oraUsageKey}`;
}

/**
 * The grading status a submission's badge stands for, keyed by the Paragon
 * `Badge` variant the MFE gives it (`components/StatusBadge.jsx`,
 * `statusVariants`). The badge's text is localized; its variant is not.
 */
export const ORA_GRADING_STATUS_BY_BADGE = {
  'badge-primary': 'ungraded',
  'badge-success': 'graded',
  'badge-light': 'locked',
  'badge-warning': 'in-progress',
} as const;

export type OraGradingBadgeStatus =
  (typeof ORA_GRADING_STATUS_BY_BADGE)[keyof typeof ORA_GRADING_STATUS_BY_BADGE];

export const ORA_GRADING_SELECTORS = {
  /** The submissions list: a Paragon `DataTable` the MFE wraps in this class. */
  submissionsTable: '.submissions-table',
  /** The list's data rows (one per submission on the current page). */
  tableRow: 'tbody tr',
  /** A row's selection checkbox (the `DataTable`'s selection column). */
  rowCheckbox: 'input[type="checkbox"]',
  /** A row's (or the review header's) grading status badge. */
  statusBadge: '.badge',
  /** "View all responses": opens the review on every row of the list. */
  viewAllButton: 'button.view-all-responses-btn',
  /** "View selected responses (n)": opens the review on the selected rows. */
  viewSelectedButton: 'button.view-selected-responses-btn',

  /** The review modal (Paragon `FullscreenModal`), named by the ORA's title. */
  reviewModal: '[role="dialog"].review-modal',
  /** The review modal's close button ("Close"). */
  reviewClose: '.pgn__modal-close-container button',
  /** The header row above the response: who, status, points, actions. */
  reviewActions: '.review-actions',
  /** The learner's username (or team name) in the review header. */
  reviewUser: '.review-actions-username .lead',
  /** The review header's grading status badge. */
  reviewStatus: '.review-actions-status',
  /**
   * "Start grading" / "Override grade" / "Stop grading": the one primary button
   * among the header's actions (the rubric toggle beside it is outlined). The
   * MFE renders no such button while another staff member holds the lock.
   */
  gradingButton: '.review-actions-group > button.btn-primary',
  /** "Show rubric" / "Hide rubric": the outlined button beside it. */
  rubricToggle: '.review-actions-group > button.btn-outline-primary',
  /** "Load previous submission" / "Load next submission": the chevrons around "n of m". */
  previousButton: '.submission-navigation > button:first-of-type',
  nextButton: '.submission-navigation > button:last-of-type',
  /** The learner's text response, one card per prompt. */
  responseText: '.response-display-text-content',

  /** The rubric card ("Rubric"). */
  rubric: '.grading-rubric-card',
  /**
   * One option of one criterion: the radio's `name` is the criterion's and its
   * `value` the option's, both from the ORA's OLX rather than platform copy.
   */
  criterionOption: (criterion: string, option: string) =>
    `input[type="radio"][name="${criterion}"][value="${option}"]`,
  /**
   * A criterion's feedback box ("Add comments"), beside that criterion's
   * options. Paragon's `Form.Control` puts the MFE's class on the decorator
   * group around the `<textarea>`, not on the textarea itself.
   */
  criterionFeedback: (criterion: string) =>
    `.rubric-criteria:has(input[type="radio"][name="${criterion}"]) ~ * .criterion-feedback textarea`,
  /** The rubric's overall feedback box ("Overall comments"), wrapped the same way. */
  overallFeedback: '.rubric-feedback textarea',
  /** "Submit grade". */
  submitGradeButton: '.grading-rubric-footer button',

  /**
   * The MFE's confirmation dialogs (stop grading, override, close while
   * grading): a Paragon `AlertModal`. Its class of its own changes in the
   * frontend-base conversion, Paragon's does not.
   */
  confirmDialog: '[role="dialog"].pgn__alert-modal',
  /** The dialog's confirming (primary) and cancelling (tertiary) buttons. */
  confirmButton: '.pgn__modal-footer button.btn-primary',
  cancelButton: '.pgn__modal-footer button.btn-tertiary',
} as const;
