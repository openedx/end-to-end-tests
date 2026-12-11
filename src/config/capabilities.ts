/**
 * Capability declaration schema.
 *
 * Installations differ in which features are enabled, so optional coverage is
 * gated behind an explicit capability declaration (ADR-0002, "Runnable by any
 * provider against their own installation"). A provider turns capabilities on or
 * off in configuration to match their installation; specs tagged with a
 * capability run only when it is declared.
 */

/**
 * Coarse capabilities that gate optional spec coverage. Each corresponds to a
 * Playwright tag (e.g. `@discussions`). This list **is** the tag vocabulary:
 * extend it when new capability-gated coverage is added, and mirror the change in
 * the "Known capabilities" comment of `.env.example` and in
 * `docs/capabilities.md` (the reader-facing description, with the releases and
 * CI declarations; `tests/config/capabilities-doc.spec.ts` keeps it in step).
 */
export const CAPABILITIES = [
  'mfe-authn',
  // The `frontend-base` shell: the MFEs are bundled into one application with a
  // shared header/footer, replacing the one-MFE-per-app model with its
  // `frontend-component-header`. Present from `main` onward (post-verawood). Gates
  // the coverage that is *about* the shell's own chrome — a11y debt it carries,
  // markup only it renders — while journeys through it stay ungated and rely on
  // selector unions that match both headers (see
  // `src/config/selectors/account-menu.ts`).
  'frontend-base',
  // Course discussions: the `openedx` discussion provider (the forum, served
  // in-process by `openedx-forum`) and the discussions MFE. Default on: the
  // forum ships with the platform. An installation without it — or one still
  // on the legacy provider — opts out with `-discussions`. Tutor needs the
  // `forum` plugin (and its `do init` task, which creates the forum's search
  // indices) for this surface to answer.
  'discussions',
  // Course notifications as verawood ships them: on by default platform-wide
  // (`notifications.disable_notifications` turns them off), the v3 preferences
  // API (`/api/notifications/v3/configurations/`) and the notifications tray in
  // every MFE header. Default on; ulmo and earlier — opt-in course flags, older
  // preference APIs, no built-in tray — opt out with `-notifications` in
  // `.ci/openedx-releases.json`.
  'notifications',
  // A mailbox the suite can read is configured (`MAIL_PROVIDER`, see
  // `src/mail/`) and the target's outbound mail reaches it, so e-mail content
  // is assertable. Opt-in and never on by default: it needs infrastructure a
  // default install does not have. Declaring it without `MAIL_PROVIDER` is a
  // configuration error, not a skip.
  'email-inbox',
  'teams',
  'notes',
  'wiki',
  'cohorts',
  // Content libraries v2 (Learning Core): the library-authoring MFE
  // (`/library/<lib key>` inside the authoring app), the `/api/libraries/v2/`
  // CMS API, and the course side of reuse — "Library Content" in a unit's
  // add-component bar, library units/sections in the outline, and the
  // `/api/contentstore/v2/downstreams/` sync API. Both `main` and `verawood`
  // ship all of it, containers included, so `.ci/openedx-releases.json`
  // declares it for them; `ulmo` and earlier are left undeclared and the
  // `tests/studio/library/` tree skips there. Studio's home API reports it as
  // `libraries_v2_enabled`. Team management is *not* covered by this
  // capability: where the admin console MFE is configured (`ADMIN_CONSOLE_URL`)
  // the library MFE hands "Manage team" to it, which is the `rbac` epic's
  // surface. Deleting a library that ever held a container fails on the
  // platform (`LIB-001`), so the fixtures tear down best-effort.
  'content-libraries',
  // Legacy (modulestore, `library-v1:`) content libraries and the tool that
  // migrates them into v2 libraries (`/api/modulestore_migrator/v1/`). Legacy
  // libraries are deprecated and hidden once an installation enables the
  // `contentstore.new_studio_mfe.disable_legacy_libraries` waffle flag; a
  // default install (measured on `main`) still creates them, so `main` and
  // `verawood` declare this. Gates only the BTR migration cases.
  'content-libraries-v1',
  // Studio Home can still **create** a legacy library: on the Legacy Libraries
  // tab, "New library" opens the authoring MFE's legacy create form
  // (`/libraries-v1/create`, `release/verawood`). `master` dropped that form —
  // its "New library" only ever creates a v2 library — so on `main` legacy
  // libraries exist (`content-libraries-v1`) but cannot be created from the UI.
  // Declared where the form ships, like `rbac-error-view-action`. Requires
  // `content-libraries-v1` (`CAPABILITY_REQUIRES`). Gates TC-00250.
  'content-libraries-v1-create',
  // The learning MFE's in-course outline sidebar, behind the
  // `courseware.enable_navigation_sidebar` waffle flag. Its counterpart describes
  // the installations that keep the older in-course navigation instead (ulmo and
  // earlier). No spec is tagged with the legacy half yet: declaring it gates
  // nothing, but keeps a target from also declaring the sidebar.
  'courseware-navigation-sidebar',
  'courseware-legacy-navigation',
  // Search and filtering in the catalog MFE, gated on the LMS's top-level
  // `settings.ENABLE_COURSE_DISCOVERY`, which the MFE reads from
  // `GET /api/mfe_config/v1`. With it off the catalog renders no search field at
  // all — just a paginated course list — so paging is the only route to a given
  // course. Declared for every release in `.ci/openedx-releases.json`: search is
  // meant to be on, and an install that lacks it should fail this coverage
  // loudly rather than skip it.
  // See `src/steps/course.ts` for the two routes to a course.
  'catalog-search',
  // Studio (the CMS) and the course-authoring MFE are present and the suite may
  // author against them. Declaring it makes `CMS_BASE_URL` required (see
  // `load.ts`) and enables the `author` role; leaving it undeclared skips the
  // whole `tests/studio/` tree so an LMS-only target runs cleanly.
  'studio',
  // Content tagging: the taxonomy list/detail pages in the authoring MFE
  // (`/taxonomies`, `ENABLE_TAGGING_TAXONOMY_PAGES`) and the tag drawers on
  // outline items, unit-page components and the Align sidebar. Reported by
  // Studio's home API as `taxonomies_enabled`; declared for `main`/`verawood`,
  // undeclared on `ulmo` and earlier. **Managing** taxonomies (import, assign to
  // an org, export, delete) is restricted to a taxonomy admin (staff/superuser),
  // so the specs that drive the taxonomy pages seed and act as the admin under
  // the admin lock and skip without an admin account — like `certificates`.
  // **Tagging** an object (the drawers) needs write access to that object's
  // course: on `main`/`verawood` course object-tags go through openedx-authz
  // (`COURSES_MANAGE_TAGS`, the `authz.enable_course_authoring` flag), granted to
  // a course's creator at creation, so the worker author tags only courses it
  // created this run.
  'taxonomies',
  // Competency taxonomies: an import chooses a taxonomy type (Tags or
  // Competency) and each card on the taxonomy list shows its type's icon. Needs
  // the openedx-core `taxonomy_type` support and frontend-app-authoring #3208
  // (the import wizard's type select) and #3255 (the card icon), plus
  // openedx-platform #39086 / #39110 (the taxonomy list and detail responses
  // serve `taxonomy_type`; without them every card shows the Tags icon). Present
  // on `main` only: `verawood` pins openedx-core 1.0.3, which predates the field,
  // and has none of these changes. Requires `taxonomies` (`CAPABILITY_REQUIRES`).
  'competencies',
  // The Verawood authoring sidebar: the Info / Add / Align / Help rail on the
  // course-outline page and the Info / Add / Align rail on the unit page
  // (`src/generic/sidebar`, the `CourseAuthoring*SidebarSlot`s). Present on
  // `main` and `verawood`; `ulmo` and earlier render neither the outline
  // Info/Add/Align pages nor the unit-page sidebar, so they leave it undeclared
  // and the sidebar specs skip. Not a version switch — the tag drawer opens from
  // the card kebab on every release and stays ungated beyond `taxonomies`; this
  // gates only the coverage that is *about* the sidebar rail and its panels.
  'studio-sidebar',
  // File/video upload agreements: the authoring MFE blocks the Files (and Videos)
  // upload controls behind a banner until the user accepts each configured
  // agreement, driven by the `AGREEMENT_GATING` MFE-config map
  // ({ "upload"|"upload.files"|"upload.videos": type|[types] }) and the LMS
  // `/api/agreements/v1/` API. The gating map is site configuration read from
  // `/api/mfe_config/v1` (cached ~5 min), so it cannot be toggled per run: an
  // install declares this only when it has configured the map (CI sets it in the
  // Tutor patch), and the specs read the map, seed the matching `UserAgreement`
  // rows via Django admin, and skip where it is absent or no admin is configured.
  'upload-agreements',
  // Optional component (XBlock) types an author can add to a unit. Each is a
  // tile in the unit page's "Add component" bar and an entry in the CMS
  // `container_handler` API's `component_templates`; a declared type that the
  // target lacks must fail its spec, never skip it. All of these ship with a
  // stock Tutor image (all but `scorm` as edx-platform requirements) and are
  // declared for every release in `.ci/openedx-releases.json` they exist on; a
  // provider that has removed one opts out by leaving it undeclared. Advanced
  // modules the platform itself bundles and no provider opts out of (poll,
  // word cloud, annotatable, …) have no capability: a missing one fails.
  'ora', // Open Response Assessment (`openassessment`, edx-ora2)
  // The ORA staff grading MFE (`frontend-app-ora-grading`, at
  // `ORA_GRADING_MFE_URL`) is deployed and may grade: the course waffle flag
  // `openresponseassessment.enhanced_staff_grader` is on, for everyone or for
  // the suite's courses, so the staff grader's `initialize` reports
  // `isEnabled`. With the flag off the MFE only runs a read-only demo. Tutor's
  // MFE plugin ships the MFE and turns the flag on for everyone; an install
  // with ORA but without either leaves this undeclared. Probed by
  // `oraSubmissions` (`src/fixtures/`). Requires `ora` (`CAPABILITY_REQUIRES`).
  'ora-grading',
  'drag-and-drop-v2', // `drag-and-drop-v2` (xblock-drag-and-drop-v2)
  'pdf-xblock', // `pdf` (xblocks-contrib) under the "Advanced" tile
  'lti', // `lti_consumer` under the "Advanced" tile (no tool launch is asserted)
  // An LTI 1.3 tool, chosen by `LTI_TOOL_PROVIDER` (`src/lti-tools/`,
  // docs/lti.md), can be launched from the target: the bundled `local` tool,
  // which the run starts on this machine, or a plugin's (saLTIre, for a public
  // instance). Gates the LTI 1.3 launch, grade, roster, deep-linking and
  // personal-data cases (`tests/lms/lti/`). Requires `lti`
  // (`CAPABILITY_REQUIRES`).
  'lti-tool',
  // What the LTI tool can do beyond a plain launch (`src/lti-tools/`, a
  // provider's `features`). Each requires `lti-tool` (`lti-tool-services`
  // requires `lti-tool-claims`), and declaring one the selected provider lacks
  // fails the run in global setup. The bundled tool has all four.
  // - `lti-tool-claims`: it reports every claim a launch carried (roles, the
  //   shared name and email, custom parameters).
  // - `lti-tool-services`: it calls the platform's AGS and NRPS as the tool,
  //   so the platform must be reachable from it. The service endpoints and the
  //   learner's id arrive as launch claims, so it needs `lti-tool-claims`.
  // - `lti-tool-deep-linking`: it answers a deep-linking request with a
  //   resource the test picks.
  // - `lti-tool-inline`: it can be launched in the block's iframe, not only in
  //   a new window.
  'lti-tool-claims',
  'lti-tool-services',
  'lti-tool-deep-linking',
  'lti-tool-inline',
  // LTI Store (`openedx-ltistore`, not in stock Tutor) is installed and wired
  // into xblock-lti-consumer's configuration filter, so an author can point an
  // LTI block at a reusable configuration (`lti_store:<slug>`) the operator keeps
  // in Django admin. Declared only by the `lti` CI profile, whose image variant
  // installs it. Requires `lti-tool` (`CAPABILITY_REQUIRES`).
  'lti-store',
  'scorm', // `scorm` under the "Advanced" tile
  'edx-sga', // Staff Graded Assignment (`edx_sga`) under the "Advanced" tile, once listed
  // The LMS instructor dashboard as the instructor-dashboard MFE
  // (`frontend-app-instructor-dashboard`, served at
  // `${APPS_BASE_URL}/instructor-dashboard/<course>`), driven by the
  // `/api/instructor/v2/` API. From verawood onward the LMS redirects the legacy
  // `/courses/<key>/instructor` dashboard to it unless the
  // `instructor.legacy_instructor_dashboard` waffle flag is on (the legacy
  // dashboard is deprecated: DEPR-38432, removal targeted for 2026-11). Default
  // on, because that is what the platform ships; ulmo and earlier — legacy
  // dashboard, no v2 API — opt out with `-instructor-dashboard` in
  // `.ci/openedx-releases.json`, and the `tests/lms/instructor/` tree skips.
  // A legacy-dashboard implementation, if BTR ever needs one for older releases,
  // would be the other half of a mutually-exclusive pair named
  // `instructor-dashboard-legacy`; it is not added until it has coverage.
  'instructor-dashboard',
  // Course certificates can be generated on the installation. Certificates ship
  // with the platform but the platform-wide switch
  // (`CertificateGenerationConfiguration`, Django admin) is off on a default
  // install; the suite turns it on once per run through the admin account and
  // skips this coverage with a reason where no admin account is configured.
  // Gates the instructor dashboard's Certificates tab (BTR TC-00536–00538).
  'certificates',
  // Special exams are on (`ENABLE_SPECIAL_EXAMS`, LMS and CMS; off on a
  // default install): timed subsections register as exams and the instructor
  // dashboard offers its Special Exams tab. Gates TC-00541's allowances, and
  // adds that tab to TC-00514's expected set. CI turns the setting on for the
  // releases that declare it.
  'special-exams',
  // Aspects (the Superset analytics deployment: `tutor-contrib-aspects`, its
  // ClickHouse, Vector or Ralph, and Superset; not part of a default install)
  // is installed with its instructor dashboard plugin: the dashboard's Reports
  // tab embeds the Superset dashboards, and Superset signs users in through the
  // LMS. Gates the Reports tab and Superset coverage (BTR TC-00542–00559), and
  // declared, TC-00514 expects the dashboard to offer the Reports tab
  // (`tests/lms/instructor/tab-visibility.spec.ts`).
  'analytics',
  // Aspects' Studio in-context metrics (`ASPECTS_ENABLE_STUDIO_IN_CONTEXT_METRICS`,
  // off in Tutor): the authoring MFE's outline and unit sidebars gain an
  // Analytics page embedding the in-context dashboards (BTR TC-00312–00316).
  // Requires `analytics` (`CAPABILITY_REQUIRES`).
  'analytics-in-context',
  // Aspects exposes learner PII (`ASPECTS_ENABLE_PII`, off in Tutor): the
  // Reports tab offers the Individual Learner dashboard, filterable by
  // username (TC-00544). Requires `analytics`.
  'analytics-pii',
  // The **outline cards' Analytics buttons open the element's own analytics**
  // (Aspects' in-context metrics). frontend-plugin-aspects 3.0.1 reads the
  // selected element from the authoring MFE's outline-sidebar `currentItemData`,
  // which `release/verawood` provides and `master` no longer does, so on `main`
  // every card button shows the course's view (`ASPECTS-009`). Declared where it
  // works, like `rbac-error-view-action`. Requires `analytics-in-context`.
  'analytics-in-context-cards',
  // **Course Comparison's video counts answer course staff.** Superset 6.1.0
  // (tutor-contrib-aspects 5.1+ and 6.x) aliases each table its row-level
  // security filters under the table's own name; 6.0.0 (the 4.x line) aliases
  // it as `schema.table`, so the video-count charts' `dim_course_blocks.<column>`
  // references fail for every RLS-limited user (`ASPECTS-011`). Declared where
  // it works. Requires `analytics`.
  'analytics-staff-video-counts',
  // Roles and permissions under **openedx-authz**: the `/api/authz/v1/` API and
  // the Roles and Permissions console (the admin-console MFE, reached through
  // the `ADMIN_CONSOLE_URL` the authoring MFE config advertises). Both ship on
  // `main` and `verawood` (openedx-authz 1.23.0 and 1.21.0), so
  // `.ci/openedx-releases.json` declares it for them and the `tests/rbac/` tree
  // skips on `ulmo` and earlier. Library roles work with no flag at all; course
  // roles are enforced only where `authz.enable_course_authoring` is turned on
  // for a course or an org, which the specs do themselves through the Django
  // admin (so that coverage also needs an admin account).
  'rbac',
  // AuthZ course authoring is enabled for the **whole target**, not just the
  // courses a spec turns it on for. Declared nowhere by default — CI does not
  // set the global flag, because enabling it platform-wide locks every
  // unmigrated course's team out of Studio. It gates the one assertion a
  // per-course or per-org override cannot reach: Studio Home's link into the
  // console, which the authoring MFE renders from the flag read with no course
  // context (BTR TC-00560's first entry point).
  'rbac-global',
  // The **Roles and Permissions console of the release after `verawood`** — the
  // frontend-base admin-console app (`@openedx/frontend-app-admin-console`
  // 1.0.0-alpha.13 and later) on openedx-authz 4.x. One capability for every
  // place that console differs from `verawood`'s, because those differences
  // ship together in the next named release and no install has only some:
  //
  // - **Assign Role is a full-screen modal** opened from the console and the
  //   audit view (frontend-app-admin-console#283). `verawood` serves the wizard
  //   at its own route, `/authz/assign-role`, which this console answers with
  //   its not-found view. `AssignRoleWizard.open()` takes whichever applies.
  //   A failed save is reported inside the modal, not as a toast.
  // - **The permission matrix offers only the scope types the viewer may see
  //   a team for** (#268): a library-only viewer gets a Libraries half and no
  //   Courses half. `verawood` always renders both.
  // - **The library half matches the API's own permission list**, one row per
  //   permission. `verawood` (openedx-authz 1.21) renders fourteen rows for
  //   eleven permissions
  //   ([wg-build-test-release#609](https://github.com/openedx/wg-build-test-release/issues/609)).
  // - **Course Editor and Course Auditor are live** like any other course role
  //   (#209). `verawood` holds them back as a greyed "coming soon" pair.
  // - **The user audit view is laid out like the Team Members table** (#255):
  //   Role, Scope, Organization, Permissions and Actions, the scope named by
  //   its title, the permission count doubling as the row's expander, and your
  //   own admin row carrying a greyed delete control with a tooltip. `verawood`
  //   has the older six-column table and omits that control.
  //
  // Structure both consoles share is asserted everywhere; only what differs is
  // tagged. Requires `rbac`.
  'rbac-console-next',
  // The **API refuses an admin removing its own admin role**: openedx-authz
  // ≥ 2.0.0 (openedx-authz#543) answers the self-revoke with a
  // `cannot_remove_own_admin_role` error row and keeps the role. `verawood`
  // pins 1.23.0, which removes it (`RBAC-007`), so the guard there is the
  // console's alone. Declared where the API guard ships. Requires `rbac`
  // (`CAPABILITY_REQUIRES`).
  'rbac-self-revoke-guard',
  // The console's **not-found view offers a working way back**. On `verawood`
  // its "Back to Studio" action carries a URL and leaves the route; on `main`
  // the same anchor has no `href` and its handler does nothing (`RBAC-008`), so
  // the case has nothing to drive there. Declared where the action works, which
  // makes the regression visible as an undeclared capability rather than as a
  // permanently red case.
  'rbac-error-view-action',
  // The **certificate web view renders** on an install with no marketing site.
  // On `master`, once `marketing_link()` stopped falling back to the LMS's own
  // pages (`MKTG_URL_LINK_MAP`, openedx-platform#38720), the About link was
  // unset, the view's footer context never defined `company_about_url` and the
  // page answered 500 (`CERT-002`), until openedx-platform#39247 (2026-10-20).
  // Every named release and current `master` render it; an install built from
  // `master` between those two changes does not, and leaves this undeclared.
  'certificate-web-view',
  // The **recommender's Studio editor shows the settings it saved**. Before
  // recommender-xblock 5.1.0 (`verawood` pins 5.0.0) the editor rendered its
  // defaults whatever the block held, so an author's change looked lost
  // (`XBLOCK-002`, the sheet's "can't change settings" on TC-00132); 5.1.0
  // renders the saved configuration. Declared where it does, so the gap is an
  // undeclared capability rather than a permanently red case.
  'recommender-studio-settings',
  // **HTML components are annotatable** by the notes tool. The extracted HTML
  // block (the default since `verawood`) carried no notes support, so a unit
  // rendered the tool but nothing a learner could take a note on (`NOTES-001`);
  // from openedx-platform#38748 (`master`, 2026-12-03) the LMS wraps the block
  // itself. The take-a-note case of TC-00038 runs everywhere and is an expected
  // failure where this is undeclared. Requires `notes` (`CAPABILITY_REQUIRES`).
  'notes-html-annotatable',
  // **Un-hiding a unit leaves a draft.** From frontend-app-authoring#3284
  // (`master`, 2026-10-22) the outline's unit Configure dialog auto-publishes
  // only when it hides a unit from learners; un-hiding (and content-group or
  // discussion changes) saves a draft the author must publish. `verawood` still
  // auto-publishes every save. The hide/show round trip (TC-00161) publishes
  // whatever draft remains and stays ungated; this gates the case that asserts
  // the draft itself. Declared where the authoring MFE has the change.
  'outline-unhide-draft',
  // **The course outline offers a library update on the unit's card.** On
  // `master` a unit reused from a library shows a sync button in its outline
  // card once the library publishes a newer version (`OutlineNode.readyToSync`),
  // opening the same old / new comparison as the course Libraries page.
  // `verawood` offers the update on the Libraries page and the unit page only.
  // Those two routes stay ungated; this gates the case that drives the card.
  'outline-library-sync',
  // **The Studio rich-text toolbar's buttons can be told apart without their
  // labels.** From TinyMCE 7.1 each toolbar button carries `data-mce-name`,
  // the editor's own command name (`aligncenter`, `bullist`, `link`). `main`
  // ships TinyMCE 8; `verawood` ships TinyMCE 5, whose buttons have only a
  // localized label and title. Keyboard-shortcut formatting stays ungated;
  // this gates the cases that press toolbar buttons.
  'editor-toolbar-names',
  // **The authoring sidebar fits a narrower window.** `main` caps the panel's
  // width to the window and stacks its rail above it when there is no room;
  // on `verawood` the panel keeps its minimum width and pushes the rail off
  // the right edge, so the page scrolls sideways. Gates only the case that
  // asserts the page does not.
  'studio-sidebar-narrow-layout',
  // **A component's access dialog, opened again, shows what was just saved.**
  // On `verawood` "Manage Access" on a unit page's component reopens with the
  // restriction saved a moment before. On `master` it reopens at its default,
  // with no group checked, until the page is reloaded (`STUDIO-014`). Declared
  // where it works, like `rbac-error-view-action`, so the regression is an
  // undeclared capability rather than a permanently red case.
  'component-access-reopen',
  // **The Live dialog shows an error when its configuration cannot be read.**
  // From frontend-app-authoring#3400 a failed read of the course's Live
  // configuration shows the connection-error alert. Before it (`verawood`
  // included) the dialog renders an empty form that a Save would write over
  // the saved settings (`AUTH-008`). Declared where the authoring MFE has the
  // fix.
  'live-settings-load-error',
  // --- Installation settings a test depends on -------------------------------
  // Each of these used to be a runtime probe that skipped the case it did not
  // describe. Declaring the setting instead makes the selection explicit (a CI
  // profile can run exactly the cases its configuration enables), and the probe
  // stays as a check: a declaration the target contradicts **fails** the case,
  // naming the setting, rather than skipping it. A test that reads one of these
  // settings must carry its tag (the fixture refuses an untagged test), so the
  // selection cannot drift from the code. Where a case needs the setting *off*,
  // the pair is mutually exclusive (`MUTUALLY_EXCLUSIVE_CAPABILITIES`), and the
  // half that matches a stock install is on by default (`DEFAULT_ON_CAPABILITIES`):
  // declaring the other half replaces it, and `-name` opts out of both.
  //
  // AuthZ course-authoring migration mode: whether saving a course or org waffle
  // override migrates that scope's roles by itself
  // (`ENABLE_AUTOMATIC_AUTHZ_COURSE_AUTHORING_MIGRATION`, off on a stock install,
  // so `authz-manual-migration` is on by default) or leaves migration to an
  // operator. CI turns it on (`.ci/tutor/e2e_base.py`) and declares
  // `authz-auto-migration`.
  // Probed by `authzMigrationMode` (`src/steps/rbac.ts`).
  'authz-auto-migration',
  'authz-manual-migration',
  // The MFE config's `SUPPORT_URL`: set, the headers offer a Help link to it
  // (TC-00020/00021/00023); unset (stock, so `no-support-url` is on by default),
  // they offer none. Read from `/api/mfe_config/v1`.
  'support-url',
  'no-support-url',
  // Studio's course-creator group (`ENABLE_CREATOR_GROUP`, on in a stock CMS, so
  // this is on by default): a new account has to request course creation, and
  // staff grant it (Studio Home reports the status). An install that turns it off,
  // where every account may create courses, opts out with `-course-creator-group`.
  'course-creator-group',
  // A learner may enroll **themselves**: the enrollment API and the About page's
  // Enroll button accept a signed-in learner's own request for a course whose
  // enrollment window is open. On by default, as a stock install allows it. An
  // install where courses are invitation-only site-wide (`COURSES_INVITE_ONLY`),
  // and enrollments are created by staff or an external service, opts out with
  // `-self-enrollment`: the specs about a learner enrolling themselves skip, and
  // every other spec's learner is enrolled by the administrator instead
  // (`force_enrollment`, which needs ADMIN_USERNAME / ADMIN_PASSWORD).
  'self-enrollment',
  // --- Content a test depends on ------------------------------------------------
  // Properties of the target's catalog and configured course that a case needs
  // and a default install lacks, declared like the settings above (and checked
  // the same way) so a profile that seeds the content can select the cases.
  //
  // The catalog lists courses of at least two organizations, so its organization
  // filter can narrow the list (TC-00013's filter case).
  'multi-org-catalog',
  // The configured course (`COURSE_KEY`) has a YouTube intro video on its About
  // page. The demo course has none.
  'course-intro-video',
  // --- Optional services --------------------------------------------------------
  // A working codejail sandbox (a codejail service via `CODE_JAIL_REST_SERVICE_*`,
  // or a local sandbox that can actually run): Python-graded (`loncapa/python`)
  // problems can be scored. Without one, grading fails. edx-codejail raises "safe_exec
  // has not been configured for Python" when nothing is configured. On a stock
  // Tutor install, where the jail is configured but its sandbox cannot start,
  // the jailed subprocess fails (measured on the local `main` sandbox,
  // 2026-09-24). Either way, a default install cannot run TC-00203.
  'codejail',
] as const;

