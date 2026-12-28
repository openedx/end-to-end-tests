# Conventions

Living companion to [ADR-0002](docs/decisions/0002-core-principles.rst) and
[ARCHITECTURE.md](ARCHITECTURE.md). These are the day-to-day rules for writing
tests in this suite.

## Files and naming

- Specs: `tests/<domain>/<feature>.spec.ts` (e.g. `tests/lms/auth/login.spec.ts`).
- Page objects live in the matching domain folder, **one per surface** the
  platform renders, not one per spec: `src/pages/<domain>/<surface>.page.ts`
  (`catalog.page.ts` serves both `discovery.spec.ts` and `enrollment.spec.ts`).
- Component objects for something rendered _inside_ a surface — an XBlock in a
  unit — use `*.block.ts` beside their page (`courseware/problem.block.ts`).
- Setup projects: `*.setup.ts`.
- One `*.spec.ts` covers one Feature — focused coverage of a single capability.
  To extend the suite, add a new spec under the relevant domain composing existing
  page objects, steps, and fixtures.

## Adding a Feature spec

The layers exist so a spec reads as a sequence of intentions, not of selectors.
Build outwards in this order, and stop as soon as the layer you need already
exists — most new coverage adds only the last two steps.

**1. Anchors → `src/config/selectors/<surface>.ts`.** One module per surface. Give
every anchor a comment naming the localized string it stands in for, so a reader
can trace the spec back to its test case without the suite depending on copy.

```ts
export const CATALOG_SELECTORS = {
  /** Header link to the catalog — the sheet's "Discover New" link. */
  navCatalogLink: 'a.nav-link[href$="/courses"]',
} as const;
```

**2. State → `src/api/<resource>.ts`.** A typed client for whatever the platform
knows about the thing under test. This is what the spec will _assert_ on: an API
answer is numeric or an enum, so it survives both translation and MFE re-skinning.
Throw `ApiError` with an actionable message on an unexpected response.

**3. Behaviour → `src/pages/<domain>/<feature>.page.ts`.** Locators and
single-surface actions. Page objects **never assert** — they navigate, click and
fill, and wait for the state change their action causes (a response, a URL change),
never for a fixed time.

**4. Multi-surface flows → `src/steps/<flow>.ts`.** Only when a journey crosses
page objects (enroll through the catalog; complete a unit). A step that cannot do
its job **reports why** — returning the blockers, as `completeUnit` does — rather
than throwing or, worse, quietly succeeding.

**5. Composition → `src/fixtures/index.ts`.** Add a fixture so the spec receives a
finished object. Put any `skip` here too: a course without the content a spec needs
is a fixture concern, and it keeps conditionals out of the test body. Distinguish
"not configured" from "misconfigured": `courseKey` skips when `COURSE_KEY` is
unset but **fails** (via `assertCourseAccessible`) when it names a course the
target does not have, because that is an operator error, not optional coverage.

**6. The spec → `tests/<domain>/<feature>.spec.ts`.** One Feature per file. Each
test carries its stability tier, any capability tag, `@authenticated` if it reuses
the captured session, and a `testId(...)` annotation when it maps to a BTR case.

```ts
test(
  'enrolls a learner from the course About page',
  { tag: ['@smoke', '@authenticated'], annotation: testId('TC-00008') },
  async ({ request, config, courseAboutPage, courseLearner }) => {
    await courseAboutPage.goto(courseLearner.courseKey);
    await courseAboutPage.enroll(courseLearner.courseKey);

    // The UI drove the action; the API decides whether it worked.
    expect(await isEnrolled(request, config, courseLearner.courseKey)).toBe(true);
  },
);
```

Then add the accessibility gate for any surface the spec visits
(`await checkA11y(page, { label: 'course-about' })`) and run `npm run check`.

### The division that matters

**The UI drives the action; the API decides the outcome.** Reserve UI assertions
for cases where the rendering _is_ the thing under test — a completion marker
appearing, a form's error state — and keep them structural. Everything else, ask
the platform.

## Locators

Prefer stable, user-facing locators. **Never match on the target's displayed
(localized) text** — installations run in different languages, so text-based
locators break under a different site language. Priority order:

1. **Stable attributes / roles** — `name` / `id` / `href` attributes, or
   `getByRole('<role>')` **without** a localized `name`, and the relationships
   ARIA already declares (`aria-controls`, `aria-labelledby`, landmarks).
2. **Structure** — language-independent CSS scoped from a stable container (a
   landmark, a form, a dialog, a list and its items).
3. **Existing test IDs** — `getByTestId(...)` only where the app already ships
   one and nothing above identifies the element.

We do not want test IDs in the platform's frontend code. When an element cannot
be told apart from its neighbours, or a selector for it is flaky, the upstream
ask (in `docs/findings.md` or an issue) is a **structural** change that
disambiguates it — a semantic element or role, a landmark or labelled region, a
unique `name`/`id`, an ARIA relationship — never a new `data-testid`. Such
changes help assistive technology as well as the suite.

