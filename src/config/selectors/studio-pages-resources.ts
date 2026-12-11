/**
 * Pages & Resources in the authoring MFE. Unlike the Settings pages, this one is
 * NOT reachable from a Studio URL (Studio does not redirect
 * `/pages-and-resources/<key>`); it is served directly on the apps origin, so the
 * page object derives the authoring-MFE base from the course outline redirect and
 * never hard-codes the mount path.
 *
 * The app grid carries no per-app hook — a card is identified only by its
 * localized title — so an app is switched through its settings **modal**, reached
 * by its own route (`…/pages-and-resources/<appId>/settings`) and keyed on the
 * toggle's stable id (`#enable-<appId>-toggle`), never through the grid card.
 */
export const STUDIO_PAGES_RESOURCES_SELECTORS = {
  /** The page container — marks the MFE route as rendered. */
  page: 'main.container-mw-md',
  /** Shown instead of the grid when the session may not view this course's apps. */
  permissionDenied: '[data-testid="permissionDeniedAlert"]',
  /**
   * "View live" — links to the learner-facing course in the learning MFE: an
   * absolute URL starting with the learning MFE's configured URL
   * (`mfeUrls.learning`), so the authoring MFE's own `/course/` links never match.
   */
  viewLiveLink: (learningUrl: string) => `a[href^="${learningUrl}/course/"]`,
  /** One app's enable/disable switch inside its settings modal, by app id. */
  enableToggle: (appId: string) => `#enable-${appId}-toggle`,
  /** The app-settings modal's "Save" — the primary action; Cancel/close is tertiary. */
  modalSaveButton: '[role="dialog"] button.btn-primary',
  /**
   * "Hide discussion tab": the switch at the top of the Discussion app's
   * provider dialog (`…/pages-and-resources/discussion`). The Discussion app
   * has no `#enable-<appId>-toggle` of its own; this is its on/off control.
   * Switching it on first asks "Hide the discussion tab?" in a confirmation
   * modal whose primary button ("Ok") saves; switching it off saves at once.
   * Measured on Tutor `main` (2026-11-24).
   */
  hideDiscussionSwitch: '[role="dialog"] [data-testid="hide-discussion"]',
  hideDiscussionConfirmButton: '.hide-discussion-modal .pgn__modal-footer button.btn-primary',
  /**
   * "Flex Peer Grading": the one switch of the ORA settings modal ("Configure
   * Flexible Peer Grading", `…/pages-and-resources/ora_settings/settings`),
   * which the course offers once it holds an open response assessment. Saved
   * with the modal's `modalSaveButton`. Measured on Tutor `main` (2026-11-24).
   */
  flexiblePeerGradingSwitch: '[role="dialog"] #enable-flexible-peer-grade',

  /**
   * An app card's "Enabled" badge on the Pages & Resources grid (the card's
   * subtitle, present only while the app is on). Cards carry no app id, so the
   * badges are counted. Measured on Tutor `main` (2026-12-03).
   */
  gridEnabledBadge: 'main .pgn__card .pgn__card-header .badge-success',

  /**
   * "Configure discussions": the Discussion app's full-screen, two-step dialog
   * (`…/pages-and-resources/discussion`, then `…/discussion/configure/<provider>`
   * once Next is pressed). Measured on Tutor `main` (2026-12-03).
   */
  discussionDialog: '[role="dialog"].pgn__modal-fullscreen',
  /**
   * Step 1, "Provider selection": one card per provider, a radio whose
   * `aria-checked` marks the selected one ("Open edX", "Ed Discussion", …). The
   * cards carry no provider id; Next's route names the one selected.
   */
  discussionProviderCard: '[data-testid="appList"] [role="radio"]',
  discussionSelectedProvider: '[data-testid="appList"] [role="radio"][aria-checked="true"]',
  /** The dialog footer's primary action: "Next" on step 1, "Save" on step 2. */
  discussionPrimaryButton: '.pgn__modal-fullscreen .pgn__modal-footer button.btn-primary',
  /** Step 2's "Back", the footer's outline button. */
  discussionBackButton: '.pgn__modal-fullscreen .pgn__modal-footer button.btn-outline-primary',
  /**
   * Step 2's form: the in-platform provider's settings, or an LTI provider's
   * ("Consumer key", "Consumer secret", "Launch URL"; shown to global staff in a
   * course allowed to share personal data with LTI tools).
   */
  discussionOpenedxForm: '[data-testid="appConfigForm"] [data-testid="legacyConfigForm"]',
  discussionLtiForm: '[data-testid="appConfigForm"] [data-testid="ltiConfigForm"]',
  discussionLtiField: (name: 'consumerKey' | 'consumerSecret' | 'launchUrl'): string =>
    `[data-testid="ltiConfigForm"] input[id="${name}"]`,
  /** "Allow anonymous discussion posts to peers". */
  discussionAnonymousToPeersSwitch: '[data-testid="legacyConfigForm"] #allowAnonymousPostsPeers',
  /**
   * A course-wide topic's collapsible card, keyed by the topic's id (`course`
   * for "General"; a custom topic's id is the test's own); its header toggle,
   * and the topic-name field it reveals ("Topic name").
   */
  discussionTopicCard: (topicId: string): string =>
    `[data-testid="legacyConfigForm"] [data-testid="${topicId}"]`,
  collapsibleTrigger: '.collapsible-trigger',
  discussionTopicNameInput: 'input[id^="discussionTopics."]',
  /**
   * "Restrict discussions": the posting-restriction buttons (`disabled` = Off,
   * `enabled` = On, `scheduled` = Scheduled), the selected one carrying
   * `selected-button`, and the blackout periods the Scheduled option lists.
   */
  discussionRestrictionButton: (value: 'disabled' | 'enabled' | 'scheduled'): string =>
    `.discussion-restriction button[data-testid="${value}"]`,
  discussionRestrictionSelectedClass: 'selected-button',
  discussionBlackoutCard: '[data-testid="restriction-schedules"] .collapsible-card',
  /** One blackout period's date field (`startDate` / `endDate`), by its position. */
  discussionBlackoutDate: (index: number, field: 'startDate' | 'endDate'): string =>
    `[data-testid="restriction-schedules"] input[name="restrictedDates.${index}.${field}"]`,
  /** The stepper's "Settings" step, flagged when the form holds an invalid field ("Incomplete"). */
  discussionStepWithError: '.pgn__stepper-header-step.pgn__stepper-header-step-has-error',
  /**
   * The "Change configuration?" confirmation a Save asks for when the selected
   * provider is not the course's active one: the one ordinary (not full-screen)
   * dialog over the stepper, with "Cancel" (its close button) beside "Ok".
   */
  providerChangeDialog: '[role="dialog"]:not(.pgn__modal-fullscreen)',
  providerChangeCancel: '[role="dialog"]:not(.pgn__modal-fullscreen) .pgn__modal-close-button',

  /**
   * "Configure Live" (`…/pages-and-resources/live/settings`): the provider boxes
   * ("Zoom", "BigBlueButton"; hidden checkboxes carrying the provider id), the
   * LTI fields ("Consumer key", "Consumer secret", "Launch URL", "Launch Email"),
   * shown only in a course allowed to share personal data with LTI tools, and
   * the notice asking for that permission in their place. Saved with
   * `modalSaveButton`. Measured on Tutor `main` (2026-12-03).
   */
  liveDialog: '[role="dialog"]',
  liveProviderBox: (providerId: string): string =>
    `[role="dialog"] .pgn__selectable_box:has(input[name="provider"][value="${providerId}"])`,
  liveProviderBoxes: '[role="dialog"] .pgn__selectable_box:has(input[name="provider"])',
  liveSelectedProviderBox: '[role="dialog"] .pgn__selectable_box.pgn__selectable_box-active',
  liveField: (name: 'consumerKey' | 'consumerSecret' | 'launchUrl' | 'launchEmail'): string =>
    `[role="dialog"] input[name="${name}"]`,
  liveRequestPiiNotice: '[role="dialog"] [data-testid="request-pii-sharing"]',
  /** "We're having trouble…": the connection-error alert a dialog shows when it cannot load. */
  connectionErrorAlert: '[role="dialog"] [data-testid="connectionErrorAlert"]',
} as const;