export type Capability = (typeof CAPABILITIES)[number];

/**
 * Capabilities that are **on unless explicitly turned off** — stock surfaces a
 * default installation ships, rather than optional features it may add.
 *
 * The declare-to-enable default is right for optional coverage: forgetting to
 * declare `teams` costs you teams tests you never had. It is wrong
 * for a stock surface, where forgetting the declaration would silently drop
 * coverage every install is expected to have. So these invert: an installation
 * that has *replaced* the surface opts out with a `-` prefix
 * (`CAPABILITIES=-mfe-authn`).
 *
 * `mfe-authn` gates coverage that can only exist where the authn MFE owns
 * accounts — native LMS registration and password reset, and the MFE's own
 * screens. An install whose identity lives in an external service (a custom
 * `ACCOUNT_BACKEND`; see `src/accounts/README.md`) has nothing for those specs to
 * drive, and on a locked-down tenant they fail rather than skip.
 *
 * `frontend-base` is on by default because `main` — and every release cut from it
 * — serves its MFEs in the shell; a named release still on the separate-MFE model
 * (verawood and earlier) opts out with `-frontend-base`, which is what
 * `.ci/openedx-releases.json` declares for them.
 *
 * `instructor-dashboard` is on by default because verawood and every later
 * release serve the instructor dashboard as its MFE; ulmo and earlier, which
 * still render the legacy dashboard, opt out with `-instructor-dashboard` in
 * `.ci/openedx-releases.json`.
 *
 * `discussions` is on by default because the forum ships with the platform; an
 * install without it opts out with `-discussions`.
 *
 * `notifications` is on by default because verawood and every later release
 * enable notifications platform-wide and render the tray; ulmo and earlier opt
 * out with `-notifications`.
 *
 * `authz-manual-migration`, `no-support-url`, `course-creator-group` and
 * `self-enrollment` describe the stock settings (automatic AuthZ migration off,
 * no `SUPPORT_URL`, `ENABLE_CREATOR_GROUP` on, `COURSES_INVITE_ONLY` off). The
 * first two are one half of an exclusive pair: declaring the other half
 * (`authz-auto-migration`, `support-url`) replaces the default-on one without an
 * opt-out, as `parseCapabilities` in `load.ts` applies.
 */