Do **not** use `getByText`, `getByLabel`, `getByRole(..., { name: '<literal>' })`,
`toContainText('<literal>')`, `hasText`, `:has-text()`, etc. against platform copy.
Matching a value the test itself supplied (a generated username, a name you typed)
is fine — that is your own, language-independent data. The rule is enforced by
`tests/conventions/no-displayed-text.spec.ts` and detailed in
[ARCHITECTURE.md](ARCHITECTURE.md#locators-never-depend-on-displayed-text).

Avoid brittle selectors (deep CSS/XPath chains, nth-child, generated class names).

## Assertions and stability

- Use **web-first, auto-retrying** assertions (`await expect(locator).toBeVisible()`),
  not manual polling.
- **Never compare a value read from the UI against a value fetched separately
  beforehand.** Platform state (grades, completion) is recomputed asynchronously,
  so two readings taken at different moments can straddle an update and disagree
  when nothing is wrong. Take both readings together inside `expect.poll(...)`,
  then restate the comparison as an equality so a real failure names both values.
- **No fixed sleeps.** Never use `waitForTimeout`. Wait for a condition, and take
  timeout budgets from `src/config/timeouts.ts`.
- **`count()` does not retry.** In a spec, prefer `toHaveCount` or `expect.poll`.
  In a page object or step, branching on `count()` is acceptable only after an
  explicit wait for the container it is counted in (`waitFor({ state: 'attached' })`
  on the block, a response the content follows), never straight after navigation.
- Specs **own the assertions** that decide pass/fail. Page objects and steps
  perform actions and navigation; they don't assert outcomes.
- Tests must be **parallel-safe**: each test owns its context and identity and
  makes no assumptions about order or shared mutable state.

## Test data

- Generate **deterministic, unique-per-run** data (e.g. a unique suffix per test)
  so parallel runs don't collide.
- Set up state through **portable mechanisms** — documented public APIs or a
  documented, idempotent seeding step — never one operator's private fixtures.
- Prefer creating data via `src/api/` factories over driving the UI, except when
  the UI flow is the thing under test.
- Obtain a sign-in-able learner via `provisionLearnerAccount(request, config)`
  (`src/accounts/`), never by assuming a target auto-activates. The configured
  `ACCOUNT_BACKEND` decides how the account clears email validation, so specs stay
  the same across targets.

## Authoring-to-learner round trips

Studio specs that author content and then check what a learner sees follow one
shape. Read `skills/openedx-e2e/references/studio-auth.md` for the session mechanics behind
these rules.

- **One test, both halves.** Author through `src/api/` (`buildSection`,
  `authorProblem`/`authorHtml`/`authorVideo`, the `xblock`/`clipboard`/`cohorts`
  clients), drive the one action under test through the page object, and assert
  the learner's reading — Blocks API, course-home outline, `navigation`,
  `progress`, `problem_check` — in the **same** test. The UI drives; the API
  decides pass/fail.
- **A content spec creates a section, never a course.** There is no
  course-deletion API, so courses accumulate. Take a worker course from a fixture
  (`contentCourse` / `futureCourse` for shared reads, `authoringCourse` for a
  fresh per-test course) and build a uniquely-named **section** inside it. Two
  content courses per worker is the budget; do not create a course in a spec body.
- **Two actors, two contexts.** The learner is a different user, so it gets its
  own browser context and `request` (`roundTripLearner(s)`, `futureCourseLearner`,
  `authoringCourseLearner(s)`) — never sign a learner in on the author's `page`.
- **Same user, browser + API in one test → `page.request`, not the `request`
  fixture.** A separate `request` context for the author is evicted by the
  browser's own session work and the heal cannot outrun it; `page.request` shares
  the live browser jar. (See `tests/studio/home/course-lifecycle.spec.ts`.)
- **LMS session-auth views (cohorts, instructor dashboard) need a fresh login.**
  They are Django session-auth, so a JWT-only context is redirected to login and
  the write surfaces as **HTTP 405**. After the browser authoring is done, open a
  throwaway `newCleanRequestContext(playwright.request)`, `loginSession` as the
  worker author, drive those calls there, and dispose it.
- **Poll every learner reading after a publish.** The block-structure rebuild runs
  on a delay (`COURSE_PUBLISH_TASK_DELAY`, ~30 s locally and longer on a shared CI
  worker), so a learner read taken right after a publish can precede it. Poll under
  `TIMEOUTS.contentPublish`, and give a round-trip spec the `TIMEOUTS.contentTest`
  describe-level budget so the wait cannot trip the per-test timeout.
- **Advanced components (legacy XBlocks).** Eight modules are offered by the
  Advanced tile with no Advanced Settings entry (`DEFAULT_ADVANCED_MODULES`), so
  "listing it made it appear" can only be shown for the opt-in ones; a default
  module's row shows listing it is accepted and the tile still offers it. The
  tile's radios carry the category as their `value`
  (`StudioUnitPage.addAdvancedComponent`). A block's learner result is read from
  its own LMS handler (`src/api/xblock-handler.ts`: poll and survey
  `get_results`, the word cloud's state, a conditional's content), never its
  copy. Blocks that point at third parties (Google calendar and documents, LTI,
  the recommender's CDN scripts) are configured and checked by attribute, never
  waited on. `advanced_modules` is course-level, so the matrix has a worker
  course of its own (`advancedModulesCourse`) and each case only adds to it.
- **Copy/paste is a server-side clipboard.** The content-staging API
  (`src/api/clipboard.ts`) holds the clipboard per user with no browser grant, so
  a copy can be an API call and the paste the UI action under test.

## Instructor-dashboard round trips

The LMS instructor dashboard is the instructor-dashboard MFE
(`/instructor-dashboard/<course>/<tab_id>`, `verawood` onward — gated by the
default-on `instructor-dashboard` capability, which older releases opt out of).
Its specs live in `tests/lms/instructor/` and follow the authoring round-trip
rules above, plus:

- **The instructor is the worker author.** A course's creator holds its
  `instructor` and `staff` course roles, so instructor specs run in
  `studio-author` on the worker's `page`; the learner is a `roundTripLearner`.
  The seeds also grant the author the course `data_researcher` role, which
  report generation requires and a creator does not get by default.
- **The v2 instructor API accepts the JWT.** `/api/instructor/v2/…` rides
  `page.request` — no throwaway `loginSession` context, unlike the cohort views.
  The **Django admin** is still session-auth: the platform-wide certificate switch
  is flipped on a fresh admin `loginSession` context under `withAdminSession`.
- **Reach a tab by URL, prove it by its link.** Tab titles are localized; the
  API's `tabs[].tab_id` and URL are not. `instructorDashboard.tabLink(courseKey,
tabId)` is the "this tab is offered" assertion.
- **The request an action fires is the discriminator.** The MFE ships no test
  ids (`INSTR-001`), so several controls are located by position. Every
  page-object action waits for the exact instructor-API request it must cause and
  returns the response; a spec asserts that response's `results`, never a toast.
- **Wait for the conjunction, never a clock.** `generate` hands back no task id
  and `instructor_tasks` lists only running tasks (`INSTR-002`), so a task is
  done when none of its type is listed **and** its effect is readable (for a
  report: a download not in the listing taken before the request)
  (`waitForInstructorTask`, `waitForReport`, `waitForLearnerProgress`), under
  `TIMEOUTS.instructorTask`; every wait returns its last readings for the failure
  message rather than throwing.
- **A report about content needs the collected block structure.** Publish, then
  wait until the learner's Blocks API serves the unit before queuing a
  problem-responses report; queued earlier, the task fails with no trace
  (`INSTR-007`).
- **The learner's oracles** are `progress` (`subsections[].problem_scores`,
  `num_points_earned`, `due` — extensions included; `certificate_data.cert_status`),
  `isEnrolled`, and the Blocks API (beta early access). The course-home dates API
  does not list the assignment (`INSTR-004`).
- **Certificates** use the worker `certificateCourse` and a per-test
  `certificateLearner` enrolled `honor` on its first enrollment (an existing
  audit enrollment is not moved). Specs are tagged `@certificates` and take
  `certificateGenerationEnabled`, which skips without an admin account.
- **The auto-generation switch is shared state, so it is locked.**
  `certificates.auto_certificate_generation` is a platform-wide waffle switch:
  turned on, a passing learner's certificate is issued without a request, which
  changes every other certificate case's premise. Every `certificateLearner`
  holds the `certificate-auto-generation` lock shared, and `certificateSwitch`
  holds it exclusively, starts from off, turns it on only when the test asks
  and turns it off afterwards (`src/fixtures/named-lock.ts`). Never flip the
  switch outside that fixture. The ORA team-submissions switch is held the
  same way (`oraTeamSwitch`, its own lock); both share one `holdSwitch`.
- **The tab set is the platform's rule table, not the sheet's list.** Which
  tabs a role is offered follows `serializers_v2.py` (course staff do not get
  Course Team unless they are Discussion Admins; Certificates, Special Exams and
  Reports are deployment options). `expectedInstructorTabs` restates those
  rules for one viewer and the preconditions the test itself set up (an ORA,
  course e-mail, a Data Researcher grant, declared capabilities); a tab no API
  predicts is listed as tolerated with its reason, never matched by a
  wildcard. The dashboard's `tabs[]` and the nav's links are read together.
- **Role readings come from a cast.** `instructorCast(part)` is one plain
  account per role per worker, enrolled nowhere (a course-team grant enrolls
  it), granted its one role on the course the test reads. Keep casts free of
  worker-course dependencies: a cast that built `contentCourse` mid-worker made
  the author's next Studio write redirect to sign-in.
- **A 200 does not mean every row took.** The team, allowance and cohort writes
  report a per-identifier `success` / `error` inside a 200, so a spec reads the
  list back (`listCourseTeam`, `listAllowances`, `listCohortsV1`) rather than
  trusting the status or a toast.
- **Course e-mail is sent by course staff with their own LMS session.** The
  communications MFE reads session-authed views the worker author's JWT-only
  browser cannot, so the sender is a mailbox learner granted `staff`, which also
  makes it the "staff" recipient. Target separation uses the sentinel rule: the
  learner's copy proves the send ran before the staff inbox is read, once.

## Library round trips

Content libraries v2 are the library-authoring MFE (`/library/<lib key>`, the
`content-libraries` capability, declared on `main` and `verawood`) and the
`/api/libraries/v2/` API; legacy `library-v1:` libraries and the migrator are
behind the opt-in `content-libraries-v1`. Their specs live in
`tests/studio/library/` and follow the authoring round-trip rules above, plus:

- **The library admin is the worker author.** Creating a library makes its
  creator the admin, so library specs run in `studio-author` on the worker's
  `page`. Second actors — a member, an unaffiliated Studio user — are **course
  creators** provisioned per test (`studioColleague`) on their own contexts:
  `allow_public_read` grants a plain learner nothing (measured), so a learner is
  never the "other user" of an access case.
- **Everything here is Studio-session-authed.** The v2 API answered the
  author's Studio session cookie with no JWT in the jar (measured, plan §1.2),
  so library reads and writes ride `page.request` — the browser's own session.
  Legacy `POST /library/` and the course-side `POST /xblock/` (the import, the
  section build) are session-authed too, and 302 to sign-in when that session
  is gone.
- **Never run the API SSO handshake from a spec.** v2 library writes rotate the
  Studio session on the context that makes them, and `establishStudioSession`
  _corrupts_ a session whose LMS half a provisioned learner has left stale — a
  seeded library plus a learner in one test 302s on its first legacy write. The
  recipe: seed on `page.request`, re-sync **once through the browser**
  (`resyncStudioAuthor`) before any course write, do the course writes, and
  provision the learner **last** (`roundTripLearnerLater` /
  `authoringCourseLearnerLater`). Fixtures on the plain `request` context build
  first and handshake only after a write has actually 302'd
  (`buildWithAuthorWriteSession`). A separate-identity context is not an escape:
  its sign-in evicts the worker author.
- **Reach by URL, prove by the fetch.** `LibraryPage.goto(key, tab)` waits for
  the MFE's `GET <lib>/`; that response is the "this surface really renders"
  assertion of a gated spec. Every page-object action waits for the v2 request it
  must cause and returns the response; the spec asserts the API afterwards
  (`has_unpublished_changes`, `collections[]`, `children/`, `hierarchy/`,
  `downstreams/<usage>`) and the rendering only where the rendering _is_ the case
  (a card under the test's own title, a two-step confirmation, a `disabled`
  switch).
- **Imports and sync.** `POST /xblock/` with `library_content_key` needs
  `category` (500 without it); the downstream list URL-encodes the course key.
  The unit page's "Update available" reads the downstream directly; the course
  Libraries "Review Content Updates" tab is fed by the search index and lags
  `ready_to_sync` under load (`LIB-002`) — use `waitForReviewCard`, on a fresh
  per-test course. A customized block's preview offers "Keep course content" in
  place of the sync as its primary; the dialog reads the footer structurally.
- **Libraries accumulate.** `DELETE <lib>/` is 500 once a library ever held a
  container ([`LIB-001`](docs/findings.md), filed as
  [edx-platform#39117](https://github.com/openedx/openedx-platform/issues/39117));
  teardown tries, annotates, and relies on run-unique slugs. Every list a spec selects from — the course picker, an outsider's
  `listLibraries`, the migration destination step — is **paginated**, so filter
  by the library's title or slug before selecting; never trust `.last()` or the
  first page.
- **Both halves, both states.** A reuse case publishes the course section and
  ends in the learner's context (`waitForLearnerBlock`, then the rendered unit,
  under `contentPublish`); an update is accepted for one library change and
  declined for the next, each read back from the learner. Public read is asserted
  on **and** off from the other user's context and picker.
- **a11y.** One gate per new surface; the library MFE's serious debt is
  `LIBRARY_A11Y_BASELINE` (`LIB-004`), applied to library scans only.

## Tagging, the authoring sidebar, and course files

Epic 11 covers the Verawood authoring sidebar, content tagging, the Files page,
textbooks, updates and upload agreements. A few rules keep this coverage
deployment-agnostic and stable.

- **The admin owns taxonomies.** Managing a taxonomy (import, assign to an org,
  export, delete) is staff-only, so it runs under the admin-session lock
  (`withAdminSession`). `workerTaxonomy` seeds a shared taxonomy for the
  tag-drawer specs, and `taxonomyAdmin` signs the admin into Studio in its own
  browser and holds the lock for the whole test (its `page.request` is the same
  session, used for the content-tagging API and cleanup; `competencyTaxonomyAdmin`
  wraps it). Other fixtures take the lock only briefly: `workerTaxonomy`,
  `authoringTaxonomy` and `competencyTaxonomySeeder` for each seed and teardown,
  `competencyAdminApi` for each `asAdmin` call an API-only `@competencies` case
  makes, and `staffTaxonomyColleague` through `adminLms` for each staff grant and
  revoke.
  A read-only check of a Competency taxonomy needs no admin in the test.
  `competencyTree` and `competencyScrollTree` hand it a taxonomy that the worker
  fixtures `seededCompetencyTree` and `seededCompetencyScrollTree` seeded once,
  holding the admin lock only for the seed and the teardown. The test opens it as
  the worker author, whose `authoredCourse` in the suite org gives the role that
  makes it visible.
  Never combine `taxonomyAdmin` with any of them in one test — the lock is not
  reentrant and the two deadlock; the taxonomy-page cases seed their own
  taxonomies through the UI or through `taxonomyAdmin.seed`. For the same reason,
  never call `competencyAdminApi.asAdmin` while the test holds the lock some other
  way, or take the lock inside an `asAdmin` call.

- **`object_tags` is the tag oracle.** The UI drives the tag drawer; the
  `content_tagging/v1/object_tags/` API decides whether a tag stuck. A course is
  tagged by its **course key**, a block by its usage key. The drawer opens from a
  card's "Manage tags" kebab (outline) or the Align rail (unit page / component);
  a component's drawer is reached through the unit page's legacy iframe.

- **The Files page filters client-side.** Search, sort and the type filter act
  over the already-loaded asset set, so the oracle is the rendered card/row count
  for the test's own uploads (keyed by asset id, an attribute) alongside the
  `/assets/<key>/` API. Cards carry `grid-card-<assetId>`; list rows expose no
  per-asset attribute, so they assert by count. The sort/filter modal's radios
  are hidden behind a clickable `.pgn__selectable_box`.

- **Upload agreements are gated statically.** `AGREEMENT_GATING` is an MFE-config
  value the LMS serves (five-minute cache), so it cannot be toggled per run; CI
  declares it and the suite only seeds the rows (`seededUploadAgreements`, once
  per worker through the LMS Django admin) and accepts them
  (`acceptedUploadAgreements`, the author's own `POST agreement_record`).
  `agreement_record.is_current` is the oracle. Gating is **global to the target**,
  so it is not only the upload cases that meet it: while an agreement is
  outstanding the MFE disables the whole Files page, down to the view toggle and
  every row. The `filesPage` fixture therefore takes `acceptedUploadAgreements`
  itself, and no Files spec has to remember to.

  A case whose premise is "this user has accepted nothing yet" needs its own
  throwaway user: acceptance is per user and permanent, so asserting it of a
  worker-scoped identity passes once and fails on every retry.

## Roles and permissions (RBAC)

The `tests/rbac/` tree drives `openedx-authz`: the Roles and Permissions
console, the legacy role matrix, the migration in both directions, and Studio
under AuthZ. It is gated on the `rbac` capability and, for anything that moves a
waffle override, an admin account.

- **Accounts come from the worker's cast, not from a fresh registration per
  case.** `rbacCast(part)` provisions one account per _part_ — `instructor`,
  `staff`, `courseAdmin`, `libraryUser`, `outsider`, … — on first use, and every
  spec in the worker shares them. This is a correctness rule as much as a cost
  one: a full run of the tree used to provision ninety-odd accounts, which put
  it past the platform's registration and sign-in limits, and the failures that
  produced (slow Studio Home renders, dead sessions, `waitForURL` timeouts in the
  authn MFE) looked like anything but rate limiting.
- **A part is a role, so reuse cannot surprise a case.** An account only ever
  plays the part it is named for, so `cast('staff')` holding `staff` in three
  courses changes nothing about what `staff` may do in the course under test.
  `outsider` is granted nothing, anywhere, by anyone — several cases read its
  emptiness as the assertion.
- **Take a throwaway account (`studioColleague`) when the case needs a history
  of its own**: one it deactivates (TC-00649), or one whose exact role list it
  asserts on a scope other specs also write to (the console's assign-role and
  audit cases).
- **Seeding roles is idempotent.** `seedScopeAssignments` treats the API's
  `user_already_has_role` as the wanted state; anything else still raises.
- **Scopes, not targets.** A course-level waffle override names one course and an
  organization-level one names an organization the run created, so this tree
  never changes what another spec sees. Migration is a one-way door for a
  scope's roles, so the transition cases build their own course (or
  organization) and roll it back when they end.

## Notifications and discussions

The `tests/lms/notifications/` and `tests/lms/discussions/` trees cover the
notifications tray, the preference centre, notification e-mail and the course
forum. They run in `studio-author`: the worker author is the course's
instructor and staff, the actor behind notify-all posts, course updates and ORA
grades. A few rules keep them honest.

- **The recipient is fresh; the other actors are a cast.** What a recipient has
  received is the assertion, and preferences are per user, so every case takes
  a new learner from `notificationRecipient()` (or `mailboxLearner()`). The
  learners who post, respond or moderate are `forumCast('poster' |
'moderator')`, one account per part per worker (the `rbacCast` rule).
- **The recipient's own list decides; the tray is the second reading.**
  `waitForNotification` polls the recipient's `/api/notifications/` under
  `notificationDelivery` and returns the row it matched and every row it read.
  The spec then shows that row in the tray (`notificationTray.row(id)`).
- **Match on the test's own content, never on "the newest row".**
  Notifications for posts, notify-all posts and course updates fan out to every
  enrolled learner, and the list has no course filter. Match a forum type with
  `aboutThread(type, threadId)`: it uses the row's link, because a merged row
  keeps the older post's `thread_id`. Match ORA types with `aboutOra`, and a
  course update by its unique text.
- **Absence needs a sentinel.** "Nothing arrives" cannot be shown by waiting a
  fixed time. `checkNotificationAbsent` waits until a second recipient has
  received the same notification, and only then reads the subject's list. The
  mail version waits for the sentinel's mail, then reads the subject's inbox
  once.
- **Seen and read are different states.** Opening a tray tab sends `mark-seen`,
  which is all the unseen count counts. Clicking a row or "Mark all as read"
  sends `read`, which clears unread dots and leaves the count alone.
- **Preconditions are preferences.** New posts and questions are off in the tray
  by default; the sheet's "Given I've turned ON …" is a preference the case sets
  first. Threads are created **following** (`createThread`'s default), because
  the platform notifies an author only of threads they follow.
- **The forum UI needs the topic sync.** A fresh course's topic list is filled
  by a task after creation, and the discussions MFE loaded before it cannot
  post. Take `forumCourse`, or `forumUnit` for an in-context topic.
- **Mail is an opt-in oracle.** Cases whose assertion is the mail itself carry
  `@email-inbox` and take `mailboxLearner`. A mail is recognised by what it
  links to (`linkingTo`), never by its copy. Only a learner's first immediate
  mail is sent at once, so each case waits for exactly one mail per learner.

## Site chrome and learner pages

The header, footer, landing page and the learner's own pages (dashboard,
profile, course home, courseware tools) are covered from `tests/lms/chrome/`,
`tests/lms/catalog/`, `tests/lms/course-home/`, `tests/lms/courseware/`,
`tests/lms/dashboard/`, `tests/lms/profile/`, `tests/lms/teams/` and
`tests/lms/i18n/`. A few rules keep this coverage portable while the
frontend-base conversion moves apps between frontends.

- **Three chrome generations, one set of blocks.** A page's header and footer
  come from the frontend-base shell, the legacy `frontend-component-header`, or
  its learning header, and which apps use which is changing release by release.
  `HeaderBlock` and `FooterBlock` read all three through union anchors
  (`src/config/selectors/chrome.ts`), and `HeaderBlock.generation()` says which
  one a page rendered. Nothing lists apps by generation.
- **Configuration is the oracle for what the chrome offers.** A Help link exists
  iff `SUPPORT_URL` is set, the catalog link iff discovery is on, Order History
  iff `ORDER_HISTORY_URL`. `chromeCase.read()` reads the configuration from
  where the rendered generation reads it (the app's `mfe_config`, or the shell's
  site config), and specs compare the rendered links with it — never with a
  sheet's list of labels, which describes one provider's theme.
- **Known chrome defects are keyed to what rendered.** `KNOWN_CHROME_DEFECTS`
  ties each defect to the generation, width and scenario that have it;
  `chromeCase.expectKnownDefects` marks the test an expected failure only
  there, so a marker lifts itself when the page moves to a frontend without the
  defect. `@frontend-base` stays reserved for markup only the shell renders
  (its legal line, its language menu).
- **One viewport table.** Responsive cases take their sizes from
  `src/config/viewports.ts`, each on one side of a breakpoint the frontends
  switch on, and assert structure: nothing scrolls sideways, every promised
  link is reachable (visible, or behind the menu toggle or the narrow legacy
  header's account menu), cards fit. Logo sizing
  compares the pages of one install with each other; there is no pixel
  baseline (ADR-0002).
- **Privacy is decided by someone else.** A profile or certificate visibility
  case reads the account or certificates through a second learner
  (`profileViewer`); the owner always sees everything. A profile stays private
  until its account has an adult year of birth (`profileLearner` sets one).
- **Session-only learner APIs take the learner's own context.** Bookmarks and
  teams accept a session or Bearer token, not a JWT alone; the learner's
  signed-in context has both. The dashboard's unenroll and the progress tab's
  certificate request are Django form views that also need CSRF.
- **Platform switches are scoped.** Course e-mail is turned on for the content
  course alone (`courseEmailEnabled`: the flag with course authorization still
  required, plus one authorization), or left as it is where the install already
  has it on for every course, and the certificate switch is locked (see
  "Instructor-dashboard round trips").
- **Read the stored language without the language cookie.** The LMS copies the
  language cookie a signed-in request carries into `pref-lang` before
  answering, so a read on any context holding one reports the cookie, and an
  old one would reset the preference. `storedLanguagePreference` reads it with
  the browser's session and no language cookie; the cookie is read on its own.
- **A language is its code, never its name.** The shell's language menu marks
  each name, and its toggle's label, with the language's `lang`
  (`LanguageMenuBlock`), so a case picks from what the menu offers and reads
  what it shows as current by code. A page's `<html lang>` and `dir`, the
  language cookie, `pref-lang` and the LMS's `Content-Language` are the other
  readings.

## Analytics (Aspects)

The `tests/aspects/` tree, `tests/lms/instructor/reports.spec.ts` and the
in-context specs under `tests/studio/` cover Aspects: the instructor
dashboard's Reports tab, the Superset dashboards it embeds or links to, and
Studio's in-context metrics. They are gated on `analytics` (plus
`analytics-pii` for the Individual Learner dashboard and `analytics-in-context`
for Studio). A few rules keep a reading honest.

- **The viewer has its own LMS session.** Aspects' LMS views (`/aspects/…`)
  accept only a session, which the worker author's JWT-first browser lacks. So
  the Reports tab is read by `reportsViewer(courseKey)` (the instructor cast's
  `staff` member, granted course staff for the test), the in-context sidebar by
  `inContextViewer` (a Studio colleague), and a Superset-role case by
  `supersetColleague`. The worker author only builds the course.
- **The chart-data replay is the oracle.** The embed or Superset page sends
  its own `POST /api/v1/chart/data`. The page object records that request
  passively, and `replayChartData` sends it again, changing nothing but
  `force: true`, on the same guest token or Superset session. Its rows are the
  reading. This is not interception (ADR-0003): nothing is routed or
  fulfilled, and the query is the dashboard's own. Every replay body comes
  from `replayBody`, which copies the captured body and sets `force` and
  nothing else.
- **Readings come from an empty course.** A pipeline case builds
  `analyticsCourse`, where nobody has acted, so the reading after the test's
  action is exactly what the action produced, and is asserted as a number.
  Where the staff viewer's own visits put a figure in first (an active count,
  a performance row), the case reads it before the action and asserts the
  exact change, never just "went up".
- **Poll with `waitForAnalytics`, with the cache bypassed.** An event takes
  Vector, ClickHouse's materialized views and a dictionary refresh to reach a
  chart. `waitForAnalytics` re-reads under `analyticsPipeline` and returns the
  last reading instead of throwing, so the failure names what the chart said.
  A cached chart answer can hide a new event, which is why every replay forces.
- **Wait for Superset to learn the course.** The dashboards filter by the
  course's **name**, which reaches Superset on a dictionary refresh after the
  course is created. `openReportsDashboard` and `openCourseComparison` replay
  the filter until it lists the course, then load again, because a dashboard
  loaded before that sends no chart queries.
- **Superset access cases take throwaway accounts.** Superset caches which
  courses a user may see when the user signs in. So a case that asserts a
  user's roles or row-level security takes a fresh `supersetColleague`,
  granted its course role before its first sign-in. A cast member who signed
  in for an earlier test would still see that test's courses.
- **Superset is reached only through the LMS.** Its URL is the `superset_url`
  the LMS reports, held to the same-site rule at runtime. The suite has no
  Superset or ClickHouse credentials; a user signs in through the LMS's OAuth
  sign-on (`signInToSuperset`) like an instructor would.
- **No chart titles.** A chart is found by its tab's asset layout id, its viz
  type and its metric labels (`src/config/aspects-charts.ts`), and a dashboard
  by its slug before the locale suffix. Titles are translated, and chart and
  dashboard ids differ per install. A key that no longer matches fails and
  lists the charts that were there. A chart's row is found by the test's own
  key where the row carries one (a problem's usage key in its link), since
  Aspects can store a row before it knows the name (`ASPECTS-010`).
- **In-context metrics follow the LMS's answer.** Which dashboard Studio embeds
  for an element is the `superset_in_context_dashboard` response for that
  element's key, which `AnalyticsSidebar` returns from every open. Element lists
  are asserted by the test's own display names and usage keys.

## Tags

Domain decides the folder; everything else is a tag. Tags drive Playwright
project selection (`--grep`) and make failures legible to non-technical readers.

- **Stability tier:** `@smoke` (critical path), `@regression` (broader depth).
- **Pure logic:** `@unit` (no browser/target; runs in the `unit` project).
- **Capability:** `@discussions`, `@teams`, `@notes`, `@mfe-authn`, … —
  gates coverage on what the installation has. `src/config/capabilities.ts` is
  the authoritative vocabulary; a tag must match an entry there.
  [`docs/capabilities.md`](docs/capabilities.md) describes each one: what it
  means, which specs it gates, the releases known to support it, and where CI
  turns it on. Add a new capability there too; `tests/config/capabilities-doc.spec.ts`
  fails until you do. A tag that names a capability is **enforced** —
  the `capabilityGate` fixture in `src/fixtures/` reads each test's own tags and
  skips it where that capability is not enabled, so the tag is the whole of the
  contract — while any other tag is only a filter. Most capabilities are off until
  declared; the `DEFAULT_ON_CAPABILITIES` (the stock surfaces and stock settings
  listed in `docs/capabilities.md`) are on unless turned off with a `-` prefix.

  **An installation setting a case depends on is a capability, not a probe.**
  Where a case describes one configuration of the target (the AuthZ migration
  mode, whether `SUPPORT_URL` is set, `ENABLE_CREATOR_GROUP`) or content a
  default install lacks (a second organization in the catalog, an intro video),
  tag it with that capability. Do not have a fixture skip it after probing the
  target. The fixture that reads the setting keeps the probe as a check: it
  refuses a test without the tag (`requireCapabilityTag`) and fails one whose
  target contradicts the declaration (`capabilityContradicted`). Where a case
  needs the setting off, the two halves are a mutually exclusive pair whose
  stock half is on by default. Declaring the other half replaces it. Tags, not
  probes, then decide what a run covers, which is what lets a CI profile
  (`.ci/profiles.json`) select exactly the cases its configuration enables.

  Every remaining conditional skip carries a `// skip-kind:` label on the line
  above: `capability`, `suite-config` (the suite's own configuration lacks an
  admin account, an account, or `COURSE_KEY`) or `content` (the configured
  course lacks content of the needed shape). There is deliberately no label for
  "the target is configured differently": that case gets a capability instead.
  `tests/conventions/skip-kinds.spec.ts` enforces the labels.

  `@frontend-base` marks coverage that only makes sense in the `frontend-base`
  shell (`main` onward): its chrome's a11y debt, markup only it renders. It is
  **not** a version switch — a journey that merely passes through the shell stays
  ungated and matches both headers with a selector union (see
  `src/config/selectors/account-menu.ts`). Reach for the tag only when the two
  models need mutually exclusive assertions.

  A capability gates the coverage that is _about_ the optional feature, not every
  spec that happens to pass through it. Where the feature is one of two routes to
  the same place, give the journey a step that takes whichever route the target
  offers and leave those specs ungated — `locateCourseInCatalog` does this for
  catalog search (`@catalog-search`), so discovery and enrollment coverage runs on
  an install with no search field while the search specs themselves skip. A gated
  spec should assert the feature's surface is really present, so a target that
  declares a capability it does not have fails rather than passing vacuously.

- **MFE / subsystem:** `@mfe-account`, `@mfe-learning`, `@mfe-authoring`,
  `@mfe-instructor-dashboard`, `@mfe-catalog`, `@mfe-learner-dashboard`,
  `@mfe-profile`, … —
  filters the suite to one micro-frontend. `@mfe-authn` is also a capability, so
  apply it only to coverage that genuinely needs the authn MFE — not to specs
  that drive sign-in through the account backend's flows.
- **Authenticated:** `@authenticated` — the spec runs in the `lms-learner` project
  (which depends on `setup`); the anonymous `@smoke`/`@regression` projects exclude
  it. The project loads the captured learner storage state, and specs that only
  read (`session`, `profile`) use it as is. Specs that **change course state**
  (enroll, complete, grade) request `courseLearner`, which provisions a fresh
  learner for that test and installs its session in place of the shared one, so
  parallel tests never share an enrollment. That costs one registration per test —
  see the README's rate-limit section.

- **Author:** `@author` — the spec runs in the `studio-author` project (depends on
  `setup`) as the worker's own author (`workerAuthor`), whose session is valid on
  Studio and the LMS; the anonymous projects exclude it. A spec that signs a
  browser in as the **admin** takes the `adminPage`/`newOrgCreator` fixtures,
  which hold the cross-worker admin lock — never sign the admin in from a test
  body. Every Studio spec also carries `@studio`, the
  capability that gates the tree, and `@mfe-authoring`. Studio specs act on the
  worker-scoped `authoredCourse` unless creating a course is the thing under test:
  **there is no course-deletion API, so a Studio spec never creates a course it
  does not have to.**

Apply tags with the `tag` option:

```ts
test('the LMS landing page loads', { tag: '@smoke' }, async ({ page }) => {
  /* ... */
});
```

## BTR test-case IDs

Tests that correspond to a case in the BTR Release Test Plan carry that case's ID
explicitly — as a `test_id` annotation of the form `TC-0000X`, never inferred from
the title. Build it with the `testId` helper so typos fail fast:

```ts
import { testId } from '../../../src/reporting';

test('signs in with valid credentials', { tag: '@smoke', annotation: testId('TC-00003') }, ...);
```

Two always-on reporters read the annotation: the coverage reporter maps each
`test_id` to its outcome and reports annotation coverage every run
(`test-results/btr-coverage.json`), and the run-detail reporter records per-case
specs, notes and timing with the run's metadata (`test-results/btr-run.json`).
Both are local files; CI opt-in publishing to the per-release BTR results sheets
is described in `src/reporting/README.md`.

## Timing report

Every run also writes `test-results/timings-tests.csv` (one row per test attempt)
and `test-results/timings-steps.csv` (one row per recorded step), each row stamped
with the run's start time, target URL and CI shard (empty locally) for import into
a spreadsheet or database and comparison across runs. Nothing to do in a spec: Playwright records
the durations; the reporter reshapes them. Wrapping a long flow in
`test.step('…')` gives it a named row in the steps file.

## Known upstream defects

When a test case describes behaviour the platform does not yet deliver, write the
spec against the **intended** behaviour and mark it so the report stays honest.
Two markers exist and they do different jobs:

- **`test.fail()` — a defect we expect to be fixed.** The body runs on every run
  and is expected to fail. The day the fix lands the body passes, Playwright
  reports an _unexpected pass_ and fails the run, and that is the signal to drop
  the marker. Put the issue URL in the reason and add an `issue(...)` annotation
  next to the `test_id`:

  ```ts
  test(
    'clears the search in a single click',
    {
      tag: '@regression',
      annotation: [testId('TC-00016'), issue('https://github.com/openedx/…/issues/160')],
    },
    async ({ catalogPage }) => {
      test.fail(true, 'The clear-search button needs two clicks: https://github.com/…/160');
      /* ... */
    },
  );
  ```

- **`test.fixme()` — a body that cannot run yet.** Nothing in the platform will
  flip it: the course content lacks what it needs, or the mechanism has no
  automatable path (an ORA that needs peers, an LTI launch to a third party). Use
  the **declaration form** so Playwright skips it before any fixture runs — an
  in-body `test.fixme(true, …)` still provisions a learner, enrolls and fetches
  the outline, then skips, which spends the registration rate limit for nothing.
  Say why in a comment above it:

  ```ts
  // 100% completion is unreachable: the course holds ORA, LTI and custom-JS problems.
  test.fixme(
    'completes every unit in the course',
    { tag: ['@regression', '@authenticated'], annotation: testId('TC-00022') },
    async ({ courseOutline }) => {
      /* ... */
    },
  );
  ```

  Before reaching for `fixme`, check whether the mechanism is drivable after all:
  a video with an HTML5 source is completed through the platform's own `<video>`
  element (`VideoBlock.watchToEnd`), with the bytes served from the suite's
  bundled clip so no third-party host is involved. Only a YouTube-only video is
  out of reach.

The coverage reporter reads both the same way — an expected failure or a `fixme`
counts as `skipped` for its BTR case, so a case with passing siblings shows as
`partial` — and treats an unexpected pass as a failure so a stale marker is
visible. A declarative `test.fixme` carries no reason Playwright can report, so
add `knownGap('why')` beside the `testId` and `issue` annotations; the results
sheet then says why the case is held back instead of "fixme (no reason
recorded)". How the reason opens decides how a BTR test-plan sheet reads the
case: lead with the finding id (`knownGap('PLAT-008: …')`) and the case is
exported as `failed`, as an expected failure is (an `issue` link alone does not
do that); open with "Suite gap" when the hold is something the suite lacks, and
it stays `partial` / `unverified` even if the text cites a finding. Do **not** instead soften the assertion to match the buggy behaviour, and
do not work around a defect with `force`. Where a workaround is genuinely needed
to reach _other_ coverage, put it in the page object with a comment naming the
issue, and keep a separate `test.fail` test on the broken path itself.

