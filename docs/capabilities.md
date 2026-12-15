# Capabilities

Installations differ in what they run: which features are on, which
micro-frontends are deployed, which optional services exist, and how a few
platform settings are configured. The suite handles that with **capabilities**.
A capability is a named property of the target, and the tests that depend on it
carry a matching tag. This document describes each capability, when to use it,
which Open edX releases are known to support it, and where CI turns it on.

`src/config/capabilities.ts` is the authoritative list. This document explains
it, and `tests/config/capabilities-doc.spec.ts` keeps the two in step.

## How capabilities work

- **Declaring.** A target lists what it has in `CAPABILITIES`, a
  comma-separated list (see `.env.example`). The list is validated at load time:
  an unknown name, or two mutually exclusive capabilities together, fails the
  run before any test starts.
- **Gating.** A test tagged with a capability (`@teams`) runs only where that
  capability is enabled. The `capabilityGate` fixture reads each test's own
  tags, so the tag is the whole contract. Any other tag (`@smoke`,
  `@mfe-learning`) is only a filter.
- **Off until declared, except the default-on ones.** Most capabilities are off
  unless declared. The **default-on** capabilities describe what a stock install
  ships and are on unless a target opts out with a `-` prefix
  (`CAPABILITIES=-mfe-authn`). Opting out of a capability that is not default-on
  is a configuration error.
- **Required partners.** A few capabilities describe part of another's
  deployment (`analytics-in-context`, `analytics-pii` and
  `analytics-staff-video-counts` are parts of `analytics`,
  `analytics-in-context-cards` of `analytics-in-context`, `competencies` of
  `taxonomies`, and `rbac-console-next` of `rbac`).
  Declaring one without its partner fails validation.
- **Mutually exclusive pairs.** Some capabilities are two implementations or two
  configurations of one surface; declaring both fails validation. Where one half
  of a pair is default-on, declaring the other half replaces it without an
  explicit opt-out (`support-url` alone turns `no-support-url` off).
- **Declared means present.** A gated test asserts that the feature it covers is
  really there, so a target that declares a capability it lacks **fails** rather
  than passing vacuously. For the installation-setting and content capabilities,
  the fixture that reads the setting checks the declaration against the target.
  It fails the test, naming the setting, when they disagree. It also refuses a
  test that reads the setting without carrying its tag.
- **What a capability gates.** It gates the coverage that is *about* the feature,
  not every journey that happens to pass through it. Where a feature is one of two
  routes to the same place, the journey takes whichever route the target offers
  and stays ungated (`locateCourseInCatalog` does this for catalog search).
- **Settings are capabilities, not skips.** When a case depends on how the target
  is configured, give it a capability rather than a fixture that probes the
  target and skips. Every remaining runtime skip is labelled
  `// skip-kind: capability | suite-config | content`. See CONVENTIONS.md,
  "Tags".

### Adding a capability

1. Add it to `CAPABILITIES` in `src/config/capabilities.ts` with a comment saying
   what it means.
   - If a stock install has it, add it to `DEFAULT_ON_CAPABILITIES`.
   - If it has an alternative, add the pair to `MUTUALLY_EXCLUSIVE_CAPABILITIES`.
2. Describe it in this document, in the right section below, and in the CI table
   (the unit test fails until you do).
3. Mention it in the "Known capabilities" comment of `.env.example`.
4. Declare it in `.ci/openedx-releases.json` for the releases CI should run it on,
   or in a profile's `capabilities` in `.ci/profiles.json` if only that profile
   provides it.

## Where CI turns each capability on

CI runs `main` and `verawood` on every pull request, under the `default`,
`extended` and `aspects` profiles (`.ci/profiles.json`), and `main` under the
`lti` profile too. The older releases run
on demand through `run_tests_tutor.yml`'s `openedx_release` input, usually with
`default` only. `aspects` runs only on `main` and `verawood`.

The release columns show what `.ci/openedx-releases.json` gives the `default`
profile. Each profile's column shows what that profile changes on top.

| Value | Meaning |
| --- | --- |
| `declared` | listed for that release |
| `default` | on by default and not opted out |
| `opted out` | turned off with `-name` |
| `replaced` | on by default, but the release declares the other half of its pair |
| `—` | off |
| `+` / `−` (a profile) | the profile turns it on / off |
| `+ verawood` (a profile) | on only on those releases: where the release has the plugin that provides it, or the behaviour only that release has |

<!-- ci-table:start -->