export const DEFAULT_ON_CAPABILITIES: ReadonlyArray<Capability> = [
  'mfe-authn',
  'frontend-base',
  'instructor-dashboard',
  'discussions',
  'notifications',
  'authz-manual-migration',
  'no-support-url',
  'course-creator-group',
  'self-enrollment',
];

/** Marks an opt-out in `CAPABILITIES`, e.g. `-mfe-authn`. */
export const CAPABILITY_OPT_OUT_PREFIX = '-';

/**
 * Groups of capabilities that must not be enabled together: each group is a
 * single platform surface backed by mutually-exclusive implementations, so
 * enabling one means the other's tests are not applicable (ADR-0002). Declaring
 * more than one member of a group is a configuration error. Add a group here
 * when a surface gains a second implementation or configuration that coverage
 * has to tell apart.
 */
export const MUTUALLY_EXCLUSIVE_CAPABILITIES: ReadonlyArray<readonly Capability[]> = [
  // In-course navigation is one surface with two implementations: the outline
  // sidebar (verawood onward, where the platform no longer reads the
  // `courseware.enable_navigation_sidebar` flag; BTR TC-00047, 49–52, 55–57) and
  // the older in-course navigation of earlier releases. An installation has one
  // or the other, never both.
  ['courseware-navigation-sidebar', 'courseware-legacy-navigation'],
  // AuthZ migration either happens on save or is left to an operator.
  ['authz-auto-migration', 'authz-manual-migration'],
  // The MFE config either sets SUPPORT_URL or it does not.
  ['support-url', 'no-support-url'],
];