### When the sheet and the platform disagree

Decide which one is right before writing the assertion.

- **Defect — the sheet is right.** The BTR case describes the behaviour we want
  and the platform does not deliver it. Assert the case's expectation, mark it
  `test.fail` with `issue(...)`, and record the finding in `docs/findings.md`.
  Never assert the broken behaviour green under the case's id; a supporting
  test that documents today's behaviour carries no case id.
- **Dispute — the platform is right.** The case's wording is out of date, or
  names a design the platform never shipped, and the shipped behaviour is the
  intended one. Assert the platform's behaviour green and add
  `disputed('what the platform does, and what the sheet should say')` beside the
  `testId` (plus `issue(...)` where the question was raised upstream). Record a
  "Sheet should say" line in `docs/findings.md` so the release team can correct
  the row. The results sheet then shows the case verified **with a `disputed:`
  note**, instead of a silent green that reads as "the sheet's words were
  verified".
- **Never** put `knownGap` on a passing test (the reporter shows it only for a
  `fixme` or `test.fail`), `fixme` a body that can run, or put a case id on a
  test that asserts the opposite of the case without `disputed`.

## Configuration and secrets

- Read configuration through `getConfig()` / the `config` fixture. **Never read
  `process.env` directly in specs, pages, or steps** — that is the anti-pattern
  the typed config layer exists to prevent.
