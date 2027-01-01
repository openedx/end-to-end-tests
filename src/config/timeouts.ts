/**
 * Centralized timeout budgets, in milliseconds.
 *
 * Every wait in the suite derives from one of these named constants — there are
 * no fixed `sleep`/`waitForTimeout` calls (ADR-0002, stability rules). Adjusting
 * a category here changes it everywhere, and each value is justified so it can be
 * reviewed rather than copy-pasted.
 */
export const TIMEOUTS = {
  /** Whole-test budget. */
  test: 60_000,

  /**
   * How long a case waits for a platform-wide switch it shares with others
   * (`src/fixtures/named-lock.ts`). The certificate switch's holders are
   * certificate cases, each inside the five-minute `contentTest` budget, so a
   * waiter is given most of that before it fails naming who held the lock. The
   * lock fixtures add it to the waiting case's own budget.
   */
  sharedLockWait: 240_000,

  /** A single web-first assertion (`expect(...)`) retry budget. */
  expect: 10_000,

  /** A single action (click, fill, press) budget. */
  action: 15_000,

  /** A navigation (`goto`, `waitForURL`) budget - MFEs can be slow to hydrate. */
  navigation: 30_000,

  /**
   * Budget for one content block to register completion after it is brought into
   * view. The platform marks an HTML block complete only after it has been
   * visible for its own dwell delay (`data-mark-completed-on-view-after-delay`,
   * 5s on a default install), so this must comfortably exceed that delay plus the
   * round trip of the resulting completion call.
   */
  blockCompletion: 20_000,

  /**
   * How long to give an overlay that may never come before deciding it will not.
   * The course-home tour dialog mounts only after the outline's own user-tour
   * request resolves, and only for a first visit, so a page object cannot assert
   * it into existence: it waits this long for it and otherwise moves on. Kept
   * short because every returning-user visit pays the full budget.
   */
  optionalOverlay: 5_000,

  /**
   * One attempt at clicking a component's button in the Studio unit iframe,
   * which is retried. A click on a visible button takes about two seconds at most
   * on CI; one that started while the list was reloading may never finish, so it
   * is given up early and started again.
   */
  iframeClickAttempt: 5_000,

  /**
   * Whole-test budget for the spec that works through an entire course. Every
   * HTML block costs the platform's dwell delay, so this scales with the course:
   * the demo course's 264 HTML blocks alone account for around 22 minutes.
   */
  courseCrawlTest: 2_700_000,

  /**
   * Whole-test budget for specs that work through course content. View-based
   * completion costs the platform's dwell delay per block, so a spec covering a
   * handful of units takes minutes rather than seconds.
   */
  contentTest: 300_000,

  /**
   * Budget for a Studio course re-run to finish. The copy runs as a Celery task
   * on the CMS worker; an empty course takes a few seconds, a populated one
   * proportionally longer.
   */
  courseRerun: 120_000,

  /**
   * Budget for a course export or import task to reach its terminal state. Both
   * run on the CMS worker; the export of an empty course took about two seconds
   * when measured, so this is headroom for a populated course and a busy worker.
   */
  courseTransfer: 180_000,

  /**
   * Budget for the worker-scoped course fixture (`authoredCourse`) to provision
   * its course: one Studio API call plus the search that makes it idempotent.
   */
  studioSetup: 60_000,

  /**
   * Budget for a Studio settings page to answer the write its save bar triggers
   * (`PUT course_details`, `POST course_grading`). Comfortably above `action`
   * because several authoring workers save at once on a shared CMS, and the save
   * button is a stateful control that mounts with the save bar.
   */
  studioSettingsSave: 30_000,

  /**
   * Budget for a heavy Studio content write to answer — a clipboard paste, which
   * re-stages a whole unit's or component's OLX under a new parent. Measured well
   * under `studioSettingsSave` on an idle install, but on the shared CI CMS a
   * paste under load was seen to run past 30 s, so it gets its own roomier budget
   * (a plain create still uses the shorter ones).
   */
  contentWrite: 60_000,

  /**
   * Budget for an authoring change to become visible to a learner. The LMS
   * serves learner-facing structure from the block-structure cache, rebuilt by a
   * Celery task the platform schedules with a countdown
   * (`BLOCK_STRUCTURES_SETTINGS.COURSE_PUBLISH_TASK_DELAY`, 30 s on Tutor);
   * measured lags on an idle install ran from about one second (publishing a
   * unit) to 29 s (a release-date or visibility change). CI shares one CMS
   * worker between this task, re-runs, exports and grading, so this is four
   * times the measured maximum. Every learner-side reading after an authoring
   * change polls under this budget; none of them waits a fixed time.
   */
  contentPublish: 120_000,

  /**
   * Budget for a score an LTI tool posts through AGS to reach the learner's
   * Progress: the score is saved and published as a grade synchronously, and
   * the subsection grade is then recomputed by the LMS's grading task (Celery).
   * About 3 s on an idle local install; in CI, on an LMS worker shared with the
   * rest of a shard, more than 30 s (both AGS cases timed out there once at 30 s,
   * 2026-11-19), so the budget matches the other worker-task waits.
   */
  ltiGradePublish: 120_000,

  /**
   * An LTI launch reaching the tool once the browser has started it: the OIDC
   * login, the platform's authorization redirect and the form post of the
   * `id_token`, three round trips through the LMS. They take a few seconds; the
   * budget is a navigation's, since each hop is one.
   */
  ltiLaunchReceived: 30_000,

  /**
   * Budget for a component editor's Save to be answered (`POST /xblock/<id>` with
   * the block's content) — the CMS renders the block's author view in the same
   * request, which is slow on a busy worker.
   */
  xblockEditorSave: 30_000,

  /**
   * Budget for an instructor-dashboard background task (report generation,
   * rescore, score override, certificate generation) to finish and for its
   * effect to be readable. These run on the LMS Celery worker: measured on an
   * idle install, every report on a course of a few learners was listed within
   * a second of being queued, a rescore or override landed in about one second,
   * and a certificate reached `downloadable` in 2.3 s — but a per-learner report
   * on the 697-learner demo course took 3 min 43 s, and CI shares the worker
   * with grading and publishing. Suite courses hold a handful of learners, so
   * this is ample headroom; readings poll under it and report their last value.
   */
  instructorTask: 120_000,

  /**
   * Budget for a content-library item (block, unit, collection) to show up in
   * the library MFE's search results after it is created or edited. Library
   * search is Meilisearch, indexed by the CMS on write: on an idle install a
   * new block was searchable on the first poll, but CI's single Celery worker
   * also runs publishes, re-runs and exports, so this is headroom for the
   * indexing task to be picked up late. Readings poll under it.
   */
  librarySearch: 60_000,

  /**
   * Budget for a course block linked to a library item to report an update
   * (`ready_to_sync`) after the library item is published. Measured at 1.4 s on
   * an idle install (the link is recomputed on publish, synchronously enough);
   * the budget covers a loaded CMS. Readings poll under it.
   */
  librarySync: 30_000,

  /**
   * Budget for a legacy-library → v2-library migration task to reach a terminal
   * state. Runs on the CMS Celery worker: a two-block legacy library migrated
   * in 4.1 s when measured; sized like `courseRerun`, which shares the worker.
   */
  libraryMigration: 120_000,
  /**
   * The course Libraries "Review Content Updates" tab catching up with a
   * downstream that already reports `ready_to_sync`. The tab counts the course's
   * entity links, and a newly added library block's link row is created by a
   * Celery task (`handle_create_xblock_upstream_link`); its card also needs the
   * block in the course search index. Both queue behind other work. Measured
   * 2026-09-16 on Tutor `main`: ~30 s in a fresh course, past 60 s while other
   * publishes queue ahead of it (LIB-002); a reload-poll under this budget
   * passed at 4.8 min worst case.
   */
  libraryReviewIndex: 120_000,

  /**
   * Budget for a taxonomy import to reach a usable state — `POST
   * taxonomies/import/` returns the created taxonomy synchronously (measured
   * well under a second for an 8-tag file on an idle Studio), so this is headroom
   * for a busy CMS and the follow-up org assignment. Sized like `studioSetup`
   * because it runs once per worker at fixture setup.
   */
  taxonomyImport: 60_000,

  /**
   * How long the authoring MFE takes to show an error for a failed taxonomy
   * request. Its query client retries through `shouldRetryQuery`: up to three
   * retries with TanStack Query's doubling pause (1 s, 2 s, 4 s), and none on a
   * Studio-session error. Measured on Tutor dev: the alert appeared 8.1 s after
   * opening `/taxonomy/abc/competencies`, past a single assertion's `expect`
   * budget. Set to 20 s to leave room for a busy CMS.
   */
  taxonomyQueryError: 20_000,

  /**
   * Budget for an AuthZ course-authoring migration to settle after a waffle
   * override is saved. Where a target migrates automatically the work happens
   * **inside** the admin request — measured 2026-09-17 on Tutor `main`: a
   * seven-role course migrated in 131 ms within a 1.64 s save, and the run
   * record and role assignments were readable the moment it returned. This is
   * therefore headroom for a loaded CMS, not the normal path: the wait polls the
   * migration run's status and returns its last reading on failure.
   */
  rbacMigration: 30_000,

  /**
   * Budget for a notification to reach its recipient's list after the action
   * that causes it — a forum post or response, a notify-all post, a course
   * update, an ORA submission or staff grade. The platform fans out on a Celery
   * task (the LMS worker for forum and ORA events, the CMS worker for course
   * updates): measured 2026-09-23 on an idle Tutor `main`, every type arrived in
   * 0.26–0.5 s. CI shares both workers with publishing, whose fan-out already
   * runs 25–35 s there, so this is headroom for the task to be picked up late.
   * Readings poll under it and report the rows they last saw.
   */
  notificationDelivery: 60_000,

  /**
   * Budget for a forum post (or its deletion) to be reflected in the discussion
   * API's `text_search`. The forum indexes into Meilisearch on write and
   * Meilisearch applies it asynchronously: measured 2026-09-23 on an idle Tutor
   * `main`, a new post was found on the first query. This is headroom for a
   * busy search service; readings poll under it.
   */
  forumSearch: 30_000,

  /**
   * Budget for a notification e-mail to reach the suite's mailbox after the
   * action that causes it: the notification fan-out, an edx-ace send over SMTP,
   * and the provider's API seeing it. Measured 2026-09-24 on Tutor `main` with
   * Mailpit: 3 s for an immediate-cadence mail. Only the **first** immediate
   * mail per user is sent at once — later ones inside the platform's buffer
   * (`NOTIFICATION_IMMEDIATE_EMAIL_BUFFER_MINUTES`, 15 on Tutor `main`) are
   * batched — so each e-mail case uses a fresh mailbox learner. The headroom is
   * for a shared CI worker and an external provider's polling.
   */
  emailDelivery: 120_000,

  /**
   * Budget for an Aspects dashboard embedded in the instructor dashboard's
   * Reports tab to load: the tab asks the LMS for a guest token, the LMS asks
   * Superset to mint it, and the iframe fetches its first chart data (its filter
   * options). Measured 2026-09-27 on Tutor `main` with Aspects 5.0.0: a few
   * seconds from selecting the tab. The headroom is for Superset's first request
   * after start, which warms its caches, on a shared CI runner. It is also the
   * budget for any one Superset exchange a page waits on: a dashboard's filter or
   * chart queries after a tab or filter change, a Superset page load, and Studio's
   * in-context dashboard request.
   */
  supersetEmbed: 60_000,

  /**
   * Budget for a learner's action to show in an Aspects chart: the xAPI
   * statement is logged, Vector ships it to ClickHouse, the materialized views
   * update, and Superset answers the replayed query with its cache bypassed.
   * Measured 2026-09-27 on Tutor `main`: about 2 s to ClickHouse and 3–10 s to
   * the chart. A new course's name reaches the dashboards' course filter on a
   * dictionary refresh up to 120 s later (32 s measured), which the first
   * reading of a fresh course waits on too. The rest is headroom for a shared
   * CI runner; every reading polls under it and reports its last value.
   */
  analyticsPipeline: 180_000,

  /**
   * Per-test budget for an Aspects pipeline case: build and publish a course
   * (`contentPublish`), wait for Superset to know the new course and then for the
   * learner's action to reach a chart (two `analyticsPipeline` waits at most),
   * with the browser work of both actors on top.
   */
  analyticsTest: 600_000,
} as const;