/**
 * Capabilities that only make sense on top of another one: each key needs its
 * value enabled too, and declaring it alone is a configuration error, since the
 * finer toggle describes a part of the other's deployment (ADR-0002's
 * finer-grained toggles).
 */
export const CAPABILITY_REQUIRES: Readonly<Partial<Record<Capability, Capability>>> = {
  'analytics-in-context': 'analytics',
  'analytics-pii': 'analytics',
  'analytics-in-context-cards': 'analytics-in-context',
  'analytics-staff-video-counts': 'analytics',
  competencies: 'taxonomies',
  'content-libraries-v1-create': 'content-libraries-v1',
  'ora-grading': 'ora',
  'notes-html-annotatable': 'notes',
  'lti-tool': 'lti',
  'lti-tool-claims': 'lti-tool',
  'lti-tool-services': 'lti-tool-claims',
  'lti-tool-deep-linking': 'lti-tool',
  'lti-tool-inline': 'lti-tool',
  'lti-store': 'lti-tool',
  'rbac-self-revoke-guard': 'rbac',
  'rbac-console-next': 'rbac',
};

export function isCapability(value: string): value is Capability {
  return (CAPABILITIES as readonly string[]).includes(value);
}

/** True when `capability` is on unless the installation opts out of it. */
export function isDefaultOnCapability(value: Capability): boolean {
  return DEFAULT_ON_CAPABILITIES.includes(value);
}

/**
 * Capabilities a test's tags require that the installation has not enabled — the
 * reason to skip it. Tags that are not capabilities (`@smoke`, `@mfe-account`, …)
 * are ignored, so a spec opts into gating simply by carrying a capability tag.
 *
 * Pure so the gate is unit-testable without a browser; `src/fixtures/` applies
 * it to every spec.
 */
export function missingCapabilities(
  tags: readonly string[],
  enabled: ReadonlySet<Capability>,
): Capability[] {
  const required = tags
    .map((tag) => (tag.startsWith('@') ? tag.slice(1) : tag))
    .filter((tag): tag is Capability => isCapability(tag));
  return [...new Set(required)].filter((capability) => !enabled.has(capability));
}
