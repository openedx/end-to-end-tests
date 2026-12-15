# `src/fixtures/` — composition root

**Single responsibility:** wire the layers together for tests. Fixtures are the
composition root that hands specs ready-to-use page objects, API clients, the
data factory, and authenticated state (via the `AuthProvider` contract).

This is where Playwright's `test.extend` lives, so a spec can declare exactly the
capabilities it needs and receive fully-composed, typed objects.

One fixture is automatic rather than requested: `capabilityGate` skips a spec
whose tags name a capability the installation has not enabled (`@discussions` on
an install without discussions, `@mfe-authn` where `CAPABILITIES=-mfe-authn`).
Gating in one place is what keeps specs free of configuration logic — ADR-0002's
rule that skips live in fixtures, not test bodies.

Rules:

- Fixtures compose; they do not implement business logic themselves.
- **Fixtures own the skips.** Whether a spec can run on this target — no
  `COURSE_KEY`, a course without a unit of the needed shape, an undeclared
  capability — is decided here, so test bodies hold no conditionals. The
  `capabilityGate` fixture is `auto` and reads each test's own tags.
- Skip for _optional_ coverage; fail for _misconfiguration_. `courseKey` skips
  when unset but fails when the target lacks the course.
- **An installation setting is a capability, not a probe** (see
  [`docs/capabilities.md`](../../docs/capabilities.md)). Where a case depends
  on how the target is configured, or on content a default install lacks (the
  AuthZ migration mode, `SUPPORT_URL`, `ENABLE_CREATOR_GROUP`, a multi-org
  catalog, an intro video), the test carries that capability's tag and the gate
  decides. The stock half of each setting is on by default, so an undeclared
  target runs the stock case. The fixture that reads the setting keeps its probe
  as a check: it refuses an untagged test (`requireCapabilityTag`) and fails when
  the target contradicts the declaration (`capabilityContradicted`). A CI profile can then
  select exactly the cases its configuration enables. Every remaining skip is
  labelled with its kind (`// skip-kind:`), which `tests/conventions/skip-kinds.spec.ts`
  checks.
- Per-test identity where state is mutated: `courseLearner` provisions a fresh
  learner and installs its session over the project's shared storage state, so
  enrollment and completion tests are parallel-safe. `signedInLearner` does the
  same without needing `COURSE_KEY`, for cases that change the learner's own
  settings (the site language).
- **Worker-scoped state where creation is irreversible.** Studio offers no
  course-deletion API, so `authoredCourse` is a worker fixture: one course per
  worker, created on first use and reused by every Studio spec in that worker,
  idempotent per (run id, worker slot) so a restarted worker finds its
  predecessor's course. Only a spec whose subject _is_ course creation makes its
  own. `studio` (test-scoped) is the skip gate for the Studio tree.
- **One author per worker.** `workerAuthor` provisions the author the worker runs
  as and overrides the `storageState` option so `page` and `request` load it
  (`.auth/author-worker-<n>.json`). The platform ends a user's other sessions on
  every sign-in (`PREVENT_CONCURRENT_LOGINS`), so a shared author would have
  workers logging each other out; `studioAuthorSession` normally completes Studio
  SSO silently off the loaded state and only re-logs-in through the UI to recover
  a decayed session. The admin stays shared: `adminPage`, `adminApi`,
  `newOrgCreator` and `taxonomyAdmin` hold the `withAdminSession` lock for the
  whole test, and the default grant reuses the `setup` admin session where it is
  still alive.
- **A whole-test admin hold is marked `forWholeTest`.** A fixture that holds
  `withAdminSession` around its `use()` passes `{ forWholeTest: true }`. The lock
  is not reentrant, and a fixture set up after another fixture's `use()` does
  not run inside it, so without the mark a later fixture that needs the lock
  briefly (`enrollLearner` without `self-enrollment`) waits on its own test's
  hold until the stale-lock takeover, long past the test timeout. With the mark
  it fails at once: list the brief fixture first in the test signature, as
  TC-00045 lists `enrolledCourse` before `adminDashboardPage`. Brief holds need
  no mark; nested calls inside `work` fail fast and concurrent ones
  (`Promise.all`) wait their turn.
- **Learners for the LMS half of a Studio case.** `newLearner()` provisions a
  fresh learner per call on a request context of its own (the author's `request`
  must stay the author's), disposed when the test ends. `enrollLearner` enrolls
  one: on the learner's own session where learners may enroll themselves
  (`self-enrollment`, on by default), otherwise through the admin with
  `force_enrollment`. Only a spec about a learner enrolling themselves calls
  `enrollInCourseViaApi` directly, and it carries the `@self-enrollment` tag.
- **Two content courses per worker.** `contentCourse` (seeded past-start with
  subsection gating on) is where the authoring round-trip specs build content —
  each builds its own section (`ownSection` / `authorSection`) and never touches
  another's — and `futureCourse` keeps a default 2040 start for future-dated
  publish and cross-course-paste cases. Both are worker-scoped and are the
  round-trip budget's two content courses, distinct from `authoredCourse` (which
  the settings specs move around). `authoringCourse` is a **fresh, empty** course
  per test, for building the outline through the UI where unambiguous
  `.first()`/`.last()` card lookups matter.