| Capability | main | verawood | ulmo | teak | sumac | redwood | extended | aspects | lti |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `mfe-authn` | default | default | default | default | default | default | |  |  |
| `frontend-base` | default | opted out | opted out | opted out | opted out | opted out | |  |  |
| `discussions` | default | default | default | default | default | default | |  |  |
| `notifications` | default | default | opted out | opted out | opted out | opted out | |  |  |
| `email-inbox` | declared | declared | — | — | — | — | |  |  |
| `teams` | declared | declared | declared | declared | declared | declared | |  |  |
| `notes` | declared | declared | declared | declared | declared | declared | |  |  |
| `wiki` | declared | declared | — | — | — | — | |  |  |
| `cohorts` | declared | declared | declared | declared | declared | declared | |  |  |
| `content-libraries` | declared | declared | — | — | — | — | |  |  |
| `content-libraries-v1` | declared | declared | — | — | — | — | |  |  |
| `content-libraries-v1-create` | — | declared | — | — | — | — | |  |  |
| `courseware-navigation-sidebar` | declared | declared | — | — | — | — | |  |  |
| `courseware-legacy-navigation` | — | — | declared | declared | declared | declared | |  |  |
| `catalog-search` | declared | declared | declared | declared | declared | declared | |  |  |
| `studio` | declared | declared | declared | declared | declared | declared | |  |  |
| `taxonomies` | declared | declared | — | — | — | — | |  |  |
| `competencies` | declared | — | — | — | — | — | |  |  |
| `studio-sidebar` | declared | declared | — | — | — | — | |  |  |
| `upload-agreements` | declared | declared | — | — | — | — | |  |  |
| `ora` | declared | declared | declared | declared | declared | declared | |  |  |
| `ora-grading` | declared | declared | — | — | — | — | |  |  |
| `drag-and-drop-v2` | declared | declared | declared | declared | declared | declared | |  |  |
| `pdf-xblock` | declared | declared | — | — | — | — | |  |  |
| `lti` | declared | declared | declared | declared | declared | declared | |  |  |
| `lti-tool` | declared | — | — | — | — | — | |  |  |
| `lti-tool-claims` | declared | — | — | — | — | — | |  |  |
| `lti-tool-services` | declared | — | — | — | — | — | |  |  |
| `lti-tool-deep-linking` | declared | — | — | — | — | — | |  |  |
| `lti-tool-inline` | declared | — | — | — | — | — | |  |  |
| `lti-store` | — | — | — | — | — | — | |  | + |
| `scorm` | declared | declared | declared | declared | declared | declared | |  |  |
| `edx-sga` | declared | declared | declared | declared | declared | declared | |  |  |
| `instructor-dashboard` | default | default | opted out | opted out | opted out | opted out | |  |  |
| `certificates` | declared | declared | declared | declared | declared | declared | |  |  |
| `special-exams` | declared | declared | — | — | — | — | |  |  |
| `analytics` | — | — | — | — | — | — | | + main, verawood |  |
| `analytics-in-context` | — | — | — | — | — | — | | + |  |
| `analytics-pii` | — | — | — | — | — | — | | + |  |
| `analytics-in-context-cards` | — | — | — | — | — | — | | + verawood |  |
| `analytics-staff-video-counts` | — | — | — | — | — | — | | + |  |
| `rbac` | declared | declared | — | — | — | — | |  |  |
| `rbac-global` | — | — | — | — | — | — | |  |  |
| `rbac-console-next` | declared | — | — | — | — | — | |  |  |
| `rbac-self-revoke-guard` | declared | — | — | — | — | — | |  |  |
| `rbac-error-view-action` | — | declared | — | — | — | — | |  |  |
| `certificate-web-view` | declared | declared | declared | declared | declared | declared | |  |  |
| `recommender-studio-settings` | declared | — | — | — | — | — | |  |  |
| `notes-html-annotatable` | declared | — | — | — | — | — | |  |  |
| `outline-unhide-draft` | declared | — | — | — | — | — | |  |  |
| `outline-library-sync` | declared | — | — | — | — | — | |  |  |
| `editor-toolbar-names` | declared | — | — | — | — | — | |  |  |
| `studio-sidebar-narrow-layout` | declared | — | — | — | — | — | |  |  |
| `component-access-reopen` | — | declared | — | — | — | — | |  |  |
| `live-settings-load-error` | declared | — | — | — | — | — | |  |  |
| `authz-auto-migration` | declared | declared | — | — | — | — | − |  |  |
| `authz-manual-migration` | replaced | replaced | default | default | default | default | + |  |  |
| `support-url` | — | — | — | — | — | — | + |  |  |
| `no-support-url` | default | default | default | default | default | default | − |  |  |
| `course-creator-group` | default | default | default | default | default | default | |  |  |
| `self-enrollment` | default | default | default | default | default | default | |  |  |
| `multi-org-catalog` | — | — | — | — | — | — | + |  |  |
| `course-intro-video` | — | — | — | — | — | — | + |  |  |
| `codejail` | — | — | — | — | — | — | + verawood |  |  |