- **Plugins are the one exception.** An account-backend plugin under `plugins/`
  (or an operator's own) has no hook into the config schema, so it reads and
  validates its own `PLUGIN_*` variables at load time and fails with a clear
  message before any account is registered. Its polling budgets are its own too,
  since `TIMEOUTS` is tuned for browser actions; keep them named and documented.
- Only `.env.example` is committed. Never commit a real `.env` or captured auth
  state (`.auth/`); both are gitignored.
- Logs and reports are often readable by more people than the credentials are.
  Credentials in a failure's error are masked (`src/reporting/redact.ts`); a new
  header that carries one belongs in that list. Never `console.log` one.

## Accessibility

Accessibility checks (`@axe-core/playwright`) target **WCAG 2.2 Level AA** and
fail on critical/serious violations, with a known-debt baseline for pre-existing
issues. Call the gate as an explicit assertion line:

```ts
import { checkA11y } from '../../../src/a11y';

await checkA11y(page, { label: 'login' });
```

Baselined rules (`src/a11y/baseline.ts`) are still executed and reported, just not
failed — unlike disabling a rule, which hides it. New screens should pass the gate
without adding to the baseline.

A scan that is a test of its own (one that opts out of the baseline to hold a
known violation as `test.fail` or `fixme`) carries a `testId` only when the BTR
case is itself about accessibility. A functional case's id on an a11y scan makes
the scan count toward that case's coverage, so a page that renders correctly
reads as partial, or a failing scan as a functional failure. Prefix such a
test's title with `a11y:` instead.

Every run consolidates all scans into **`test-results/a11y-violations.json`**
(grouped by rule; failing / baselined / below-threshold) — the working list for
fixing the accessibility backlog. Per-screen detail is also attached to each test
in the HTML report.

## Quality gates

Run `npm run check` (typecheck + lint + format) before pushing. Strict
`tsc --noEmit` is the real type gate — Playwright transpiles but does not
type-check. Favor `unknown` + narrowing over `any`.