- **A round-trip learner is never the author's page.** `roundTripLearner` (and
  `roundTripLearners`, `futureCourseLearner`, `authoringCourseLearner` /
  `authoringCourseLearners`) each provision a fresh account enrolled in the
  matching course, holding **their own** browser context and request — the
  author's `page`/`request` are untouched, or `PREVENT_CONCURRENT_LOGINS` would
  evict one of the two sessions.
- **A staff API session for the global-staff-only reads.** `adminApi` hands a
  spec a superuser API context (Studio SSO completed) under the admin-session
  lock, for the few author-side actions the author cannot do — reindexing a
  course, reading the staff-only `reindex_link`.
- **Video completion needs an HTML5 source, and never the real bytes.**
  `videoUnit` picks, by structure (the Blocks API's `student_view_data` for
  `video`), a unit with a video the suite can drive, and skips when the course
  has only YouTube-hosted videos — separately from `completionUnits`, so a
  course without one loses only the video coverage. `stubVideoSources` routes
  the chosen units' HTML5 source URLs on the test's `page` to the bundled clip in
  `assets/short-clip.webm` (regenerated by `scripts/generate-video-clip.mjs`),
  so completion coverage does not depend on wherever a course's media is hosted
  being reachable from the runner.
- **Cohort fixtures need session auth.** The LMS cohort views are Django
  session-auth, not JWT: drive them from a fresh `loginSession` on a throwaway
  context, not the author's JWT-only session (see the `api/` README /
  `studio-auth-resilience.md`).
- **The instructor is the author.** The `instructor*` page fixtures bind the
  dashboard's tab page objects to the author's `page`; `contentCourse`'s seed
  grants the author the `data_researcher` role and lets beta testers in early;
  `gradedProblemWithWrongAnswer` arranges a graded problem a `roundTripLearner`
  has answered wrong (through `page.request`, after `studioAuthorSession`).
- **Certificates need a course, a learner and the platform switch.**
  `certificateCourse` (worker) is seeded so certificates can be issued;
  `certificateLearner` enrolls a fresh learner `honor` on its first enrollment;
  `certificateGenerationEnabled` flips the platform-wide switch through a fresh
  admin `loginSession` under the admin lock, and skips without an admin account.
  A test on another course takes `platformCertificates` and calls
  `ensureEnabled(courseKey)` itself. Never rely on an earlier test having
  flipped the switch: each CI shard is a fresh installation.
- **The library admin is the author, and libraries are seeded per test.**
  `seededLibrary` (a published text / problem / video / PDF block, a unit, a
  subsection, a section and a collection) and the empty `authoringLibrary` are
  built on `page.request` and torn down best-effort (`LIB-001`);
  `legacyLibrary` needs `content-libraries-v1`. Second actors are course
  creators from `studioColleague`. Because v2 writes rotate the Studio session
  and the API SSO handshake corrupts a stale one, library specs call
  `resyncStudioAuthor()` (a browser re-sync) before their course writes and take
  their learner from the deferred `roundTripLearnerLater` /
  `authoringCourseLearnerLater`; `ownSection` / `authorSection` build first and
  handshake only on a 302 (`buildWithAuthorWriteSession`).
- **Notification recipients are fresh; the other actors are a cast.**
  `notificationRecipient(options)` provisions a new learner in `contentCourse`
  per call (preferences set first when given), because what a recipient has
  received is the assertion and preferences are per user; call it twice for a
  subject and a sentinel. `forumCast('poster' | 'moderator')` is one account per
  part per worker (the `rbacCast` rule: a part is a role); the moderator is
  granted `Moderator` by the worker author and confirmed from its own session.
  Every learner carries `notificationTray`, `notificationPreferences` and
  `discussions` page objects bound to its page, and
  `openSidebarDiscussions()`, which opens the in-unit sidebar and returns the
  same app as it renders there; `notificationTray` alone is the author's, on
  the test's `page`, for staff recipients. `mailboxLearner(options)` is a
  `notificationRecipient` registered at a fresh inbox of the configured mailbox
  provider, which it also hands over (`@email-inbox` specs only).
- **The forum UI needs the topic sync.** `forumCourse` is `contentCourse` once
  its topic list names `course` (polled under `contentPublish`); the
  discussions MFE loaded before that offers no topic and cannot post.
  `forumUnit` adds a published unit and waits for its in-context topic;
  `oraUnit` adds a unit with a staff-graded ORA (`@ora`).
- **ORA staff grading grades the test's own ORA.** `oraSubmissions(count)` is
  `oraUnit` with a response from each of `count` fresh learners and their
  submission uuids. It is gated by `@ora-grading`, and fails (rather than
  skips) where the platform has the staff grader turned off for the course,
  which contradicts the declaration. The grader is the worker author
  (`oraGradingPage`); `oraSecondGrader` is the instructor cast's `staff`
  member, granted course staff for the test, for the contested-lock case.