<!-- ci-table:end -->

## Capability reference

"Known to support" names the releases on which the suite has run the coverage
and passed: the releases CI turns the capability on for, plus what a release note
or a measurement established. A release not listed has not been verified; it
does not necessarily lack the feature. Where a release is known **not** to
support something, the entry says so.

### Stock surfaces (on by default)

| Capability | What it means | Tag | Known to support |
| --- | --- | --- | --- |
| `mfe-authn` | The authn MFE owns accounts: native LMS registration, password reset and the MFE's own screens. An install whose identity lives in an external service (a custom `ACCOUNT_BACKEND`, see `src/accounts/README.md`) opts out. | The registration, password-reset and authn-screen specs (`tests/lms/auth/`). Not specs that merely sign in through the account backend. | every release CI runs |
| `frontend-base` | The frontend-base shell: the MFEs bundled into one application with a shared header and footer. | Only coverage that is *about* the shell's own chrome (its a11y debt, markup only it renders). Journeys through it stay ungated and match both headers with a selector union. | `main`. `verawood` and earlier use one MFE per app and opt out. |
| `instructor-dashboard` | The LMS instructor dashboard as its MFE, driven by `/api/instructor/v2/`. From verawood the legacy dashboard redirects to it. | `tests/lms/instructor/` and the legacy-role cases in `tests/rbac/roles/`. | `main`, `verawood`. `ulmo` and earlier render the legacy dashboard and opt out. |
| `discussions` | Course discussions through the `openedx` provider (the in-process forum) and the discussions MFE. Tutor needs the `forum` plugin and its `do init` task. | The forum, Discussion tab and discussion-notification specs. | every release CI runs |
| `notifications` | Course notifications as verawood ships them: on platform-wide, the v3 preferences API and the tray in every MFE header. | `tests/lms/notifications/`. | `main`, `verawood`. `ulmo` and earlier (opt-in course flags, older APIs, no tray) opt out. |

### Installation settings (mutually exclusive pairs, stock half on by default)

A target that differs from the stock setting declares the other half.

| Capability | What it means | Tag | Known to support |
| --- | --- | --- | --- |
| `authz-auto-migration` / `authz-manual-migration` | Whether saving a course or org AuthZ waffle override migrates that scope's roles by itself (`ENABLE_AUTOMATIC_AUTHZ_COURSE_AUTHORING_MIGRATION`, off on a stock install) or leaves migration to an operator. Checked by `authzMigrationMode`, which probes an org with no courses. | Auto: the migration and rollback cases in `tests/rbac/transition/` and `tests/rbac/studio-authz/` (TC-00587–00614 area). Manual: TC-00613 / 00614. | Both modes on `main` and `verawood` (rbac is absent earlier). CI's `default` declares auto; `extended` runs manual. |
| `support-url` / `no-support-url` | Whether the MFE config (`/api/mfe_config/v1`) sets `SUPPORT_URL`. Set, the headers offer a Help link to it; unset (stock), they offer none. | The Help-link cases of TC-00020 / 00021 / 00023 in `tests/lms/chrome/header.spec.ts`. | Both on `main` and `verawood` (`extended` sets one). The learning header renders `href="null"` when unset (`LEARN-002`, an expected failure). |
| `course-creator-group` | Studio's course-creator group (`ENABLE_CREATOR_GROUP`, on in a stock CMS): a new account must request course creation and staff grant it. An install where every account may create courses opts out. | TC-00310 (`tests/studio/home/course-creator.spec.ts`). | every release CI runs |
| `self-enrollment` | A learner may enroll themselves: the enrollment API and the About page's Enroll button accept a learner's own request while enrollment is open (`COURSES_INVITE_ONLY` off, as on a stock install). An install where courses are invitation-only site-wide, and enrollments are created by staff or an external service, opts out. Opted out, every other spec's learner is enrolled by the administrator through the enrollment API with `force_enrollment`, so `ADMIN_USERNAME` and `ADMIN_PASSWORD` become required. Each of those enrollments takes the one admin-session lock shared by every worker, so learner setup queues behind it and a parallel run is slower than with the capability declared. | The cases about a learner enrolling themselves: TC-00008 (`tests/lms/catalog/enrollment.spec.ts`), the enrollment-window cases TC-00298 / 00299 (`tests/studio/settings/schedule-details.spec.ts`) and the invitation-only case TC-00271 (`tests/studio/settings/advanced.spec.ts`). | every release CI runs |

