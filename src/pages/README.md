# `src/pages/` — page objects

**Single responsibility:** hold locators and single-surface actions for one
screen. A page object knows how to find and operate elements on its page; it does
**not** compose multi-page flows (that is `steps/`) and it does **not** own
pass/fail assertions (that is the spec).

Page objects live in the same platform-domain folder as the specs that use them,
**one per surface** rather than one per spec:

- `pages/lms/catalog/catalog.page.ts` serves `tests/lms/catalog/discovery.spec.ts`
  and `enrollment.spec.ts`
- `pages/lms/course-home/course-outline.page.ts` serves
  `tests/lms/course-home/outline.spec.ts`
- `pages/studio/settings/schedule-details.page.ts` and `grading.page.ts` serve
  `tests/studio/settings/*.spec.ts`; each exposes `save(courseKey)`, which
  presses the settings save bar and returns the status of the write it causes
- `pages/studio/course-outline.page.ts` is the authoring MFE's course outline
  (build the section/subsection/unit tree, publish); `unit.page.ts` is the unit
  (container) page and `outline-configure.dialog.ts` the Configure dialog opened
  from an outline card (release dates, visibility, grading, prerequisites)
- `pages/studio/editors/text-editor.ts` and `video-editor.ts` drive the text
  (TinyMCE) and video component editors the add-component tiles open

- `pages/lms/instructor/dashboard.page.ts` is the instructor-dashboard MFE's shell
  (reach a tab by URL, prove it by its nav link, wait for the instructor-API
  request an action fires); the tab page objects (`course-info`, `enrollments`,
  `grading`, `date-extensions`, `data-downloads`, `certificates`) build on it and
  return the response of every write they trigger
- `pages/lms/instructor/reports.page.ts` is Aspects' Reports tab: it records
  every guest-token and chart-data exchange of the embeds from construction (the
  first dashboard loads unasked) and `detach()`es when the test ends;
  `dashboard(uuid)` is the embed as a `pages/superset/dashboard.block.ts`,
  which selects Superset's tabs by their asset layout ids and returns the answered
  chart queries of the charts on screen; `pages/superset/dashboard.page.ts` is
  the same dashboard on Superset's own pages (Course Comparison, read on the
  user's Superset session), and `sign-in.page.ts` is Superset's sign-in through
  the LMS, accepting the LMS's consent page on a first sign-in
- `pages/studio/sidebar/analytics.block.ts` is Aspects' in-context Analytics page
  of the authoring sidebar (outline and unit page) and the outline cards'
  Analytics buttons; every open or drill-in returns the
  `superset_in_context_dashboard` request it caused
- `pages/lms/courseware/lti.block.ts` is an LTI consumer block as the learner
  sees it (inline launch frame, new-window button, consent prompt);
  `pages/studio/editors/lti-editor.ts` drives its Studio editor; and
  `pages/lti-tool/deep-link-picker.page.ts` is the bundled LTI tool's own
  deep-linking page
- `pages/lms/notifications/tray.page.ts` is the notifications tray in any MFE's
  header (no `goto`: navigate first, then `open()`); it opens tabs, reads rows by
  notification id, and returns the new tab a row opens (`openRow`, since the
  row is a `target="_blank"` link). `preferences.page.ts` is the account MFE's
  `#notifications` section, whose switches each wait for the `PUT
v3/configurations/` they send. Serves `tests/lms/notifications/`.
- `pages/lms/discussions/discussions.page.ts` is the discussions MFE (post list,
  search, views, the open post's hover actions and actions menu) plus its
  `PostEditor`. It takes a `root` — the page, or the frame
  `UnitPage.openDiscussionsSidebar()` returns where the in-unit sidebar is an
  iframe — so the in-unit forum is driven by the same object. Serves
  `tests/lms/discussions/`.
- `pages/lms/ora-grading/ora-grading.page.ts` is the ORA staff grading MFE's
  submissions list for one ORA (reached by URL from `mfeUrls.oraGrading`; rows
  by the learner's username, statuses by the badge's variant), and
  `review.dialog.ts` its review modal: each grading action (lock, stop,
  override, grade, next/previous, close) waits for the
  `/api/ora_staff_grader/` request it causes and returns it. Serves
  `tests/lms/ora-grading/`.
- `pages/studio/library/` is the library-authoring MFE: `library.page.ts`
  (header, tabs, search / sort / filters, cards and their menus, the Add
  Content panel whose component buttons open the shared editors),
  `library-sidebar.ts` (info, publish status, the public-read switch),
  `library-container.page.ts`, `create-library.page.ts`,
  `library-picker.dialog.ts` (the course's "Library Content" picker — paginated,
  so it searches by title before selecting), `preview-changes.dialog.ts` (reads
  its footer structurally: a customized block swaps the sync for "Keep course
  content" as its primary), `course-libraries.page.ts` (reload-polls the Review
  tab, `LIB-002`) and `legacy-migration.page.ts` (searches the destination list
  by slug). Serves `tests/studio/library/`.

A component rendered _inside_ a surface — an XBlock in a unit — is a `*.block.ts`
object beside its page (`courseware/problem.block.ts`, `courseware/video.block.ts`),
constructed with the page's content frame and the block ID. `VideoBlock` drives
the platform's own HTML5 player (seek to the completion threshold, play muted,
wait for the block's `publish_completion`); it cannot reach a YouTube-only
video, which plays in a cross-origin iframe.

Rules:

- Locator priority: stable attribute / role **without a localized name** →
  structural CSS → a test ID the app already ships. An ambiguous element is an
  upstream ask for a structural fix, never for a new test ID. Never the platform's displayed text (see
  `ARCHITECTURE.md`); anchors come from `src/config/selectors/<surface>.ts`.
- Wait for the _cause_ of a state change (a response, a URL), never for a fixed
  time; web-first, auto-retrying interactions.
- Actions only — a page object never asserts.
- Depends only on `config/` (and, where needed, `api/`).