- **Effort estimates need a course with no video.** The platform gives up on
  estimating a whole course when any video lacks a duration, and the suite's
  authored videos have none, so `videoFreeCourse` is a third worker course —
  built lazily, only by workers that run a case asking for it — that never
  holds a video. `videoFreeSection` builds on the author's browser session and
  `videoFreeCourseLearner` reads it.
- **The advanced-component matrix has a course of its own.**
  `advancedModulesCourse` is another lazy worker course whose
  `advanced_modules` only the matrix writes, and each case only adds its module
  to it, so "not offered before, offered after" holds and no other spec's
  picker changes. `advancedModulesLearnerLater` is provisioned after the case's
  Studio writes.
- **A profile needs an adult learner, and privacy needs a second one.**
  `profileLearner` is `courseLearner` with an adult year of birth (without one
  the platform keeps a profile private), and `profileViewer` is another fresh
  learner on its own request context, whose reading of the account decides a
  visibility case.
- **Course e-mail is switched on for one course.** Where the platform's
  `BulkEmailFlag` is off, `courseEmailEnabled` turns it on with course
  authorization still required and authorizes the content course alone (Django
  admin, under the admin lock), so no other course gains e-mail. Where the flag
  already requires authorization, only the course is authorized. Where e-mail
  is already on for every course, nothing is written: a new flag row requiring
  authorization would take e-mail away from every other course. Rows are left
  in place: configuration rows are history, and the content course is the
  suite's own. `courseEmailFor` does the same for one course of the test's own
  (an `authoringCourse`).
- **The certificate auto-generation switch is locked.** Every
  `certificateLearner` holds the `certificate-auto-generation` lock shared;
  `certificateSwitch` holds it exclusively, starts from the switch off, turns it
  on only when the test asks, and turns it off afterwards.
  `certificateAutoGeneration` adds a learner of its own, and
  `certificateAvailableDateField` turns the switch on for Studio's certificate
  date fields. `oraTeamSwitch` holds the ORA team-submissions switch the same
  way, under its own lock; both are built on `holdSwitch`.
- **Instructor-dashboard roles come from a cast.** `instructorCast(part)` is one
  plain account per part per worker (`staff`, `limitedStaff`,
  `discussionAdmin`, `teamMember`), enrolled nowhere and granted its role by
  the test that reads it. It depends on no worker course on purpose: building
  `contentCourse` mid-worker for it broke the author's next Studio write.
- **Aspects' Reports tab is read with a real LMS session.** Its LMS views
  accept only a session, which the worker author's JWT-first browser lacks, so
  `reportsViewer(courseKey)` grants the cast's `staff` member `staff` on the
  course and hands back a `ReportsPage` on the member's own page (the grant is
  revoked at teardown), and `adminReportsPage` is the superuser's. A
  `ReportsPage` records the embed traffic from the moment the tab opens and is
  detached when the test ends, because a cast member's page outlives it.
- **Superset access cases take throwaway accounts.** `supersetColleague` is a
  new account with its own LMS session and browser, granted its course role (if
  any) before it first signs in to Superset, which caches what a user may see at
  sign-in. `reportsViewer` also closes the tabs its Superset link opened.
- **In-context metrics are read by a Studio colleague.** `inContextViewer(courseKey)`
  is a `studioColleague` granted course `staff`, with the outline, unit page,
  Analytics sidebar and authoring sidebar objects on its page: the plugin's LMS
  calls need the LMS session the worker author's browser lacks.
- **An Aspects pipeline case starts from an empty course.** `analyticsCourse`
  is an `authoringCourse` with a graded subsection (a multiple-choice and a
  numerical problem, then an HTML5 video) and an ungraded HTML-only one,
  published; nobody has acted in it, so its charts read only what the test does.
- **Special exams need a timed exam.** `timedExam` turns timed exams on in an
  `authoringCourse`, publishes one time-limited subsection and waits for the
  CMS worker to register it (`special-exams` capability).
- **A visitor's About page.** `signedOutVisitor.aboutPage` reads the catalog's
  About page on a signed-out context, for what an author published.
- **A second device is another browser.** `newSignedOutBrowser` opens fresh,
  signed-out contexts on demand, each optionally in a browser language of its
  own (`locale`), for the language cases: a browser's own language, and an
  account's language reaching a browser it was not chosen in.
- **Teams live in the content course.** `teamsCourse` writes one open topic
  (`e2e-teams`) into its `teams_configuration` when missing; learners create
  teams in it, and teams accumulate, since a learner cannot delete one.
- **Platform-wide state one case changes and others rely on takes a named
  lock.** `named-lock.ts` is a cross-worker reader/writer lock with a
  heartbeat (`withSharedLock` / `withExclusiveLock`): the cases that need the
  state left alone hold it shared, the case that changes it holds it
  exclusive. It is always taken _outside_ `withAdminSession`, which stays the
  inner lock around the admin write itself.
- This is the only layer that reaches across all the others.