### Platform features and services

| Capability | What it means | Tag | Known to support |
| --- | --- | --- | --- |
| `studio` | Studio (the CMS) and the course-authoring MFE are present and the suite may author against them. Makes `CMS_BASE_URL` required and enables the `author` role. Undeclared, the whole `tests/studio/` tree skips, so an LMS-only target runs cleanly. | Every Studio and authored-content spec (most carry it through a shared tag list). | every release CI runs |
| `catalog-search` | Search and filtering in the catalog MFE, gated on the LMS's top-level `ENABLE_COURSE_DISCOVERY`. Without it the catalog has no search field, only a paginated list. Ask the install rather than assuming: `curl -s <LMS_BASE_URL>/api/mfe_config/v1 \| grep ENABLE_COURSE_DISCOVERY`. | The search cases of `tests/lms/catalog/discovery.spec.ts`, and the course reindex case (`tests/studio/outline/reindex.spec.ts`, which reads the catalog search). Discovery and enrollment journeys stay ungated. | every release CI runs |
| `email-inbox` | A mailbox the suite can read is configured (`MAIL_PROVIDER`, see `src/mail/`) and the target's mail reaches it. Declaring it without `MAIL_PROVIDER` is a configuration error. | The e-mail cases: password reset, dashboard e-mail settings, notification e-mail, bulk e-mail. | `main`, `verawood` (CI's Mailpit service) |
| `certificates` | Course certificates can be generated. The platform-wide switch is off on a fresh install. The suite turns it on through the admin account and skips without one. | The certificate specs: Studio settings, the instructor dashboard's Certificates tab and report, learner certificates, profile visibility. | every release CI runs |
| `special-exams` | `ENABLE_SPECIAL_EXAMS` is on (LMS and CMS; off on a default install): timed subsections register as exams, and the instructor dashboard offers its Special Exams tab. | TC-00541, and TC-00514's expected tab set. | `main`, `verawood` |
| `codejail` | A working codejail sandbox: Python-graded (`loncapa/python`) problems can be scored. A stock Tutor install has codejail configured but no sandbox that can start, so such a problem answers with no grade. | TC-00203 (`tests/studio/unit/python-grader.spec.ts`). | `verawood` with `tutor-contrib-codejail`. That plugin has no Tutor 23 (`main`) build yet. |
| `analytics` | Aspects (`tutor-contrib-aspects`: ClickHouse, Vector or Ralph, and Superset) is installed with its instructor-dashboard plugin: the dashboard's Reports tab embeds the Superset dashboards, and Superset signs users in through the LMS. Superset's origin is the one the platform advertises (`superset_url`) and must be same-site with the LMS. | The Reports tab and Superset coverage (TC-00542–00559), and TC-00514's expected tab set. | `main` (tutor-contrib-aspects 6.x); CI's `aspects` profile runs it on `main` (6.x, whose Reports app is on frontend-base 2) and `verawood` (5.1+, on frontend-base 1, which Verawood's site uses) |
| `analytics-in-context` | Aspects' Studio in-context metrics (`ASPECTS_ENABLE_STUDIO_IN_CONTEXT_METRICS`, off in Tutor): an Analytics page in the outline and unit sidebars. Requires `analytics`. | TC-00312–00316. | `main` (local stack) |
| `analytics-pii` | Aspects exposes learner PII (`ASPECTS_ENABLE_PII`, off in Tutor): the Reports tab offers the Individual Learner dashboard. Requires `analytics`. | TC-00544. | `main` (local stack) |

### Course and LMS features

| Capability | What it means | Tag | Known to support |
| --- | --- | --- | --- |
| `teams` | Course teams are available (the Teams tab, and team settings in Studio's Advanced Settings). | `tests/lms/teams/`, TC-00274, the ORA team-submissions switch (TC-00115). | every release CI runs |
| `notes` | Course notes: the notes service runs and `ENABLE_EDXNOTES` is on. On `main` it must be set as a flat setting, not only in `FEATURES` (`TUTOR-001`). | TC-00038 (`tests/lms/courseware/notes.spec.ts`). | every release CI runs |
| `wiki` | The course wiki is available (a Pages & Resources toggle and a course-home tab). | TC-00240 and the course-home wiki tab. | `main`, `verawood` |
| `cohorts` | Cohorts can be managed and linked to content groups. | TC-00292, TC-00058, TC-00539 and the instructor Cohorts tab. | every release CI runs |
| `courseware-navigation-sidebar` / `courseware-legacy-navigation` | In-course navigation is one surface with two implementations: the outline sidebar (verawood onward, TC-00047–00057) or the older in-course navigation. An install has one or the other. | The sidebar: `tests/lms/courseware/`, the course-home and Studio sidebar round trips. The legacy half has no specs yet: declaring it gates nothing, but keeps a target from also declaring the sidebar. | Sidebar: `main`, `verawood`. `ulmo` and earlier declare the legacy half. |

### Studio authoring

| Capability | What it means | Tag | Known to support |
| --- | --- | --- | --- |
| `content-libraries` | Content libraries v2 (Learning Core): the library-authoring MFE, `/api/libraries/v2/`, and reuse of library content in courses. Team management is `rbac`, not this. | `tests/studio/library/`, and the library cases in `tests/rbac/`. | `main`, `verawood`. `ulmo` and earlier are not covered. |
| `content-libraries-v1` | Legacy (modulestore) libraries and the migrator into v2. Hidden once `contentstore.new_studio_mfe.disable_legacy_libraries` is on. | The legacy-library and migration cases in `tests/studio/library/`. | `main`, `verawood` (a default install still creates them) |
| `content-libraries-v1-create` | Studio Home creates a legacy library: "New library" on the Legacy Libraries tab opens the authoring MFE's legacy create form (`/libraries-v1/create`). `master` dropped the form, so on `main` legacy libraries exist but are not created from the UI. Requires `content-libraries-v1`. | TC-00250. | `verawood` |
| `taxonomies` | Content tagging: the taxonomy pages (`ENABLE_TAGGING_TAXONOMY_PAGES`) and the tag drawers. Managing taxonomies needs the admin account. | `tests/studio/tagging/`, and tag filters in `tests/studio/library/`. | `main`, `verawood` |
| `competencies` | Competency taxonomies: the import wizard's Taxonomy Type select (Tags or Competency) and the type icon on each taxonomy card. Needs openedx-core `taxonomy_type` support, frontend-app-authoring #3208 / #3255, and openedx-platform #39086 / #39110 (the list and detail responses serve `taxonomy_type`); `verawood` pins openedx-core 1.0.3 and has none of them. Also the Competency Management entry points (the "Apply Competencies" menu item and card footer button) and the route guard on `/taxonomy/<id>/competencies`: frontend-app-authoring #3261 and #3264, from openedx-core #663 and #707. Also the competency tree on the Competency Management page (the nested tree, Competency IDs, hover and click over the whole node, scrolling inside its column): frontend-app-authoring #3218, #3260, #3291 and #3277, from openedx-core #680, #821 and #835. Also the Import Competency Framework button in the Competency Management page header: frontend-app-authoring #3263, from openedx-core #706. Also re-importing a Competency taxonomy with `previous_id`, which changes a tag's Competency ID in place, re-importing tags with parents (parents exchanging IDs, children moving between parents, in any row order, a child whose parent the import deletes becoming a root or moving under a kept tag), the rejection of a re-import file the backend cannot apply (in the wizard: an unknown `previous_id`, several errors shown in one block, a child naming its renamed parent's old ID; at the import endpoints also a repeated `previous_id`, an ID another tag keeps, a parent cycle, a tree deeper than the limit, an unknown parent, a parent the import deletes, and the row number in each parent error), and the external ID the backend generates for a tag created without one: openedx-core #673, #858, #892, #893 and #758, from openedx-core PRs #804, #877, #953, #977 and #825. Also the start-date filter of the course search pane on the Competency Management page, which sends the picked days as local-day datetimes with the browser's UTC offset: frontend-app-authoring #3278 and openedx-platform #39163, from openedx-core #834 and #842. Requires `taxonomies`. | `tests/studio/tagging/taxonomy-type.spec.ts`, `tests/studio/tagging/competency-entry-points.spec.ts`, `tests/studio/tagging/competency-route-guard.spec.ts`, `tests/studio/tagging/competency-tree.spec.ts`, `tests/studio/tagging/import-competency-framework.spec.ts`, `tests/studio/tagging/taxonomy-reimport-previous-id.spec.ts`, `tests/studio/tagging/tag-external-id.spec.ts`, `tests/studio/tagging/taxonomy-reimport-parents.spec.ts`, `tests/studio/tagging/taxonomy-reimport-errors.spec.ts`, `tests/studio/tagging/competency-course-search.spec.ts`. | `main` |
| `studio-sidebar` | The Verawood authoring sidebar: the Info / Add / Align / Help rail on the outline and the Info / Add / Align rail on the unit page. | `tests/studio/sidebar/`, and the Align cases in `tests/studio/tagging/`. | `main`, `verawood`. Not rendered on `ulmo` and earlier. |
| `upload-agreements` | Upload agreements gate the Files and Videos uploads (the `AGREEMENT_GATING` MFE-config map plus `/api/agreements/v1/`). Declared but with no gating map, the case fails. | `tests/studio/files/agreements.spec.ts` (TC-00501–00507). | `main`, `verawood` (CI sets the map in its Tutor plugin) |

### Optional XBlocks

Component types an author can add to a unit. Each ships with a stock Tutor
image; a target that removed one leaves it undeclared. Blocks the platform bundles
and nobody removes (poll, word cloud, annotatable, …) have no capability, so a
missing one fails.

| Capability | What it means | Tag | Known to support |
| --- | --- | --- | --- |
| `ora` | Open Response Assessment (`openassessment`, edx-ora2). | TC-00221, TC-00115, ORA notifications. | every release CI runs |
| `ora-grading` | The ORA staff grading MFE (`frontend-app-ora-grading`, at `ORA_GRADING_MFE_URL`) is deployed and may grade: the course waffle flag `openresponseassessment.enhanced_staff_grader` is on, for everyone or for the suite's courses. With the flag off the MFE only runs a read-only demo, and the case fails. Tutor's MFE plugin ships the MFE and turns the flag on for everyone. Requires `ora`. | `tests/lms/ora-grading/`, including the staff grade of TC-00221. | `main`, `verawood` |
| `drag-and-drop-v2` | `drag-and-drop-v2` (xblock-drag-and-drop-v2). | TC-00220. | every release CI runs |
| `pdf-xblock` | `pdf` (xblocks-contrib) under the Advanced tile. | The PDF component and library-PDF cases (TC-00508–00512). | `main`, `verawood` |
| `lti` | `lti_consumer` under the Advanced tile. The block is added and configured; no tool launch is asserted. | TC-00212 (LTI) and the advanced-module matrix. | every release CI runs |
| `lti-tool` | An LTI 1.3 tool, chosen by `LTI_TOOL_PROVIDER` ([LTI](lti.md)), can be launched from the target. With `local` (the default), the suite's own tool (`scripts/lti-tool.mts`): the run starts it on this machine; the browser reaches it at `LTI_TOOL_BASE_URL` (default `http://lti.<LMS host>:8765`, which must be same-site with the LMS and is mapped to this machine), and the tool reaches the LMS. Blocks hold the tool's public key, so the LMS never calls the tool. With `saltire`, the public saLTIre emulator, for a public instance. Requires `lti`. | The LTI 1.3 cases in `tests/lms/lti/`: launches and roles (TC-00653), grades through AGS (TC-00655, TC-00656), deep linking (TC-00657), course membership through NRPS (TC-00658), a duplicated component (TC-00659), personal-data sharing and consent (TC-00660). | `main` (lti-consumer-xblock 11.5) |
| `lti-tool-claims` | The LTI tool reports every claim a launch carried: roles, the shared name and email, custom parameters. Requires `lti-tool`; a declared feature the selected provider (`LTI_TOOL_PROVIDER`) lacks fails the run. | The launch-role cases (TC-00653), personal-data sharing (TC-00660), deep linking's `custom` (TC-00657). | `main` (`local`; `saltire` on a public instance) |
| `lti-tool-services` | The LTI tool calls the platform's AGS and NRPS as the tool, so the platform must be reachable from it. Requires `lti-tool-claims`: the service endpoints and the learner's id arrive as launch claims. | Grades (TC-00655, TC-00656), the roster (TC-00658), and their negatives. | `main` (`local`; `saltire` on a public instance) |
| `lti-tool-deep-linking` | The LTI tool answers a deep-linking request with a resource the test picks. Requires `lti-tool`. | TC-00657. | `main` (`local`; `saltire` on a public instance) |
| `lti-tool-inline` | The LTI tool can be launched in the block's iframe, not only in a new window. Requires `lti-tool`. | The inline launch cases: TC-00653's learner launch and TC-00660's inline consent. | `main` (`local`; `saltire` on a public instance) |
| `lti-store` | LTI Store (`openedx-ltistore`) is installed with its `OPEN_EDX_FILTERS_CONFIG` pipeline in the LMS and Studio, so an LTI block can use a reusable configuration (`lti_store:<slug>`) kept in Django admin. Not in stock Tutor. The suite creates the configuration and turns the course's `lti_consumer.enable_external_config_filter` flag on through the admin account, and skips without one. Requires `lti-tool`. See [LTI](lti.md#lti-store). | TC-00661 (`tests/lms/lti/lti-store.spec.ts`). | `main` with openedx-ltistore 1.1.4 (CI's `lti` profile) |
| `scorm` | `scorm` under the Advanced tile. The block is added; no package is played. | TC-00212 (SCORM). | every release CI runs |
| `edx-sga` | Staff Graded Assignment (`edx_sga`) under the Advanced tile. | TC-00212 (SGA) and the matrix. | every release CI runs |

### Roles and permissions (openedx-authz)

| Capability | What it means | Tag | Known to support |
| --- | --- | --- | --- |
| `rbac` | Roles and permissions under openedx-authz: `/api/authz/v1/` and the Roles and Permissions console (the admin-console MFE at `ADMIN_CONSOLE_URL`). Course roles need `authz.enable_course_authoring` per course or org, which the specs set themselves. | `tests/rbac/`. | `main`, `verawood` (openedx-authz 1.23 and 1.21) |
| `rbac-global` | AuthZ course authoring is on for the **whole site**. Never on by default: enabling it locks every unmigrated course's team out of Studio. | TC-00560's first entry point (Studio Home's console link). | not verified in CI: it needs a profile of its own, because it cannot share an install with the rest of the suite |

### Release differences

These mark behaviour that really differs between releases, usually a regression
or a fix, so the gap shows as an undeclared capability rather than a
permanently red case. Declare one where the behaviour is right.

| Capability | What it means | Tag | Known to support |
| --- | --- | --- | --- |
| `rbac-console-next` | The Roles and Permissions console of the release after `verawood` (`@openedx/frontend-app-admin-console` 1.0.0-alpha.13 and later, on openedx-authz 4.x). One capability for everything that console does differently, since it all ships together: Assign Role is a full-screen modal opened from the console, not the `/authz/assign-role` route (frontend-app-admin-console#283); the permission matrix offers only the scope types the viewer may see a team for (#268); its library half has one row per API permission (`verawood` renders 14 rows for 11, wg-build-test-release#609); Course Editor and Course Auditor are live instead of greyed "coming soon" (#209); the card around the matrix is its scroller at phone width, with a scroll-to-top control once the page has scrolled (#250); and the user audit view is laid out like the Team Members table, with a greyed delete control on your own admin row (#255) and a working one on a course-scope assignment (`RBAC-014`, #258; where this is not declared that removal runs as an expected failure). Requires `rbac`. | How `AssignRoleWizard` opens (every wizard case), the both-halves setup of the permission-matrix cases, and the fidelity, live-roles and scroll halves of TC-00569 and the layout halves of TC-00565 and TC-00567; the console removal of TC-00620; the role-key check of TC-00619 (an expected failure where this is not declared, `RBAC-003`). | `main` |
| `rbac-self-revoke-guard` | The authz API refuses an admin removing its own admin role (`cannot_remove_own_admin_role`, openedx-authz ≥ 2.0.0, openedx-authz#543). `verawood` pins 1.23.0, which removes it (`RBAC-007`). Requires `rbac`. | The API half of TC-00567. | `main` |
| `rbac-error-view-action` | The console's not-found view offers a working way back. On `main` the action does nothing (`RBAC-008`). | TC-00442. | `verawood` |
| `certificate-web-view` | The certificate web view renders on an install with no marketing site. `master` answered 500 from openedx-platform#38720 until openedx-platform#39247 (2026-10-20) (`CERT-002`). | The render half of TC-00033. | `main`, `verawood`, `ulmo`, `teak`, `sumac`, `redwood` |
| `recommender-studio-settings` | The recommender's Studio editor shows the settings it saved (recommender-xblock ≥ 5.1.0). `verawood` pins 5.0.0 (`XBLOCK-002`). | TC-00132. | `main` |
| `notes-html-annotatable` | The notes tool can annotate HTML components: the LMS wraps the extracted HTML block (openedx-platform#38748, `master` 2026-12-03). `verawood` renders the tool but no annotatable text (`NOTES-001`). Requires `notes`. | TC-00038's take-a-note case, an expected failure where undeclared. | `main` |
| `outline-unhide-draft` | Un-hiding a unit in the outline's Configure dialog saves a draft; only hiding auto-publishes (frontend-app-authoring#3284). `verawood` auto-publishes every save. | TC-00161's draft case. | `main` |
| `outline-library-sync` | A unit reused from a library shows an update button on its course-outline card once the library publishes a newer version. `verawood` offers the update on the course Libraries page and the unit page only. | TC-00348's outline-card case. | `main` |
| `editor-toolbar-names` | The Studio rich-text editors' toolbar buttons carry TinyMCE's command name in `data-mce-name` (TinyMCE 7.1 and later; `main` ships 8). `verawood` ships TinyMCE 5, whose buttons have only a localized label, so nothing non-localized tells them apart. | The toolbar halves of TC-00217, TC-00218 and TC-00247, and the image gallery cases of `tests/studio/components/text-editor.spec.ts`; formatting by keyboard shortcut is not gated. | `main` |
| `studio-sidebar-narrow-layout` | The authoring sidebar fits a narrower window: the panel's width is capped to the window and its rail stacks above it when there is no room. On `verawood` the panel keeps its minimum width and pushes the rail past the right edge, so the page scrolls sideways (`AUTH-007`). | TC-00482's no-sideways-scroll case; the rest of the case is not gated. | `main` |
| `component-access-reopen` | "Manage Access" on a unit page's component, opened again after a save, shows the restriction just saved. On `main` it reopens at its default, with no group checked, until the page is reloaded (`STUDIO-014`). | The reopened-dialog case of `tests/studio/unit/access-and-links.spec.ts`; the save itself is not gated. That case is held (`fixme`) on `STUDIO-013`, so for now this gates nothing that runs; it is kept for when the `fixme` lifts. | `verawood` |
| `live-settings-load-error` | The Live dialog in Pages & Resources shows the connection-error alert when the course's Live configuration cannot be read (frontend-app-authoring#3400). Before it, `verawood` included, the dialog renders an empty form that a Save would write over the saved settings (`AUTH-008`). | The load-error case of `tests/studio/pages-resources/live-settings.spec.ts`; the rest of the spec is not gated. | `main` |
| `analytics-in-context-cards` | The outline cards' Analytics buttons open the element's own in-context analytics. frontend-plugin-aspects 3.0.1 reads the selection from the authoring MFE's `currentItemData`, which `master` removed, so on `main` they show the course's view (`ASPECTS-009`). Requires `analytics-in-context`. | TC-00314's card-opens-element case. | `verawood` (not yet run there) |
| `analytics-staff-video-counts` | Course Comparison's video-count charts answer course staff. Superset 6.0.0 (tutor-contrib-aspects 4.x) aliases each table its row-level security filters as `schema.table`, so the charts' `dim_course_blocks.<column>` references fail for every RLS-limited user (`ASPECTS-011`); 6.1.0 (5.1+ and 6.x) does not. Requires `analytics`. | TC-00554's video-count case. | Superset 6.1 targets: tutor-contrib-aspects 5.1+ and 6.x (`main` and `verawood`); not the 4.x line |

### Content

Properties of the catalog and of the configured course (`COURSE_KEY`) that a
default install lacks. A target that has the content declares them. CI's
`extended` profile seeds it (`.ci/seed/extended.sh`).

| Capability | What it means | Tag | Known to support |
| --- | --- | --- | --- |
| `multi-org-catalog` | The catalog lists courses of at least two organizations, so its organization filter can narrow the list. | TC-00017's organization-filter case. | `main`, `verawood` (seeded) |
| `course-intro-video` | The configured course has a YouTube intro video on its About page. The demo course has none. | TC-00013's intro-video case. | `main`, `verawood` (seeded) |
