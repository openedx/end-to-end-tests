# Findings log

Defects and content problems this suite has surfaced in the Open edX platform,
its MFEs and the demo course, recorded as they were measured so they can be filed
upstream and tracked afterwards. It covers every epic the suite has run so far.

Each finding carries an ID that is quoted in `test.fixme()` reasons and in code
comments, so a skipped test or a workaround can be traced back to its cause. IDs
are stable — never renumber one, even after the finding is fixed.

A finding is recorded here whether or not it has an issue yet. The table below is
the index: it names the repo the defect belongs to and the current status,
including the issue number once one exists. Entries are added as the work that
found them opens a pull request, so a reviewer can see what the branch worked
around and why.

Nothing here is filed automatically. Findings are written up as they are
measured, and issues are opened by hand from them.

| ID          | Repo / target                                            | Status                                                                         |
| ----------- | -------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `DEMO-001`  | `openedx/openedx-demo-course`                            | open, `fixme` in `discovery.spec.ts`                                           |
| `LEARN-001` | `openedx/frontend-app-learning`                          | open, `fixme` in `outline.spec.ts`                                             |
| `PLAT-001`  | `openedx/edx-platform` (completion-on-view)              | **filed**  - [#459](https://github.com/openedx/completion/issues/459), blocks the 100%-completion crawl                                         |
| `PLAT-002`  | `openedx/edx-platform` (video handlers) + `overhangio/tutor` (demo transcripts) | **filed** - [#39211](https://github.com/openedx/openedx-platform/issues/39211) and [tutor#1506](https://github.com/overhangio/tutor/issues/1506) (tracked here as [#115](https://github.com/openedx/end-to-end-tests/issues/115)), no `fixme` — playback is not asserted |
| `PLAT-003`  | `openedx/edx-platform` / `frontend-app-learning` (video) | **superseded** — HTML5 videos are drivable (issue #41); `fixme` lifted, only YouTube-only videos remain out of reach |
| `DEMO-002`  | `openedx/openedx-demo-course`                            | **resolved — not a content defect** (2026-10-13); suite-side: import an answer key |
| `CAT-160`   | `openedx/frontend-app-catalog`                           | **filed** — [#160](https://github.com/openedx/frontend-app-catalog/issues/160) |
| `CAT-161`   | `openedx/frontend-app-catalog`                           | **filed** — [#161](https://github.com/openedx/frontend-app-catalog/issues/161) |
| `BASE-001`  | `openedx/frontend-base` (shell header/footer)            | open, `test.fail` in `discovery.spec.ts`, gated `@frontend-base`               |
| `RBAC-001`  | `openedx/frontend-app-admin-console`                     | open, shapes every anchor in `selectors/admin-console.ts`                      |
| `RBAC-002`  | `openedx/openedx-authz`                                  | **duplicate** - [openedx-authz#347](https://github.com/openedx/openedx-authz/issues/347) (tracked here as [#127](https://github.com/openedx/end-to-end-tests/issues/127)), `fixme` in `team-members.spec.ts` (TC-00568) |
| `RBAC-003`  | `openedx/frontend-app-admin-console`                     | **resolved — by design** (2026-11-10): hidden legacy roles show their role key; [frontend-app-admin-console#259](https://github.com/openedx/frontend-app-admin-console/issues/259) closed (tracked here as [#138](https://github.com/openedx/end-to-end-tests/issues/138)); TC-00619's role test is `disputed` on `main`, an expected failure on `verawood` (empty cell) |
| `RBAC-004`  | `openedx/frontend-app-admin-console`                     | **resolved — by design** (2026-10-13), test plan: [wg-build-test-release#619](https://github.com/openedx/wg-build-test-release/issues/619) (tracked here as [#137](https://github.com/openedx/end-to-end-tests/issues/137)); TC-00440/00441/00443 asserted against what it does render |
| `RBAC-005`  | `openedx/paragon` (`Pagination`'s Next button), seen in the admin console | **filed** - [paragon#4499](https://github.com/openedx/paragon/issues/4499) (tracked here as [#149](https://github.com/openedx/end-to-end-tests/issues/149)), pager located by position instead |
| `RBAC-006`  | `openedx/frontend-app-admin-console`                     | open, three axe rules baselined for console scans                              |
| `RBAC-007`  | `openedx/openedx-authz` + console                        | **filed** - [openedx-authz#526](https://github.com/openedx/openedx-authz/issues/526) (tracked here as [#126](https://github.com/openedx/end-to-end-tests/issues/126)) — **resolved on `main`** (openedx-authz#543, ≥ 2.0.0); `verawood` (1.23.0) still allows it. TC-00567's API test is gated `rbac-self-revoke-guard` |
| `RBAC-008`  | `openedx/frontend-app-admin-console`                     | **filed** - [frontend-app-admin-console#260](https://github.com/openedx/frontend-app-admin-console/issues/260) (tracked here as [#139](https://github.com/openedx/end-to-end-tests/issues/139)), regression on `main`; TC-00442 gated on `rbac-error-view-action` |
| `RBAC-009`  | `openedx/frontend-app-admin-console`                     | **resolved — does not reproduce on `main`** (2026-10-13); a11y residue split out as `RBAC-018`; TC-00569's scroll case rewritten for the new layout (2026-11-23) |
| `RBAC-018`  | `openedx/frontend-app-admin-console` (matrix row labels are not row headers) | open, not asserted — found while re-checking `RBAC-009` |
| `RBAC-019`  | `openedx/frontend-app-admin-console` (Roles and Permissions tab lists roles; the matrix moved to each role's Comparison tab) | open — a redesign, not a defect; runtime `test.fail` on all four TC-00569 tests where the tab shows the roles list (`PermissionsMatrix.replacedByRolesList`), until they are rewritten for the role page |
| `RBAC-010`  | BTR test plan (TC-00573 draft clause)                    | **resolved** — by design: `view_library` serves drafts to every role; [wg#618](https://github.com/openedx/wg-build-test-release/issues/618) (tracked here as [#120](https://github.com/openedx/end-to-end-tests/issues/120)), `disputed` sibling on TC-00573 |
| `RBAC-011`  | `openedx/frontend-app-authoring`                         | **filed** - [frontend-app-authoring#3310](https://github.com/openedx/frontend-app-authoring/issues/3310) (tracked here as [#132](https://github.com/openedx/end-to-end-tests/issues/132)), asserted as a 403 on the offered action (TC-00572) |
| `RBAC-012`  | sheet vs platform (`openedx-authz` roles)                | open, platform's model asserted on TC-00571                                    |
| `RBAC-013`  | `openedx/frontend-app-authoring`                         | **filed** - [frontend-app-authoring#3311](https://github.com/openedx/frontend-app-authoring/issues/3311) (tracked here as [#133](https://github.com/openedx/end-to-end-tests/issues/133)), `test.fail` sibling on TC-00575 |
| `RBAC-014`  | `openedx/frontend-app-admin-console`                     | **fixed on `main`** (2026-11-24) - [frontend-app-admin-console#258](https://github.com/openedx/frontend-app-admin-console/issues/258) closed (tracked here as [#136](https://github.com/openedx/end-to-end-tests/issues/136)); still present on `verawood`, where TC-00620's console removal runs as an expected failure and TC-00577's skips (`rbac-console-next`) |
| `RBAC-015`  | `openedx/edx-platform` / `openedx-authz`                 | **filed** - [authz#521](https://github.com/openedx/openedx-authz/issues/521) (tracked here as [#118](https://github.com/openedx/end-to-end-tests/issues/118)), `test.fail` on TC-00640 |
| `RBAC-016`  | BTR test plan (TC-00632 expectation)                     | **resolved** — by design: re-runs never copied the team; [wg#617](https://github.com/openedx/wg-build-test-release/issues/617) (tracked here as [#119](https://github.com/openedx/end-to-end-tests/issues/119)), TC-00632 marked `disputed` |
| `RBAC-017`  | `openedx/frontend-app-admin-console` (`verawood`)        | **filed** — [wg#609](https://github.com/openedx/wg-build-test-release/issues/609), fixed on `main`; gates `rbac-console-next` |
| `AUTH-004`  | `openedx/frontend-app-authoring`                         | open, not asserted — Help topics are, their doc links are not                  |
| `AUTH-005`  | `openedx/frontend-app-authoring` (outline card selection is mouse-only) | open, not asserted — **narrowed** (2026-11-23): a card's row is focusable and selects on Enter, but has no role or name |
| `AUTH-006`  | `openedx/frontend-app-authoring` (outline sidebar menu, `verawood` only) | open, not filed — worked around: TC-00485 reloads the outline before Move Up; not present on `main` |
| `AUTH-007`  | `openedx/frontend-app-authoring` (sidebar at narrow widths, `verawood` only) | open, not filed — TC-00482's no-sideways-scroll case runs on `main` only (`studio-sidebar-narrow-layout`); not present on `main` |
| `BASE-002`  | `openedx/frontend-base` (shell header)                   | open, no `fixme` — worked around by selector                                   |
| `PLAT-004`  | `openedx/edx-platform` (`login_session`)                 | open, no `fixme` — the suite no longer makes the call                          |
| `TUTOR-001` | `overhangio/tutor` (+ any plugin setting the old key)    | open, no `fixme` — handled by the `catalog-search` capability                  |
| `STUDIO-001` | `openedx/edx-platform` (`create_new_course`)            | **filed** - [#569](https://github.com/openedx/edx-organizations/issues/569), `fixme` in `tests/studio/bootstrap.spec.ts` — worked around in `ensureCourse` |
| `PLAT-005`  | `openedx/edx-search` (`delete_course` → search index)  | **resolved on `main`** — [edx-search#283](https://github.com/openedx/edx-search/pull/283) in 5.0.3 (tracked here as [#117](https://github.com/openedx/end-to-end-tests/issues/117)); `verawood` still pins 5.0.0; no `fixme` — operator-side command |
| `STUDIO-002` | `openedx/edx-platform` (`create_new_course` org enforcement) | **filed** - [#39084](https://github.com/openedx/openedx-platform/issues/39084), `fixme` in `tests/studio/home/create-course.spec.ts`                     |
| `STUDIO-003` | `openedx/frontend-app-course-authoring` (course outline a11y) | open, per-screen a11y tolerance in `tests/studio/home/create-course.spec.ts`  |
| `STUDIO-004` | `openedx/frontend-app-course-authoring` (grading page a11y) | open, per-screen a11y tolerance in `tests/studio/settings/grading.spec.ts`  |
| `PLAT-006`  | `openedx/edx-platform` (`course_details` PUT, `self_paced`)  | **filed** - [#39094](https://github.com/openedx/openedx-platform/issues/39094), no `fixme` — worked around in `updateCourseDetails`                      |
| `STUDIO-005` | `openedx/edx-platform` (`/api/enrollment/v1/course` read staleness) | **resolved** — by design: a 60 s cache (`ENROLLMENT_COURSE_DETAILS_CACHE_TIMEOUT`); suite reads Studio `course_details` instead; TC-00298/TC-00299 pass |
| `STUDIO-006` | `openedx/frontend-app-course-authoring` (certificates page empty without a cert-bearing mode) | **resolved — does not reproduce** (2026-10-13): the page explains the missing mode; suite still adds an `honor` mode for the form; TC-00275/276/279 pass |
| `STUDIO-007` | `openedx/frontend-app-course-authoring` (Import dropzone's file input has no label) | open, no `fixme` — a11y `label` baselined on the `studio-import` scan only; TC-00309 passes; `label` is also baselined on the `studio-competency-import-upload` scan |
| `STUDIO-008` | `openedx/frontend-app-course-authoring` (Custom Pages draggable list is a `<ul>` of `<div>`s) | open, no `fixme` — a11y `list` baselined on the `studio-custom-pages` scan only; TC-00237 passes |
| `PLAT-007`  | `openedx/edx-platform` (Blocks API on a not-yet-started course) | **filed** - [#39115](https://github.com/openedx/openedx-platform/issues/39115), `fixme` planned in Epic 8 `future-dated.spec.ts` — learner readings use `course_metadata` instead |
| `PLAT-008`  | `openedx/edx-platform` (subsection gating by completion) | **filed** - [#39114](https://github.com/openedx/openedx-platform/issues/39114), `test.fail` in `tests/studio/outline/gating.spec.ts` (TC-00160)              |
| `LIB-001`   | `openedx/edx-platform` (`delete_library`, content libraries v2) | **filed** - [#39117](https://github.com/openedx/openedx-platform/issues/39117), found in the Epic 10 probe — the per-test seeded libraries cannot be torn down; teardown is best effort |
| `LIB-002`   | `openedx/frontend-app-course-authoring` (course "Review Content Updates" tab) | **resolved — by design** (2026-10-13): async link creation, not a defect; TC-00348 uses a fresh course + reload-poll, TC-00346 uses the unlagged unit-page path |
| `LIB-003`   | `openedx/frontend-app-authoring` (library components page, `target-size` after publish) | open, no `fixme` — baselined on the `library-components` scan only; CI `main` only; TC-00321 passes |
| `LIB-005`   | `openedx/frontend-app-authoring` (library MFE controls distinguishable only by localized labels or position) | **filed** - [frontend-app-authoring#3309](https://github.com/openedx/frontend-app-authoring/issues/3309) (tracked here as [#131](https://github.com/openedx/end-to-end-tests/issues/131)), no `fixme` — anchors are Paragon event keys, `name`/`id` attributes and positions; every positional action waits for the request it must cause |
| `LIB-004`   | `openedx/frontend-app-authoring` (library MFE: five serious axe rules) | open, no `fixme` — baselined as `LIBRARY_A11Y_BASELINE` on the library scans only |
| `STUDIO-009` | `openedx/edx-platform` (Studio settings save endpoints renamed on `main`) | open, no `fixme` — the API client picks the route per release
| `PLAT-009`  | `openedx/edx-platform` (course-home navigation view after a publish) | **filed** - [#39116](https://github.com/openedx/openedx-platform/issues/39116), `fixme` in `tests/studio/outline/sidebar.spec.ts` — 500 until the CMS worker outline task lands
| `INSTR-001` | `openedx/frontend-app-instructor` (controls distinguishable only by localized labels or position)    | **filed** - [frontend-app-instructor-dashboard#257](https://github.com/openedx/frontend-app-instructor-dashboard/issues/257) (tracked here as [#134](https://github.com/openedx/end-to-end-tests/issues/134)), no `fixme` — selectors anchor on roles and structure
| `INSTR-002` | `openedx/edx-platform` (report generation returns no task id) | **filed** - [#39209](https://github.com/openedx/openedx-platform/issues/39209) (tracked here as [#114](https://github.com/openedx/end-to-end-tests/issues/114)), no `fixme` — the suite polls the report list instead
| `INSTR-003` | `openedx/edx-platform` (`grading-config` is an HTML dump)     | **filed** - [#39212](https://github.com/openedx/openedx-platform/issues/39212) (tracked here as [#116](https://github.com/openedx/end-to-end-tests/issues/116)), no `fixme` — the suite reads the grading policy API instead
| `INSTR-004` | `openedx/edx-platform` (course-home dates API omits a graded subsection) | **resolved** — by design: assignment dates are gated on the `course_experience.relative_dates` flag (default off); date extensions are asserted through `progress`
| `INSTR-005` | `openedx/frontend-app-instructor` (prohibited ARIA attribute) | open, no `fixme` — baselined on the instructor scans only
| `NOTIF-001` | `openedx/edx-platform` (`v3/configurations/` PUT, e-mail cadence) | **filed** - [openedx-platform#39221](https://github.com/openedx/openedx-platform/issues/39221) (tracked here as [#121](https://github.com/openedx/end-to-end-tests/issues/121)), no `fixme` — the client always sends `notification_channel`
| `NOTIF-002` | `edx-ora2` (staff grader `initialize` as a learner)           | **filed** - [edx-ora2#2460](https://github.com/openedx/edx-ora2/issues/2460) (tracked here as [#129](https://github.com/openedx/end-to-end-tests/issues/129)), no `fixme` — not asserted; the suite only calls it as staff
| `NOTIF-003` | `openedx/frontend-app-account` (preference switches have no names) | **filed** - [#1464](https://github.com/openedx/frontend-app-account/issues/1464) (tracked here as [#49](https://github.com/openedx/end-to-end-tests/issues/49)), a11y `label` baselined on the preference-centre scan only; TC-00472 passes
| `NOTIF-004` | `openedx/edx-platform` (`send_email_digest` is a no-op)       | open, `fixme` + `knownGap` on TC-00478 / TC-00480
| `DISC-001`  | `openedx/frontend-app-discussions` (post list ARIA)           | open, no `fixme` — two axe rules baselined on the discussions scans only
| `DISC-002`  | `openedx/edx-platform` (DELETE of a missing thread; forum v2 error not mapped) | **filed** - [openedx-platform#39225](https://github.com/openedx/openedx-platform/issues/39225) (tracked here as [#128](https://github.com/openedx/end-to-end-tests/issues/128)), no `fixme` — suite deletes each thread once
| `BASE-003`  | `openedx/frontend-base` (shell header menu toggle unnamed)    | open, no `fixme` — `button-name` baselined on the landing and course About scans only (`SHELL_CHROME_A11Y_BASELINE`)
| `BASE-005`  | `openedx/frontend-base` (shell header menu empty when signed out) | **filed** - [frontend-base#322](https://github.com/openedx/frontend-base/issues/322) (tracked here as [#151](https://github.com/openedx/end-to-end-tests/issues/151)), `test.fail` on TC-00061 at phone and tablet widths, applied where the shell renders (`KNOWN_CHROME_DEFECTS`)
| `BASE-006`  | `openedx/frontend-base` (`updateSiteLanguage` races its own two requests) | open, runtime `fixme` on TC-00066 where the Account page renders in the shell (`KNOWN_CHROME_DEFECTS`, intermittent)
| `BASE-007`  | `openedx/frontend-base` + `frontend-app-learner-dashboard` (no primary links outside the dashboard) | open, no `fixme` — TC-00071 reaches the dashboard through the shell header's logo and asserts the profile's header offers no primary link
| `CATALOG-001` | `openedx/frontend-app-catalog` (filter facet values camel-cased) | **filed** - [frontend-app-catalog#171](https://github.com/openedx/frontend-app-catalog/issues/171) (tracked here as [#153](https://github.com/openedx/end-to-end-tests/issues/153)), no `fixme` — TC-00017 compares organizations case-insensitively
| `LEARN-002` | `openedx/frontend-component-header` (learning header Help link `href="null"`) | **filed** - [frontend-component-header#685](https://github.com/openedx/frontend-component-header/issues/685) (tracked here as [#152](https://github.com/openedx/end-to-end-tests/issues/152)), `test.fail` on the no-Help-link tests of TC-00020 / TC-00021 where the learning header renders (`KNOWN_CHROME_DEFECTS`)
| `BASE-004`  | `openedx/frontend-base` + legacy headers (logo sizes differ across generations) | open, `test.fail` on TC-00060 wherever its pages mix the shell with a legacy header (`KNOWN_CHROME_DEFECTS`)
| `FP-001`    | `openedx/frontend-platform` (`<html lang>` never follows the chosen language) | open, `test.fail` on TC-00066's page-language test wherever a legacy header renders one of its pages (`KNOWN_CHROME_DEFECTS`)
| `LMS-001`   | `openedx/edx-platform` (legacy course Bookmarks page breadcrumb link) | open, no `fixme` — `link-in-text-block` baselined on the `course-bookmarks` scan only
| `LEARN-003` | `openedx/frontend-app-learning` (course tabs overflow a phone screen) | open, expected failure on TC-00056's "fits the screen" test; page-object workaround for the tray's collapse click
| `LEARN-004` | `overhangio/tutor-mfe` (no in-context discussions sidebar while Learning is a frontend app and Discussions a legacy MFE) | open — by design until [tutor-mfe#387](https://github.com/overhangio/tutor-mfe/pull/387); runtime `test.fail` on TC-00029 and TC-00053 where the unit page renders in the shell (`discussionsSidebarDefect`) |
| `EXAM-001`  | `openedx/frontend-lib-special-exams` 5.0.0 (CommonJS build bundles a second React Query; learning MFE crashes on `main`) | **fixed** in 5.0.1 (2026-10-16) - [frontend-lib-special-exams#178](https://github.com/openedx/frontend-lib-special-exams/issues/178) (tracked here as [#148](https://github.com/openedx/end-to-end-tests/issues/148)); was a `main`-only regression from 2026-10-15, no `fixme`
| `NOTES-001` | `openedx/edx-platform` / `openedx/xblocks-contrib` (HTML blocks not annotatable) | **filed** - [openedx-platform#39223](https://github.com/openedx/openedx-platform/issues/39223) (tracked here as [#123](https://github.com/openedx/end-to-end-tests/issues/123)), `test.fail` on TC-00038's take-a-note test
| `FOOTER-001` | `openedx/frontend-component-footer` (no legal / copyright line) | open, no `fixme` — TC-00063 and TC-00064 run only where the shell renders the footer (`@frontend-base`)
| `DEMO-003`  | `openedx/edx-platform` (no effort estimates for courses with external videos) | **filed** - [openedx-platform#39224](https://github.com/openedx/openedx-platform/issues/39224) (tracked here as [#124](https://github.com/openedx/end-to-end-tests/issues/124)), no `fixme` — TC-00027 runs on a video-free course of the suite's own
| `CERT-002`  | `openedx/edx-platform` (certificate web view 500 without a marketing site; regression on `master`) | **filed** - [openedx-platform#39222](https://github.com/openedx/openedx-platform/issues/39222) (tracked here as [#122](https://github.com/openedx/end-to-end-tests/issues/122)), TC-00033's render test gated on `certificate-web-view` (undeclared on `main`)
| `PROF-002`  | `openedx/frontend-app-profile` (no certificate-visibility control, wg#582) | **filed** — [wg#582](https://github.com/openedx/wg-build-test-release/issues/582), `test.fail` + `knownGap` on TC-00067's UI test
| `PROF-003`  | `openedx/frontend-app-profile` (empty country list, wg#575)   | **filed** — [wg#575](https://github.com/openedx/wg-build-test-release/issues/575), `test.fail` on TC-00068's add-a-location test
| `PROF-004`  | `openedx/frontend-app-profile` (unnamed icon buttons at phone width) | open, no `fixme` — `button-name` baselined on the profile scans only (`PROFILE_A11Y_BASELINE`)
| `INSTR-006` | `openedx/frontend-app-instructor` (filter selects unnamed)    | open, no `fixme` — baselined on the instructor scans only
| `INSTR-007` | `openedx/edx-platform` (problem-responses report fails silently) | **filed** - [#39119](https://github.com/openedx/openedx-platform/issues/39119), no `fixme` — the spec waits for the Blocks API before generating
| `INSTR-008` | `openedx/edx-platform` (TC-00522, wg-build-test-release#608)  | **not reproduced** — case committed green on both targets
| `LIB-006`   | `openedx/frontend-app-authoring` (TC-00422, wg-build-test-release#604) | **not reproduced** — case committed green on both targets
| `AUTH-001`  | `openedx/frontend-app-authoring` (Verawood sidebar a11y)      | open, no `fixme` — baselined as `SIDEBAR_A11Y_BASELINE` on the sidebar scans only
| `AUTH-002`  | `openedx/frontend-app-authoring` (unit card not selectable from the outline) | open, **worked around** (2026-11-23): no mouse target on `main` at any width, but the unit's row selects on Enter; TC-00489 drives that, at a wide viewport for `verawood`'s header strip |
| `AUTH-003`  | `openedx/frontend-app-authoring` (TC-00491/00496, wg-build-test-release#587/#578) | **not reproduced** — all three cases committed green on both targets
| `TAG-001`   | `openedx/edx-platform` (author tagging its own course)        | **resolved** — no defect; the earlier 403 was a pre-migration course
| `TAG-002`   | `openedx/frontend-app-authoring` (outline tag counts, wg-build-test-release#592) | **filed** (card badge) - [frontend-app-authoring#3308](https://github.com/openedx/frontend-app-authoring/issues/3308) (tracked here as [#130](https://github.com/openedx/end-to-end-tests/issues/130)); course-level field **by design**; no `fixme` — the drawer cases assert the API, never the badge
| `FILES-001` | `openedx/frontend-app-authoring` (TC-00137, frontend-app-authoring#3096) | **not reproduced** — case committed green on both targets
| `FILES-002` | browser policy, not a product defect                          | open, no `fixme` — clipboard unreadable on `http`; the copied text is read through a recording stand-in for `navigator.clipboard`
| `FILES-003` | `openedx/frontend-app-authoring` (Files table ARIA)           | open, no `fixme` — `aria-allowed-attr` baselined on the `studio-files` scan only |
| `FILES-004` | `openedx/frontend-app-authoring` (Files search, TC-00136)      | open, not filed — sheet wording: TC-00136's separate-words test asserts the substring search and is marked `disputed`; a term with a space that is one substring of the name is verified |
| `TAG-003`   | `openedx/frontend-app-authoring` (tag drawer a11y)           | open, no `fixme` — three rules baselined on the `studio-tag-drawer` scan only |
| `TAG-004`   | `openedx/frontend-app-authoring` (taxonomy pages' breadcrumb a11y) | open, no `fixme` — `list` baselined on the `studio-taxonomy-detail` and `studio-competency-management` scans only |
| `TAG-005`   | `openedx/frontend-app-authoring` (taxonomy import wizard, filed as openedx-core#827) | **filed** - [openedx-core#827](https://github.com/openedx/openedx-core/issues/827), no `fixme` — worked around in `taxonomy-type.spec.ts` and `import-competency-framework.spec.ts` (a page load before each wizard run, a different file on re-import or when the wizard is reopened without a reload) |
| `TAG-006`   | `openedx/frontend-app-authoring` (taxonomy card fixed width) | open, not filed, not asserted — `competency-entry-points.spec.ts` asserts the #663 AC (menu items inside the width, footer button visible and clickable) |
| `TAG-007`   | `openedx/openedx-core` (`tag_pre_delete` lineage filter not scoped to the taxonomy) | **filed** - [openedx-core#934](https://github.com/openedx/openedx-core/issues/934), not asserted — slows taxonomy deletes in fixture cleanup on a stack with leftover suite ObjectTags |
| `STUDIO-010` | `openedx/frontend-app-authoring` (Textbooks list markup, unnamed card actions on verawood) | open, no `fixme` — `list` and `button-name` baselined on the `studio-textbooks` scan only |
| `STUDIO-011` | `openedx/frontend-app-authoring` (`verawood`: an outline rename is saved twice) | open, no `fixme` — fixed on `master`; `rename()` in `course-outline.page.ts` retries opening the next field |
| `STUDIO-012` | `openedx/frontend-app-authoring` (TinyMCE 8 editor iframe has no title in Chromium) | open, no `fixme` — `frame-title` baselined on the `studio-schedule-details` scan only |
| `STUDIO-013` | `openedx/openedx-platform` (`cms` unit iframe: a component's three-dot menu is intermittently clipped, its items unclickable) | open, declarative `fixme` + `knownGap` on TC-00222's menu-copy test; the paste test stages the copy through the API |
| `STUDIO-014` | `openedx/frontend-app-authoring` (unit page: a component's access dialog, opened again after a save, does not show the saved restriction) | **filed** - [frontend-app-authoring#3407](https://github.com/openedx/frontend-app-authoring/issues/3407), a regression on `master`: the reopened-dialog case in `tests/studio/unit/access-and-links.spec.ts` is gated on `component-access-reopen` (undeclared on `main`); the save itself is asserted green beside it |
| `PLAT-010`  | `openedx/edx-platform` (`content_staging` clipboard save)     | **filed** - [#39118](https://github.com/openedx/openedx-platform/issues/39118), no `fixme` — worked around in `copyToClipboard` (a 500 is re-issued)
| `PLAT-011`  | `openedx/openedx-platform` (problem previews: MathJax renders an empty math element as an unlabelled `svg[role=img]`) | open, no `fixme` — the in-context Analytics scans cover only their panel; no other scan reaches a problem preview yet
| `INSTR-009` | `openedx/edx-platform` + `openedx/frontend-app-instructor-dashboard` (allowance Delete: numeric id ignored, failure shown as success) | **filed** - [openedx-platform#39228](https://github.com/openedx/openedx-platform/issues/39228) and [frontend-app-instructor-dashboard#258](https://github.com/openedx/frontend-app-instructor-dashboard/issues/258) (tracked here as [#135](https://github.com/openedx/end-to-end-tests/issues/135)), `test.fail` on TC-00541's delete test
| `COMMS-001` | `openedx/frontend-app-communications` (TinyMCE message editor ARIA) | open, no `fixme` — two rules baselined on the `communications-bulk-email` scan only (`COMMUNICATIONS_A11Y_BASELINE`)
| `XBLOCK-002` | `openedx/RecommenderXBlock` 5.0.0 (`verawood`): the Studio editor shows defaults, not the saved settings | **resolved on `main`** — duplicate of [RecommenderXBlock#135](https://github.com/openedx/RecommenderXBlock/issues/135), fixed in 5.1.0 (tracked here as [#125](https://github.com/openedx/end-to-end-tests/issues/125)); `verawood` still pins 5.0.0; TC-00132 gated on `recommender-studio-settings`, declared for `main` only
| `XBLOCK-001` | `openedx/RecommenderXBlock` (learner view loads its scripts from public CDNs) | **filed** - [RecommenderXBlock#153](https://github.com/openedx/RecommenderXBlock/issues/153) (tracked here as [#154](https://github.com/openedx/end-to-end-tests/issues/154)), no `fixme` — TC-00131 is judged in the Studio preview, where the block's markup is server-rendered
| `ASPECTS-SEC-001` | `openedx/platform-plugin-aspects` (any signed-in user could get a Superset guest token) | **fixed** — [GHSA-hm6j-7x8q-5hqw](https://github.com/openedx/platform-plugin-aspects/security/advisories/GHSA-hm6j-7x8q-5hqw); TC-00552 asserts a learner is refused
| `ASPECTS-001` | `openedx/frontend-app-aspects`, `openedx/frontend-plugin-aspects` (Reports tab and in-context controls distinguishable only by classes, labels or position) | open, shapes every anchor in `selectors/instructor-reports.ts` and `selectors/studio-analytics.ts`
| `ASPECTS-005` | `openedx/tutor-contrib-aspects` (Course Comparison assets: Run Metrics "More details" files the org under the Course Run filter's id) | open, no `fixme` — TC-00559 asserts the link names the course and run
| `ASPECTS-006` | `openedx/aspects-dbt` (video marts as insert-time materialized views) | **in progress** [177](https://github.com/openedx/aspects-dbt/pull/177), `fixme` on TC-00548 (the outcome is timing-dependent)
| `ASPECTS-010` | `openedx/aspects-dbt` (`dim_learner_last_response` joins block names at insert time) | open, no `fixme` — TC-00547 finds its row by the problem's usage key
| `ASPECTS-011` | `apache/superset` 6.0.0 (tutor-contrib-aspects 4.x): row-level security aliases a filtered table as `schema.table`, so Course Comparison's video counts fail for course staff | open, gated — TC-00554's video-count case needs `analytics-staff-video-counts` (CI declares it: both releases run Superset 6.1)
| `ASPECTS-012` | `openedx/aspects-dbt` (`dim_most_recent_enrollment`: a ReplacingMergeTree with no version, read without `FINAL`) | open, no `fixme` — TC-00553 and TC-00545 no longer give a learner two enrollment events
| `ASPECTS-A11Y-001` | `apache/superset` 6.1.0 (as Aspects 5.0.0 ships it): `html-has-lang`, `nested-interactive`, intermittently `aria-prohibited-attr`; 6.0.0 (Aspects 4.0.0) also `dlitem` | open, no `fixme` — baselined on Superset-page scans only (`SUPERSET_A11Y_BASELINE`)
| `ASPECTS-007` | `openedx/aspects-dbt` (`dim_course_names` picks among course dumps tied on `modified`) | open, `fixme` on TC-00556's no-republish case; its filter case republishes (a commented workaround)
| `LTI-001` | `openedx/xblock-lti-consumer` (LTI 1.3 launches send course staff the platform-administrator role set) | **filed** - [xblock-lti-consumer#618](https://github.com/openedx/xblock-lti-consumer/issues/618), fix in draft [#755](https://github.com/openedx/xblock-lti-consumer/pull/755); `test.fail` in `tests/lms/lti/launch.spec.ts` (TC-00653)
| `LTI-002` | `openedx/xblock-lti-consumer` (AGS refuses every line-item DELETE with 403) | **filed** - [xblock-lti-consumer#745](https://github.com/openedx/xblock-lti-consumer/issues/745) (also reported as [#766](https://github.com/openedx/xblock-lti-consumer/issues/766)); `test.fail` in `tests/lms/lti/ags.spec.ts` (TC-00656)
| `LTI-003` | `open-craft/openedx-ltistore` 1.1.4 + `openedx/xblock-lti-consumer` 11.5.1 (a stored LTI 1.3 configuration with the default Redirect URIs cannot launch) | **filed** - [openedx-ltistore#57](https://github.com/open-craft/openedx-ltistore/issues/57) (reported 2026-08-14; the maintainers suspect xblock-lti-consumer); `test.fail` in `tests/lms/lti/lti-store.spec.ts` (TC-00661), whose passing test lists the launch URL
| `ASPECTS-008` | `openedx/tutor-contrib-aspects` (dashboard assets: "Clear all" empties the preselected course filter) | open, no `fixme` — TC-00544 clears only the learner filter, as the sheet asks
| `ASPECTS-009` | `openedx/frontend-plugin-aspects` 3.0.1 on authoring `master`: the outline cards' Analytics buttons show the course | open, gated — TC-00314's card case needs `analytics-in-context-cards`, declared where it works
| `ORA-001` | `openedx/frontend-app-ora-grading` (the submissions list's icon link to the ORA is unnamed) | open, not filed, no `fixme` - `link-name` on the `ora-grading-list` scan, tolerated by the global baseline's `BASE-001` entry
| `PLAT-012`  | `openedx/edx-platform` + `openedx/xblock-lti-consumer` (course-level LTI configurations collide on an empty block location) | **filed** - [xblock-lti-consumer#765](https://github.com/openedx/xblock-lti-consumer/issues/765), `fixme` on the Live save case in `tests/studio/pages-resources/live-settings.spec.ts`; the discussions provider-change case stops at the confirmation
| `AUTH-008`  | `openedx/frontend-app-authoring` (Live dialog renders an empty form when its configuration read fails) | open, fixed by [frontend-app-authoring#3400](https://github.com/openedx/frontend-app-authoring/pull/3400); `test.fail` in `tests/studio/pages-resources/live-settings.spec.ts`
| `FILES-005` | `openedx/frontend-app-authoring` (Files page with 50 files answers a click about 14 s late on CI) | open, not filed, no `fixme` - `FilesPage.setView` waits for the click under the navigation timeout

---

## Content findings (demo course)

Not product bugs: these live in the demo course's authored content, so they are
fixed in the course package rather than in a platform repo. Tests that fail only
because of authored content are marked `test.fixme()` referencing the ID.

### `DEMO-001` — About-page overview links are distinguished by colour alone

**Where:** the course `overview` field (served by
`GET /api/courses/v1/courses/{course_key}`, rendered on the About page inside
`div.xblock-student_view-about` → `div.course-about-overview`). Measured on
`course-v1:OpenedX+DemoX+DemoCourse`, a default Tutor install with the "My Open
edX" theme.

**Finding:** axe `link-in-text-block` (**serious**, WCAG 2.1 A, SC 1.4.1 Use of
Color) fails on one node:

```html
<a href="https://openedx.org/faq/" target="_blank">Open edX® FAQ page</a>
```

inside `section.faq > section.responses`. Both of the rule's conditions fail:

- contrast against surrounding text is **1.72:1** (minimum 3:1) — link `#006daa`
  on body text `#454545`;
- `text-decoration-line: none`, so nothing but colour distinguishes it.

**Suggested fix:** in the demo course's overview HTML, style in-text links so they
are distinguishable without colour (an underline is the conventional fix).
Every other `<a>` added to authored content will trip the same rule, so a
course-wide pass is worth doing rather than a one-line fix.

**Wider contributor (not a demo-course problem):** the default theme's link colour
has no 3:1 contrast against body text and does not underline in-text links, so
_any_ authored content with a plain `<a>` fails this rule on any Open edX screen.
That is the same class of theming debt the global a11y baseline already tolerates
`color-contrast` for. Worth raising separately if a theme fix is on the table;
fixing the course content does not fix it for other courses.

**Repro:**

```bash
npx playwright test tests/lms/catalog/discovery.spec.ts \
  --grep "course content distinguishes links"   # drop the fixme to see it fail
```

**Coverage impact:** the TC-00018 About-page test tolerates the rule for that one
screen via `additionalBaseline` so it can still gate the rest of the page, and a
dedicated `fixme` test asserts the untolerated behaviour. Drop that `fixme` and
the `additionalBaseline` entry together once the content is fixed.

### `DEMO-002` — answers are discoverable for only one graded subsection, so a passing grade is out of reach

**Where:** `course-v1:OpenedX+DemoX+DemoCourse`, problem `showanswer` settings.

**Corrected from an earlier reading.** An initial probe looked for
`button.show-answer` and found none, and concluded no problem offered Show Answer.
That selector is wrong — the control is `button.show` (label in `.show-label`) —
and the setting is genuinely present on some problems. The modulestore is the
authority; read from the published branch:

| `showanswer` | Problems | Effect                                                                                                         |
| ------------ | -------- | -------------------------------------------------------------------------------------------------------------- |
| `always`     | 3        | Show Answer renders immediately                                                                                |
| `never`      | 4        | never renders                                                                                                  |
| unset        | 22       | inherits the course default (`finished`), and with `max_attempts` unset (unlimited) it never becomes reachable |

So **3 of 29 problems** will reveal a correct answer. Verified in the browser on
`3b8100660f...` ("Simple Numerical Input Problem"): `button.show` is present, and
the revealed answer is written into `p.answer`.

**The passing-grade conclusion still holds, for a different reason.** All three
`always` problems sit in the **same** graded subsection:

| Subsection                    | Assignment type | Weight | Points | Answers discoverable?             |
| ----------------------------- | --------------- | ------ | ------ | --------------------------------- |
| Basic Assessment Tools        | Basic           | 0.30   | 20     | **yes** — all 3 `always` problems |
| Intermediate Assessment Tools | Intermediate    | 0.35   | 15     | no (unset → `finished`)           |
| Advanced Assessment Tools     | Advanced        | 0.35   | 14     | no (ORA / LTI / custom-JS)        |

The pass mark is 0.5. Scoring **100% of Basic still yields only 0.30 weighted**, so
no honest strategy reaches a pass; the two subsections that would close the gap
have no discoverable answers at all.

**Suggested fix:** set `showanswer` to a learner-visible value (`always`, or
`attempted` if the answer should follow an attempt) on the Intermediate problems as
well — enough to make a pass reachable. That is also better demo-course behaviour
in its own right: the course exists to demonstrate the platform's problem types,
and a learner exploring it cannot currently see a worked answer for most of them.

**Coverage impact:** TC-00031's passing-grade half is a `test.fixme` in
`progress.spec.ts`, and the epic's "`is_passing == true`" criterion cannot be met
on this course. The `revealAnswer()` path now exists on `ProblemBlock` and works,
so the fixme lifts as soon as the content allows a pass.

**Resolution (2026-10-13): not a content defect.** A learner who answers the
problems passes: Basic (0.30) and Intermediate (0.35) alone clear the 0.5 mark,
and `showanswer: finished` revealing an answer only after a correct one (with
unlimited attempts and no due dates) is ordinary platform behaviour and a course
author's choice. What is missing is an answer key in the suite, which only scores
answers Show Answer reveals. One exists:
[`bmtcril/demo_course_playwright`](https://github.com/bmtcril/demo_course_playwright)
(Apache-2.0) solves every graded problem and reaches a passing grade
(`UNIT_ANSWERS` in `tests/demo-course.spec.ts`, keyed by unit position; import it
keyed by block usage key instead). Nothing is filed upstream; the `fixme` lifts
when the suite carries that key.

**Also recorded:** 2 of the 29 problems offer demand hints (`button.hint-button`,
panel `.problem-hint .notification-hint`, `.is-hidden` toggled). Those anchors are
confirmed and live in `src/config/selectors/capa.ts`.

---

## Product findings

### `PLAT-001` — a content block taller than the viewport can never be completed

**Where:** completion-on-view for HTML blocks
(`data-mark-completed-on-view-after-delay`, 5000ms on a default install), as
rendered in the learning MFE's unit iframe.

**Finding:** the platform marks a block viewed only while it is **entirely**
within the viewport, so a block taller than the window never completes — no
amount of scrolling or waiting helps. Because a unit completes only when all of
its children do, and a course completes only when all units do, a single
over-tall block makes 100% completion unreachable for that learner.

**Measured**, same block (933px tall) and same course, varying only the window:

| Viewport height | Block completes                        |
| --------------- | -------------------------------------- |
| 720px           | **no** (never, at any scroll position) |
| 1400px          | yes, after the 5s dwell                |

Every other block in the unit (254–707px) completed at 720px, so height is the
only variable. In the demo course this is not an edge case: of 10 problem-bearing
units checked, **7 contain a block too tall for a 720px viewport** (problem
blocks of 832px, 957px, 975px, 2169px, …).

**Learner impact:** a learner on a laptop or phone cannot complete a long
question or a long text page by reading it. On a 2169px block, no consumer
display can.

**Suggested fix:** count a block as viewed when it is sufficiently intersecting
the viewport (a partial-visibility threshold), or when the viewport has been
scrolled past its end — not only on full containment.

**Coverage impact:** `UnitPage.showBlock()` grows the browser viewport to fit a
tall block (up to 6000px) so completion coverage can run at all, and reports
`too-tall` for anything beyond that instead of waiting out a completion that
cannot arrive. Remove that workaround once the visibility rule is fixed.

### `LEARN-001` — course-home section headers nest focusable content in a `role="button"`

**Where:** course home outline (`${APPS}/learning/course/{course_key}/home`), the
six collapsible section headers.

**Finding:** axe `nested-interactive` (**serious**, WCAG 2.2 AA) fails on all six:

```
target: li:nth-child(1) > .pgn_collapsible > .collapsible-trigger[role="button"]
html:   <div class="collapsible-trigger" role="button" tabindex="0" aria-expanded="false">
why:    Element has focusable descendants
```

A `role="button"` element is announced as a single control, so a screen-reader or
keyboard user is told "button" and then meets focusable content inside it that the
role does not account for — the inner controls are not reliably reachable, and the
outer control's purpose is ambiguous.

**Suggested fix:** make the header's clickable area a real `<button>` containing
only its label, with the section's links and controls as siblings rather than
descendants — the pattern Paragon's own disclosure components use.

**Coverage impact:** TC-00025 tolerates the rule for this screen via
`additionalBaseline` so the rest of the page still gates, and a dedicated
`test.fixme` asserts the untolerated state. Drop both together when it is fixed.

### `PLAT-002` — two video handlers return 500 on a default install

Observed on every video unit of the demo course, on a stock Tutor install:

```
500 GET /courses/yt_video_metadata?id=lVPPPpyUOR4
500 GET /courses/{course_key}/xblock/{video_block}/handler/transcript/translation/en?videoId=...
```

The first is the YouTube metadata proxy, which has no API key configured — a
missing key is an expected state and should not be a server error. The second
asks for an English transcript the demo course does not ship. Both surface in the
browser console as "Unable to get youtube video metadata" and "ERROR while
fetching captions"; playback still works, so this is error-handling, not a
regression. A 4xx or an empty payload would be the right answer to both.

**Root cause (2026-10-09):** the demo course does ship an English transcript, but
Tutor's `cms-job` has no media mount, so `importdemocourse` keeps the edx-val row
and loses the `.srt` file ([tutor#1506](https://github.com/overhangio/tutor/issues/1506)).
The platform then lets edx-val's `TranscriptNotFoundError` escape as a 500, and
`yt_video_metadata` defaults to 500 when no API key is set
([#39211](https://github.com/openedx/openedx-platform/issues/39211)).

### `PLAT-003` — video completion cannot be driven by a test

**Note:** This finding is not quite correct, updated context is at:
https://github.com/openedx/end-to-end-tests/issues/41

**Resolution (2026-09-14):** the demo course's Jellyfish video is an HTML5 source
(S3-hosted mp4), and the platform's player is plain JS around a `<video>` element,
so a test can seek past `completionPercentage` and play; the block's own
`publish_completion` follows. `VideoBlock.watchToEnd` does this, `completeUnit`
drives HTML5 videos, and `unit-completion.spec.ts` asserts the block's completion
through the Blocks API. The source bytes are served from a bundled WebM via
`page.route`, so the S3 dependency is gone. The other ten demo videos are
YouTube-only and remain not drivable; the 100%-completion `fixme` stays for ORA,
LTI and custom-JS problems.

**Finding:** there is no way for a test to complete a video block without
watching it in real time.

- The demo course's videos are **YouTube-hosted**, so the player lives in a
  cross-origin iframe that a test cannot script — and any coverage built on it
  depends on youtube.com, which an air-gapped installation will not have.
- The page exposes no handle to the player: `window.VideoState[blockId]` exists
  but is an empty object on this version, and the jQuery data on `.video` carries
  metadata only, so there is nothing to call `seekTo` on.

**Suggested fixes**, either of which unblocks it:

1. ship a short **self-hosted HTML5 video** in the demo course, so a test can
   drive a real `<video>` element and no third party is involved;
2. expose the player state (or a completion-relevant hook) on the block element,
   the way other blocks expose `data-` attributes.

**Coverage impact:** TC-00022's third mechanism ("a unit with a video completes on
watching") is a `test.fixme` in `unit-completion.spec.ts`.

### `CAT-160` — clear-search button needs two clicks (filed as catalog#160)

Search field wrapper paints above the reset button; `elementFromPoint` at the
button's centre returns `div.pgn__searchfield`, so a pointer click moves focus
first and only a second click activates. `CatalogPage.clearSearch()` uses keyboard
activation and passes; `clearSearchByClick()` exists for the `fixme` test that
covers the pointer path.

### `CAT-161` — empty search dead-ends with the wrong error (filed as catalog#161)

Two observable halves, both `fixme` tests in `discovery.spec.ts`:

1. an in-page search matching nothing leaves the previous result cards rendered,
   so the page shows courses and "no results" at once;
2. the empty state drops the search and filter UI entirely and renders "There are
   currently no courses available in the catalog", which is both wrong (the
   catalog is not empty) and a dead end.

### `BASE-001` — the shell's header and footer brand links have no accessible name

**Where:** the page chrome every `frontend-base`-shelled MFE is served in,
observed on the catalog MFE's screens (`/catalog/courses` and
`/catalog/courses/{course_key}/about`) on a default Tutor `main` install with the
"My Open edX" theme.

**Finding:** the brand link — rendered once in the header and once in the footer —
wraps a logo image with no `alt` attribute and no other content:

```html
<a class="pgn__hyperlink default-link standalone-link p-0" href="/learner-dashboard">
  <img src="http://local.openedx.io/theming/asset/images/logo.png" style="max-height: 2rem;" />
</a>
```

so each of the two links fails two axe rules:

- `image-alt` (**critical**, WCAG 1.1.1) — 2 nodes, the header and footer logos;
- `link-name` (**serious**, WCAG 2.4.4/4.1.2) — 2 nodes, the links wrapping them.

A screen reader announces the link as its URL, and it is the first interactive
element on every page of the MFE.

**Suggested fix:** give the logo an `alt` in the shell's header and footer brand
components (the site name is already available to them), or label the link
itself. `alt=""` alone is not enough — the link would still have no name.

**Not caught until now** because the catalog specs failed earlier, on the missing
search field (`TUTOR-001`), before reaching their accessibility gate.

### `TUTOR-001` — every `FEATURES[...]` toggle Tutor sets is silently ignored

**Status:** fix open upstream as
[tutor#1477](https://github.com/overhangio/tutor/pull/1477), *"fix: set Open edX
feature toggles as flat Django settings"*. Nothing to file; kept here because it
explains two separate symptoms this suite hit.

**Where:** `overhangio/tutor` on `main` (observed with
`overhangio/openedx:22.0.2-main`), and any plugin patching the `FEATURES:` block
of `lms.env.yml` (Tutor's `common-env-features` patch point).

**Root cause:** edx-platform flattened the `FEATURES` dict into the Django
settings namespace
([openedx/edx-platform#37067](https://github.com/openedx/edx-platform/pull/37067)),
so entries like `ENABLE_COURSE_DISCOVERY` are now plain settings. As tutor#1477
puts it, assigning to `FEATURES[...]` from a downstream settings module "no longer
has any effect, and the value silently stays at its default." Tutor still writes
the old location, so its toggles — and any plugin's — are dropped without a
warning.

Measured in the running LMS:

```
FEATURES['ENABLE_COURSE_DISCOVERY'] = True     # Tutor/plugin sets this; nothing reads it
settings.ENABLE_COURSE_DISCOVERY    = False    # authoritative; served to the MFEs
FEATURES['SKIP_EMAIL_VALIDATION']   = True     # same story
```

**The two symptoms it produced here:**

1. **No catalog search.** `GET /api/mfe_config/v1` reports
   `ENABLE_COURSE_DISCOVERY: false` (the API reads the flat setting), and
   `frontend-app-catalog` renders its search field and filters only when that is
   `true`. So the catalog silently degrades to a plain paginated course list on an
   install that believes course discovery is enabled.
2. **`SKIP_EMAIL_VALIDATION` not applied**, so registered accounts stayed
   inactive — which sent us looking for an account-provisioning bug that was not
   there.

A third symptom, found in Epic 14: `tutor-notes` sets `ENABLE_EDXNOTES` only
in `FEATURES`, so on `main` the Notes tool stays off with the plugin enabled
and its service running (`settings.ENABLE_EDXNOTES` is `False`, and the
platform's notes checks read that). CI now sets it flat in the workflow's
settings patch, as it does for course discovery.

The pattern to watch for: a toggle that reads as enabled in
`env/apps/openedx/config/lms.env.yml` but `False` in the running settings. Check
the flat setting, not the `FEATURES` entry.

**Status in this suite:** not a `fixme`, and no workaround in code. `catalog-search`
is a declared capability, declared for **every** release in
`.ci/openedx-releases.json` — search is meant to be on, so an install missing it
should fail that coverage loudly rather than skip it. The specs that put search
under test are tagged `@catalog-search` and assert the field is really present;
every other catalog spec reaches its course through `locateCourseInCatalog`, which
pages the list where there is no search field. Until tutor#1477 lands, a run
against a stock install will fail the search-field test — which is the intended
signal, not a suite bug.



**Second instance (2026-09-10, Epic 8 probe):** `ENABLE_COURSEWARE_INDEX`. The
CMS reads the top-level `settings.ENABLE_COURSEWARE_INDEX` (False on Tutor
`main`) while Tutor sets only `FEATURES["ENABLE_COURSEWARE_INDEX"]` (True), so
the outline's Reindex button and `course_index.reindex_link` disappear even for
global staff and the catalog search index never sees new courses. Indexing is
meant to be on by default; the suite's CI Tutor patch forces the top-level
setting (and the guarded `FEATURES` key) alongside `ENABLE_COURSE_DISCOVERY`
and `SKIP_EMAIL_VALIDATION`.
---

# Epic 7 — findings log

## Product findings (Studio)

### `STUDIO-001` — concurrent course creation under a new organization returns 500

**Where:** `POST /course/` (`cms/djangoapps/contentstore/views/course.py`,
`create_new_course` → `organizations.data.create_organization`). Measured on
Tutor `main` (`overhangio/openedx:22.0.2-main`), 2026-09-04.

**Finding:** two requests creating courses under an organization short name that
does not exist yet, sent at the same moment (two Playwright workers), race the
org's get-or-create: one wins, the other gets

```
MySQLdb.IntegrityError: (1062, "Duplicate entry 'E2E' for key
'organizations_organization.organizations_organization_short_name_ef338963_uniq'")
```

and the client receives an HTTP 500 with no body. No course is written for the
failed request (the modulestore is untouched), so a retry succeeds once the org
exists.

**Suggested fix:** `create_organization` should use `get_or_create` inside a
transaction with `IntegrityError` handling (re-`get` on conflict), or
`create_new_course` should ensure the organization before entering the
course-creation path.

**Coverage impact:** `ensureCourse` (`src/api/course-factory.ts`) re-checks and
retries on a 5xx from creation, bounded. A `test.fixme` in
`tests/studio/bootstrap.spec.ts` names the intended behaviour. CI is unaffected
in practice because the Tutor job passes an existing `ORG`; the race bites only
when the first two courses of a brand-new org are created in parallel.

**Repro:** with a fresh org short name, fire two `POST /course/` bodies
`{org, number: <distinct>, run, display_name}` concurrently as a course creator.

### `STUDIO-002` — new-organization enforcement is UI-only in course creation

**Where:** `POST /course/` (`cms/djangoapps/contentstore/views/course.py`,
`create_new_course`). Measured on Tutor `main` and `redwood`, 2026-09-08.

**Finding:** a course creator whose Studio Home reports
`allow_to_create_new_org: false` is shown, in the authoring MFE, an organization
**dropdown** restricted to their allowed orgs — no free-text field — so the UI
prevents creating a course under a brand-new organization. The server does not
enforce the same rule: a direct `POST /course/` from that session with an
organization short name that does not exist yet is accepted (HTTP 200) and both
the organization and the course are created. The flag gates the UI only.

**Suggested fix:** enforce `allow_to_create_new_org` server-side in
`create_new_course` (reject an unknown organization with 403 when the creator may
not create organizations), matching what the MFE already does.

**Coverage impact:** TC-00248 (create under a new organization) is driven through
the UI, which only offers the free-text organization field to a session with
`allow_to_create_new_org: true` (a superuser) — so the suite runs that case as the
admin, via the `newOrgCreator` fixture. A `test.fixme` in
`tests/studio/home/create-course.spec.ts` names the intended server-side refusal.

**Repro:** as a course creator with `allow_to_create_new_org: false`, `POST
/course/` `{org: <new short name>, number, run, display_name}`; the course is
created despite the flag.

### `STUDIO-003` — authoring MFE course outline ships critical a11y violations

**Where:** `frontend-app-course-authoring`, the course outline
(`${APPS}/course-authoring/course/<key>`). Measured on Tutor `main`, 2026-09-08,
on a freshly created (empty) course.

**Finding:** axe reports two critical WCAG 2.2 AA violations in the page's own
chrome, independent of authored content:

- `aria-allowed-attr` (4 nodes): the right-hand sidebar's icon buttons ("Info",
  "Add", "Align", "Help") carry `aria-selected`, which is not a supported ARIA
  attribute on a `button`.
- `button-name` (1 node): the card action toggle
  (`.pgn__dropdown-toggle-iconbutton`) has no accessible name (no text,
  `aria-label`, or `aria-labelledby`).

A `color-contrast` (serious) violation on the empty-outline placeholder text is
the same theming debt already baselined suite-wide.

**Suggested fix:** drop `aria-selected` from the sidebar icon buttons (or make
them real tabs/toggles with the right role), and give the card action toggle an
`aria-label`.

**Coverage impact:** tolerated on this screen only via `additionalBaseline` in the
`checkA11y` call in `tests/studio/home/create-course.spec.ts`, so the same rules
still fail on any other screen. Attached to the report for triage. Remove the
tolerance when this lands.

### `STUDIO-004` — the Grading page's grade-range editor is unlabelled

**Where:** `frontend-app-course-authoring`, Settings → Grading
(`${APPS}/<mount>/course/<key>/settings/grading`). Measured on Tutor `main`,
2026-09-08, on a fresh course (default Pass/Fail range).

**Finding:** axe reports two critical WCAG 2.2 AA violations in the editor's own
controls, independent of authored content:

- `button-name` (1 node per draggable boundary): the range handles
  (`button.grading-scale-segment-btn-resize[role="slider"]`) carry
  `aria-valuemin/max/now` but no accessible name, so a screen reader announces
  "slider, 50" with no indication of which grade boundary it moves.
- `label` (3 nodes on the default range, one per segment): the segment name
  fields (`input[data-testid="grading-scale-segment-input"]`) have no label,
  placeholder, or `aria-label`; the failing bucket's disabled field included.

**Suggested fix:** give each handle an `aria-label` naming the boundary it moves
(e.g. "Boundary between A and B"), and each segment field an `aria-label`
("Grade name") — the range text beside it is not associated with the input.

**Coverage impact:** tolerated on this screen only via `additionalBaseline` in
the `checkA11y` call in `tests/studio/settings/grading.spec.ts`, so the same
rules still fail on any other screen. Remove the tolerance when this lands.

### `STUDIO-005` — the LMS enrollment-details read endpoint is stale after a window change

**Resolution (2026-10-09):** by design, not filed. `get_course_enrollment_details`
(`openedx/core/djangoapps/enrollments/api.py`) caches its result for
`ENROLLMENT_COURSE_DETAILS_CACHE_TIMEOUT` (60 s) and nothing invalidates it, so a
read in the minute before a change keeps the old window until the TTL expires. That
explains the intermittency. No MFE in the `openedx` org reads this endpoint.

**Corrected from an earlier reading.** This finding first claimed the authoring
MFE's enrollment date field would not persist a *changed* value and that its time
field ignored UTC, and both TC-00298 and TC-00299 were `test.fixme`. Both of those
were **test-side**, not platform bugs, and are fixed:

- The "changed value does not persist" symptom was a race in the page object: the
  save was clicked before `react-datepicker` committed the just-typed date, so the
  form serialized the previous value. It reproduced only under load. `commitDate`
  now waits for the calendar to close (the commit's own DOM signal) before
  returning, so a following save reads the settled value. Verified stable across
  parallel runs.
- The "time field is not UTC" symptom was the runner's local zone leaking in;
  pinning the browser to UTC (`timezoneId: 'UTC'` in `playwright.config.ts`) makes
  a time entered to the minute round-trip exactly.

Both TC-00298 and TC-00299 now drive the enrollment window entirely through the
MFE and pass.

**What is real, and stays here:** the LMS enrollment-details read endpoint
`GET /api/enrollment/v1/course/<key>` is **intermittently stale** for several
seconds after an enrollment-window change. Measured on Tutor `main`, 2026-09-08:
after a `PUT course_details` moved the window from a future to a past window,
Studio's own `course_details` and the actual enrollment enforcement (a learner's
`POST /api/enrollment/v1/enrollment`) both reflected the new window at once, but
this read endpoint kept returning the previous window past a 5-second wait on some
runs (and was fresh on others). It appears to be a cached/eventually-consistent
read, not the authoritative source.

**Suggested fix:** invalidate or shorten the cache on this endpoint when a course's
enrollment dates change, so a read reflects a write promptly.

**Coverage impact:** none, and no `fixme`. The Schedule & Details specs confirm a
saved window on Studio's `course_details` (its prompt source of truth) and assert
enforcement through a real enroll attempt, rather than polling this endpoint. The
platform's refusal to move the enrollment start **forward** once a learner is
enrolled is correct behavior (an enrolled learner cannot be stranded outside the
window); TC-00298/TC-00299 order their one enrollment last so no window change
follows it.

### `PLAT-006` — `PUT course_details` ignores `self_paced` unless `start_date` is in the body

**Where:** `PUT /api/contentstore/v1/course_details/<key>`
(`cms/djangoapps/contentstore/rest_api/v1/views/course_details.py` →
`openedx.core.djangoapps.models.course_details.CourseDetails.update_from_json`).
Measured on Tutor `main` (`overhangio/openedx:22.0.2-main`), 2026-09-08.

**Finding:** the view documents partial bodies ("multiple details can be updated
in a single request"), and every other field measured honours one. `self_paced`
does not: `{"self_paced": true}` (or `"true"`, the string the MFE sends) answers
HTTP 200 with the *unchanged* pacing echoed back, and a subsequent GET agrees.
Adding the course's own current `start_date` to the same body —
`{"self_paced": true, "start_date": "2040-01-01T00:00:00Z"}` — makes the same
request take effect. The course start was far in the future throughout, so
`can_toggle_course_pacing` held; the pacing branch evidently sees a course
start only when the request carries one. Side effect: with the pacing change
dropped, the accompanying `certificates_display_behavior` reset to
`EARLY_NO_INFO` still happens, leaving an instructor-paced course with the
self-paced display behaviour.

**Suggested fix:** toggle pacing from the stored start when the body has none, or
reject the partial body with 400 rather than answering 200 without applying it.

**Coverage impact:** none in the specs (the MFE sends the full object).
`updateCourseDetails` in `src/api/course-settings.ts` adds the current
`start_date` when a caller changes `self_paced` alone, so the suite's own
preconditions behave. Remove that once fixed.

**Note (2026-09-15, Epic 9):** a body that carries `self_paced: true` *together
with* a `start_date` in the **past** (the certificate course seed's
`2000-01-01`) also leaves pacing unchanged, with HTTP 200. That is the
platform's `can_toggle_course_pacing` rule — pacing may only change before the
course starts — not this defect; the seed therefore leaves pacing alone and
relies on `certificates_display_behavior: early_no_info` for certificate
visibility. Set pacing *before* moving a course's start into the past.

### `STUDIO-006` — the certificates page is empty until the course has a certificate-bearing mode

**Where:** `frontend-app-course-authoring`, Settings → Certificates
(`${APPS}/<mount>/course/<key>/certificates`). Measured on Tutor `main`,
2026-09-09, on a freshly created course.

**Finding:** a fresh course has only the `audit` mode, which bears no certificate,
so the certificate API reports `course_modes: []` / `has_certificate_modes: false`
and the authoring MFE renders the certificates page **with no create control at
all** — no "Add certificate", no form, no message. The certificate REST API still
accepts writes; only the MFE is blank.

**Worked around in the suite (resolved for coverage).** The `certificateCourseMode`
fixture gives the worker course an `honor` mode before the certificate specs run,
using the `staff` (superuser) session: `POST /api/course_modes/v1/courses/<key>/`
`{course_id, mode_slug: "honor", mode_display_name, currency, min_price}` → `201`.
That is a staff-only endpoint (`JWT_RESTRICTED_APPLICATION_OR_USER_ACCESS`); the
`author` role is refused with `403`, which is why the fixture uses the captured
`staff` state (`src/api/course-modes.ts`, `ensureCertificateBearingMode`). With a
mode present the MFE shows the authoring form, and TC-00275 (three signatories),
TC-00276 (preview) and TC-00279 (activate) drive it and pass. Where no admin
account is configured the fixture skips those cases.

**Still worth filing (product side):** on a course with no certificate-bearing
mode the MFE should not render a blank page — a disabled preview, or a clear
"add a certificate-bearing mode first" call to action, would tell an author what
to do. Nothing here is a suite `fixme` any more; this is the upstream UX gap.

**Resolution (2026-10-13): does not reproduce — nothing to file.** Re-measured
on the local `main` sandbox with an audit-only course: the page renders the
"without modes" state, *"This course does not use a mode that offers
certificates."*, plus the help sidebar. The authoring MFE has a component for
exactly this (`certificate-without-modes/CertificateWithoutModes.tsx`, kept
through the React Query migration in #3117). The 2026-09-09 reading of a blank
page was wrong. The suite's `honor`-mode workaround stays: without a
certificate-bearing mode there is, by design, no form to drive.

**Remaining `fixme`s (unrelated to the mode):** TC-00277 (enable automatic
certificate generation) toggles the `certificates.auto_certificate_generation`
waffle switch in Django admin, which the MFE does not expose; TC-00278 (complete
the course and receive the certificate) needs gradable content — Epic 8.

### `STUDIO-007` — the Import page's file input has no accessible label

**Where:** `frontend-app-course-authoring`, Tools → Import
(`${APPS}/<mount>/course/<key>/import`). Measured on Tutor `main`, 2026-09-09.

**Finding:** the Import dropzone (`[data-testid="dropzone"]`) renders a hidden
`<input type="file">` with no associated label, a **critical** axe `label`
violation ("Form elements must have labels") in the MFE's own chrome. The
dropzone works; only the accessibility annotation is missing.

**Tolerated in the suite (not softened elsewhere):** TC-00309 drives the real
upload and asserts success against the import-status API; the a11y scan on that
screen baselines `label` for that scan only (`additionalBaseline: ['label']` in
`tests/studio/tools/import.spec.ts`), the same pattern as `STUDIO-004`. Remove the
tolerance when the label lands upstream.

**Also in the taxonomy import wizard:** the same Paragon `Dropzone` defect shows in the
taxonomy import wizard's Upload step in `frontend-app-authoring`, opened from the
Competency Management page header and from the taxonomy list. Measured on Tutor `main`,
2026-11-24. `label` is baselined for the `studio-competency-import-upload` scan only, in
`tests/studio/tagging/import-competency-framework.spec.ts`.

### `STUDIO-008` — the Custom Pages draggable list nests `<div>`s directly in a `<ul>`

**Where:** `frontend-app-course-authoring`, Content → Pages → Custom Pages
(`${APPS}/<mount>/course/<key>/custom-pages`). Measured on Tutor `main`, 2026-09-09.

**Finding:** the dnd-kit sortable list renders each page as a `<div>` (the sortable
wrapper) directly inside the list's `<ul>`, so the list's direct children are not
`<li>`/`<script>`/`<template>` — a **serious** axe `list` violation ("`<ul>` and
`<ol>` must only directly contain …") in the MFE's own chrome. Reordering works;
only the list markup is wrong.

**Tolerated in the suite (not softened elsewhere):** TC-00237 drives the real
keyboard drag-reorder and asserts the new order against both Studio's tabs API and
the LMS course-home tabs; the a11y scan on that screen baselines `list` for that
scan only (`additionalBaseline: ['list']` in
`tests/studio/custom-pages/custom-pages.spec.ts`). Remove the tolerance when the
list markup is fixed upstream.

### `STUDIO-009` — the Settings save endpoints were renamed and re-versioned on `main`

**Where:** `frontend-app-course-authoring`, the Schedule & Details and Grading
settings pages. Measured from CI artifacts against `overhangio/openedx:*-main`,
2026-09-13 (the newest `main` image; a slightly older local Tutor `main` still
used the old endpoints).

**Finding:** the "Save changes" bar's write moved to new Contentstore endpoints:

| Save | Newest `main` | Older releases (incl. verawood) |
| --- | --- | --- |
| Grading | `PATCH /api/contentstore/v3/authoring_grading/<key>/` | `POST /api/contentstore/v1/course_grading/<key>` |
| Schedule & Details | `PUT /api/contentstore/v3/course_details/<key>/` | `PUT /api/contentstore/v1/course_details/<key>` |

The save itself works on `main` (the new endpoint returns 200 and persists). This
is a suite-compatibility issue, not a platform defect: nothing to file. The tell
in CI was every `grading.spec.ts` and `schedule-details.spec.ts` test timing out
on `page.waitForResponse` while the CMS log showed the save succeeding — the old
`method`+`urlIncludes` match never fired.

**Handled in the suite:** the two page objects match the save by its resource
family with any write method (`isSettingsWrite` in
`src/pages/studio/wait-for-write.ts`), so the same spec passes on both the old and
new endpoints. If `main`'s endpoints settle differently again, widen those two
predicates rather than pinning a single version.

### `STUDIO-011` — `verawood`'s course outline saves a rename twice

**Where:** the course outline's inline rename field
(`src/course-outline/card-header/CardHeader.tsx` on `release/verawood`).

**What happens:** the field saves the new name from both its Enter handler and
its `onBlur`, through the same `handleEditSubmit`, and stays open until the save
settles. When the field loses focus while the first save is in flight, the
title the handler compares against has not updated yet, so it saves again. In
CI run [41491636742](https://github.com/openedx/end-to-end-tests/actions/runs/41491636742)
the TC-00143 course on `verawood` received the unit and subsection renames as
pairs of `POST /xblock/<usage key>` 33 ms and 67 ms apart (the section rename was
single); on `main` each rename was one POST. Each save refetches the section,
so the second refetch re-renders the outline after the caller has moved on —
closing an edit field the next rename has just opened (TC-00143 failed all
three attempts this way in [41080370536](https://github.com/openedx/end-to-end-tests/actions/runs/41080370536)).

`master`'s `handleEditSubmit` adds a guard that closes the field without saving
on a blur with no preceding pointer interaction and no `relatedTarget`, which
removes the second save; `release/verawood` does not have it.

**Coverage impact:** open, no `fixme`. `rename()` in
`src/pages/studio/course-outline.page.ts` retries opening and typing into the
field until it holds the name, so the outline specs pass on both releases. Upstream
ask: backport the blur guard to `release/verawood`.

### `STUDIO-012` — from TinyMCE 8, the editor's iframe has no title in Chromium

**Where:** the authoring MFE on `master` since
[frontend-app-authoring#3340](https://github.com/openedx/frontend-app-authoring/pull/3340)
(merged 2026-11-04) moved `tinymce` from 7.9.3 to 8.9.3; seen on Schedule &
Details, whose course overview is a TinyMCE editor.

**What happens:** TinyMCE 8's `createIframeElement` sets the editor iframe's
`title` only in Firefox; elsewhere it puts the `iframe_aria_text` on the iframe's
`body` as an `aria-label` instead. 7.9.3 set the `title` in every browser. axe
reports the untitled iframe in Chromium as a serious `frame-title`, so the
TC-00293 scan failed all three attempts on the first `main` images built with
8.9.3 (CI run [41988414989](https://github.com/openedx/end-to-end-tests/actions/runs/41988414989)).
A bare TinyMCE editor under the suite's WCAG 2.2 AA tags reproduces it in
Chromium: 7.9.3 gives the iframe `title="Rich Text Area"` and no `frame-title`,
8.9.3 no title and one `frame-title` node. `verawood` still ships TinyMCE 7.

**Coverage impact:** open, no `fixme`. `frame-title` is baselined on the
`studio-schedule-details` scan only. Upstream ask: give the iframe a title in
every browser, e.g. through TinyMCE's `iframe_attrs` option in the MFE's
`editorConfig`.

### `STUDIO-013` — a component's three-dot menu in the unit iframe is intermittently cut off

**Where:** the authoring MFE's unit page, whose components render in the legacy
container view (`/container_embed/<unit>`) inside an iframe; the component
header's "Actions" menu (`studio_xblock_wrapper.html`). Measured on the Tutor
`main` local sandbox, 2026-11-08.

**What happens:** about half the time, opening a component's three-dot menu
leaves its items under the iframe's lower edge: Playwright reports the "Copy to
Clipboard" item visible but its click intercepted by the header's own
`ul.actions-list` / `div.header-actions`, and no clipboard write follows (3 of 6
runs of TC-00222's menu-copy test; the other 3 copied normally). The probable
mechanism, from the platform source: `container.js`'s `showXBlockActionsMenu`
both toggles the menu and posts `toggleCourseXBlockDropdown` so the MFE grows the
iframe to fit it. `base.js` binds its own generic `.nav-dd .nav-item` toggle at
`domReady`, which `stopPropagation`s on open; its comment in `container.js` notes
that the xblock menus are "not present yet during the domReady event". When the
container has already rendered them by then, the menu `li` carries `base.js`'s
direct handler (observed in the failing state), the click never reaches
`showXBlockActionsMenu`, no resize message is posted, and the menu stays clipped
inside the iframe. The Edit button, outside the menu, always works.

**Coverage impact:** open. TC-00222's menu-copy test is a declarative `fixme` +
`knownGap` (an intermittent defect can neither pass reliably nor be a
`test.fail`); its paste test stages the copy through the content-staging API.
Upstream ask: keep `base.js`'s generic dropdown handler off the xblock action
menus (or have `showXBlockActionsMenu` run regardless), so opening the menu
always resizes the iframe.

### `STUDIO-014` — a component's access dialog, opened again after a save, does not show the saved restriction

**Where:** the authoring MFE's unit page, a component's three-dot menu in the
unit iframe → "Manage Access" (the MFE's `ConfigureModal`). Measured on the
Tutor `main` local stack against `frontend-app-authoring` `master`,
2026-12-03.

**What happens:** restricting a component to a content group and saving
works (the component's `group_access` is written). Opening "Manage Access" on
the same component again, without a reload, shows the restriction select at
its default and no group checkboxes, instead of the restriction just saved
(3 of 3 runs). The probable mechanism, from the MFE source: the dialog is
prefilled from the unit's child list in the page state
(`xblock-container-iframe/index.tsx`, `handleManageXBlockAccess`), and after
the save `useConfigureUnitWithPageUpdates` re-reads the vertical data and the
container children for the id it was given, which here is the component's,
not the unit's, so the unit's child list is not refreshed.

**Only `master`:** on `verawood` the reopened dialog shows the saved
restriction (CI, 2026-12-04, 3 of 3 runs).

**Coverage impact:** filed as [frontend-app-authoring#3407](https://github.com/openedx/frontend-app-authoring/issues/3407). "After a
component's access changes, the dialog opened again starts from the change" is
gated on the `component-access-reopen` capability, declared for `verawood` and
not for `main` (like `rbac-error-view-action` for `RBAC-008`), so it runs where
the dialog works and skips where it does not;
"restricts a component to a content group from its menu" asserts the save.
Upstream ask: refresh the unit's data (not the component's) after a component's
access is saved.

### `PLAT-007` — the Blocks API returns 500 to a learner enrolled in a course that has not started

**Where:** `GET /api/courses/v1/blocks/?course_id=<key>&username=<learner>&depth=all`
(`openedx/core/djangoapps/content/block_structure/block_structure.py` →
`__getattr__`, raised from the course-blocks transformers). Measured on Tutor
`main` (`overhangio/openedx:22.0.2-main`), 2026-09-10, on a freshly created
course left at its default start date (`2040-01-01`), with a learner enrolled
through the public enrollment API.

**Finding:** the request answers HTTP 500 with the LMS error page. The log shows
`KeyError: 'self_paced'` → `AttributeError: Field self_paced does not exist`
while the transformers read the course block's fields. Every neighbouring
learner endpoint handles the same state cleanly: `course_home/course_metadata`
returns `course_access: {has_access: false, error_code: "course_not_started"}`,
`course_home/v1/outline` and `/navigation` answer `403 {"detail": "Course has not
started"}`, `courseware/sequence/<id>` answers 404, and the same Blocks API call
as global staff answers 200. Once the course start date is moved into the past
the learner's call answers 200 as well.

**Suggested fix:** the Blocks API should answer the not-started case the way the
course-home APIs do (403 with the access error) rather than reaching the
transformers with a course whose fields were never collected.

**Coverage impact:** the future-dated publish cases (BTR TC-00150/151/152) read
the learner's access from `course_metadata` and the 403 on the outline API, not
from the Blocks API. A `fixme` test asserting the Blocks API answers a non-5xx
status on a not-started course records the intended behaviour.

---

### `PLAT-008` — completion-only subsection prerequisite gating is configured by Studio but not enforced by the LMS

**Where:** subsection prerequisite gating (`cms` outline Configure dialog →
`xblock_handler` `prereqMinScore`/`prereqMinCompletion`; enforced in the LMS by
`milestones` / `gating`). Measured on Tutor `main` (`overhangio/openedx:22.0.2-main`),
2026-09-11.

**Finding:** with `enable_subsection_gating` on, a subsection required as a
prerequisite at **minimum score 0, minimum completion 100** is shown as `gated`
by Studio (`xblock/outline` `visibility_state: "gated"`, `prereq_min_completion:
100`), but the LMS does **not** gate it: a fresh enrolled learner's
`GET /api/courseware/sequence/<gated>` returns `gated_content.gated: false`
immediately. Raising the minimum score to `1` (leaving completion at `100`) makes
the LMS enforce the gate (`gated: true`), as does a score-only gate
(`min_score: 50, min_completion: 0`). So the subsection-gating milestone is only
created when `min_score >= 1`; a completion-only requirement (`min_score: 0`)
produces no gate, and the author's completion threshold is silently ignored.

| min_score | min_completion | Studio `visibility_state` | LMS `gated` |
| --------- | -------------- | ------------------------- | ----------- |
| 0         | 100            | gated                     | **false**   |
| 1         | 100            | gated                     | true        |
| 50        | 0              | gated                     | true        |

**Suggested fix:** create the gating milestone whenever a completion requirement
is set, not only when a score requirement is; or have Studio refuse / warn on a
completion-only prerequisite it cannot enforce.

**Coverage impact:** TC-00159 (gating by minimum score) passes and is the working
cross-service gating round trip. TC-00160 (gating by minimum completion) is a
`test.fixme` written against the intended behaviour (`min_score: 0,
min_completion: 100` should gate until the prerequisite is completed), so no
assertion is softened to match the bug.

### `PLAT-009` — the course-home navigation API returns 500 between a publish and the outline task landing

**Where:** `GET /api/course_home/v1/navigation/<course key>`
(`lms/djangoapps/course_home_api/outline/views.py` → `filter_inaccessible_blocks`
→ `learning_sequences.api.get_user_course_outline`). Measured on Tutor `main`,
2026-09-11, on a course whose first section had just been created and published
through the Studio xblock API, with `ENABLE_COURSEWARE_INDEX = True` and the
Studio content search (Meilisearch) on.

**Finding:** the request answers HTTP 500 with the LMS error page and the log
shows `LearningContext.DoesNotExist` → `CourseOutlineData.DoesNotExist: No
CourseOutlineData for <course key>`. The `learning_sequences` outline that the
view depends on is written by the CMS worker (`Replacing CourseOutline for …`)
on the publish signal; on this run that task landed 33 s after the publish
because the same queue was carrying thousands of per-block
`content.search.tasks.upsert_xblock_index_doc` tasks (a burst of them taking
~21 s each). Until it lands, the learner's course home cannot be built at all,
while the neighbouring `course_home/v1/outline` view for the same state and the
Blocks API both answer 200.

**Suggested fix:** the navigation view should treat a missing `CourseOutlineData`
the way the outline view does (fall back to the unfiltered blocks, or answer an
empty model / 404) rather than a 500. Separately, the per-block search-index
fan-out on every publish is what starves the outline task; batching it per
course would shrink the window.

**Coverage impact:** `fetchCourseNavigation` reports a 500 as "no navigation
yet" so polls under `TIMEOUTS.contentPublish` ride out the window. A `fixme`
test in `tests/studio/outline/sidebar.spec.ts` records the intended non-5xx
answer immediately after a publish.

**Also measured (2026-11-10, Tutor `main`):** the window never closes for a
course nothing has been published in. A course created through Studio and left
empty has no `learning_sequences` outline at all
(`/api/learning_sequences/v1/course_outline/<key>` answers 404), so
`/api/course_home/outline/<key>` and the navigation view answer 500 for as long
as it stays that way, and Studio's "View live" lands on the learning MFE's
"There was an error loading this course." Saving a setting or publishing
anything builds the outline. The View live cases (TC-00238, TC-00252) therefore
follow the link on the content course, not the settings course.

---

### `PLAT-005` — `delete_course` logs a Meilisearch `invalid_search_filter` error

**Resolution (2026-10-09):** fixed upstream before it was filed.
[edx-search#283](https://github.com/openedx/edx-search/pull/283) (merged
2026-09-01, released in 5.0.3) adds `course` to the `course_info` index's
filterable attributes; openedx-platform `master` pins 5.0.3 and tutor-main's index
now lists it. `release/verawood` still pins `edx-search==5.0.0`, so verawood is
still affected. Existing installs need `search.meilisearch.create_indexes()`
after upgrading.

**Where:** `./manage.py cms delete_course <key>` → `course_deleted` signal →
`listen_for_course_delete` (search indexing). Tutor `main`, Meilisearch 1.36.

**Finding:** the delete succeeds, but the course-info index removal fails with
`Index tutor_course_info: Attribute course is not filterable` (available:
`catalog_visibility, enrollment_end, language, modes, org`), so a deleted course
may linger in the catalog search index until the next full reindex.

**Coverage impact:** none for the suite (it cannot delete courses); relevant to
operators following the README's clean-up recipe — after purging `E2E*`
courses, run `./manage.py cms reindex_course --all --setup` if they still show
in catalog search. Worth an upstream check of the index's filterable attributes.

## Account menu trigger is matched by username, but `main` renders the full name

`src/pages/lms/auth/account-menu.page.ts:32` opens the header account menu with
`getByRole('button', { name: /<username>/i })`, documented as relying on the
accessible name "Account menu for {username}". On a current `main` Tutor install
the trigger's accessible name is the **profile name** ("E2E Test 1e7709ed93fb"),
not the username (`e2e_1e7709ed93fb`), so the click times out after 15s.

Effect: `tests/lms/auth/logout.spec.ts` fails on `main` before it reaches any
assertion (verified identical at `6707515` and with local changes, so it is not
caused by the capability/backend work). Sign-in itself succeeds — the screenshot
shows the learner on the dashboard.

Options: match the profile name (`identity.name`) instead of the username; match
either; or target the trigger structurally and drop the name entirely. Note the
suite's own `AccountMenu.signOutDirect()` already exists as the resilient path.

## Studio authentication on external-identity installs (post PR #16 rebase) — addressed

**Resolved on epic_7 (2026-09-08):** `AccountBackend.signInStudio` added, with the
`cms-sso` handshake as `defaultSignInStudio`; `provisionAuthorSession`, the
`staff` role and the `studioNewcomer` fixture all go through `accountSignInStudio`.
`defaultGrantCourseCreator` left as-is (documented that an external-identity
install needs the override). Unit coverage: `tests/auth/author-capture.spec.ts`
against `tests/accounts/fixtures/external-identity-backend.plugin.ts`, plus
dispatch/fallback cases in `tests/accounts/auth-flows.spec.ts`. Still to do:
verify against a real external-IdP target. Original notes follow.

PR #16 (main) made the learner auth contract backend-aware for installs whose
accounts originate outside the LMS: sign in only when registration leaves the jar
anonymous, through the backend's `signIn` override. The epic_7 rebase inherited
that for the `learner` half of `provisionAuthorSession`, but the Studio half is
still stock-only:

- `src/api/studio-session.ts` `establishStudioSession` hard-codes the `cms-sso`
  OAuth handshake (`GET <studio>/login/` → LMS `/oauth2/authorize` → back). It
  should work wherever the LMS session is valid regardless of how it was
  obtained, but an install that fronts Studio with its own IdP has no backend
  hook to replace it. Candidate: an optional `AccountBackend.establishStudioSession`
  (or `signInStudio`) with the OAuth handshake as `default-flows.ts` default,
  mirroring `signIn`.
- `defaultGrantCourseCreator` uses Studio's Django admin as `ADMIN_*`; already
  overridable via `grantCourseCreator`, so no change needed, but document that an
  external-identity install almost certainly needs the override.
- `staff` on a `studio` install also calls `establishStudioSession` directly in
  `src/auth/api-provider.ts`; route it through the same seam.
- No unit coverage yet for the author path against a `register`-overriding
  backend (cf. `tests/auth/learner-capture.spec.ts` on main). Add a stub-request
  spec once the seam exists.

Not blocking the rebase; verify against a real external-IdP target before
designing the hook.

---

## Epic 9 — Instructor dashboard findings (2026-09-15)

Measured on Tutor `main` (`overhangio/openedx:22.0.2-main`, edx-platform
`b94dca4e`; `frontend-app-instructor-dashboard` `v2.0.0-alpha` build in
`overhangio/openedx-mfe:22.0.0-main`).

### `INSTR-001` — the instructor dashboard's controls can only be told apart by their localized labels

**Where:** `frontend-app-instructor-dashboard`, every tab.

**Finding:** the rendered dashboard carries only Paragon's own `data-testid`s
(`data-table-container`, `dropdown`, …). Tabs, action buttons, modal fields and
table controls have no stable `name`/`id` attributes or distinguishing structure in most
places (the Grading tab's problem-location input has no `name` at all), and
every label is localized. The `specify-learner-field` / `specify-problem-field`
ids that appear in the MFE's source exist only in its unit tests.

**Suggested fix:** structural, not test ids. Give form controls `name`s (the
problem-location input has none) and label them programmatically; render the
tabs as a `tablist` whose tabs carry `aria-controls`; put each tab's primary
action and each modal in a labelled region (`aria-labelledby` its heading) so
they are reached by structure rather than by position; give table row actions a
column of their own. These also help assistive technology.

**Narrowed and filed (2026-10-13)** as
[frontend-app-instructor-dashboard#257](https://github.com/openedx/frontend-app-instructor-dashboard/issues/257)
(tracked here as [#134](https://github.com/openedx/end-to-end-tests/issues/134)), with only what was verified on `main` (2026-10-12):
the problem-location input has no `name`; the override-score input's `name` is
a translated string (`intl.formatMessage(...)`); the grading actions, the
Single/All learner toggle (no `aria-pressed`), the report buttons and the
certificate header buttons are plain buttons with no `value`. The tablist,
labelled-region and modal suggestions above were not re-verified and are not
part of the issue.

**Coverage impact:** `src/config/selectors/instructor.ts` anchors on tab ids in
URLs, the few `id`/`name` attributes that exist, Paragon structural classes and
**button position**, and every page-object action waits for the exact
instructor-API request it must fire so a mis-located control fails loudly. The
order-based anchors are the suite's most brittle and are documented per MFE
version.

### `INSTR-002` — report generation returns no task id, and only in-flight tasks are listed

**Where:** `POST /api/instructor/v2/courses/<key>/reports/<type>/generate`
(`GenerateReportView`), `GET …/instructor_tasks` (`InstructorTaskListView`).

**Finding:** `generate` answers `200 {status: "<localized sentence>"}` with no
`task_id`, while `regenerate` (certificates) and the grading writes do return
one; `instructor_tasks` lists only tasks still running, so a finished task and
one that never ran (or failed, see `INSTR-007`) both leave it empty. A client
cannot correlate a report to its task or read a failure reason;
`GET …/tasks/<id>` exists but nothing hands the id out.

**Suggested fix:** return `{task_id, status_url}` from `generate` as the other
task-queuing views do.

**Coverage impact:** completion is observed as the conjunction "no task of that
type is listed **and** a download of that type that was not in the listing taken
before the request appears" (`waitForReport`), with both last readings in the
failure message.

### `INSTR-003` — `grading-config` is a preformatted HTML dump

**Where:** `GET /api/instructor/v2/courses/<key>/grading-config`.

**Finding:** the endpoint answers `text/html` (a `<pre>` of the grader class
names and assignment types) rather than JSON, which the MFE shows verbatim in
the "View Grading Configuration" modal.

**Coverage impact:** the suite asserts the modal opens and reads the policy from
Studio's grading API instead; nothing is asserted on the dump.

### `INSTR-004` — the course-home dates API lists no assignment for a graded subsection with a due date

**Resolution (2026-10-09):** by design, not filed. `get_course_date_blocks`
(`lms/djangoapps/courseware/courses.py`) adds assignment dates only when the
`course_experience.relative_dates` `CourseWaffleFlag` is enabled for the course
(`toggle_default: False`); otherwise only the fixed blocks (course start, end,
certificate) are returned. The flag is off on a stock install, which matches the
response exactly. Not self-paced, publish path, or lag.

**Where:** `GET /api/course_home/v1/dates/<key>` as an enrolled learner, on an
instructor-paced course whose graded subsection received a `due` date through
the Studio xblock API and then a per-learner extension (`change_due_date`).

**Finding:** in 240 s of polling the response listed only the course-start
block; the subsection never appeared, before or after the extension. The
learner's `progress` API (`section_scores[].subsections[].due`) showed the
original and then the extended date within a second, and `graded_subsections`
on the instructor API listed the subsection at once.

**Suggested fix:** to be confirmed upstream — whether `get_course_assignments`
expects a self-paced course, a different publish path, or is simply lagging
behind the collected block structure by more than the publish delay.

**Coverage impact:** the extension spec's learner oracle is `progress`, not the
dates API.

### `INSTR-005` — the "Problem location" info icon uses a prohibited ARIA attribute

**Where:** Grading and Data Downloads tabs, the tooltip trigger beside "Problem
location": `<span class="pgn__icon pgn__icon__sm" aria-label="Example format for
problem location">`.

**Finding:** axe `aria-prohibited-attr` (serious): `aria-label` is not permitted
on a `span` without a role.

**Suggested fix:** render the icon with `role="img"` or move the label to the
button/tooltip that owns it.

**Coverage impact:** baselined for the instructor specs
(`INSTRUCTOR_A11Y_BASELINE`), reported on every run.

### `INSTR-006` — the table filter selects have no accessible name

**Where:** Enrollments tab (`select[name=isBetaTester]`) and Date Extensions tab
(`select[name=blockId]`), the `DataTable` filter controls.

**Finding:** axe `select-name` (critical): the selects have no associated label
or `aria-label`.

**Suggested fix:** a visually-hidden label or `aria-label` on each filter.

**Coverage impact:** baselined for the instructor specs, reported on every run.

### `INSTR-007` — a problem-responses report queued before the block structure is collected fails silently

**Where:** `POST …/reports/problem_responses/generate` →
`instructor_task.tasks.calculate_problem_responses_csv`.

**Finding:** for a problem whose section was published within the last
publish-task delay (~30 s on Tutor), the view answers `200` and the task then
raises `UsageKeyNotInBlockStructure` (the report reads the *collected* block
structure, which the delayed publish task rebuilds). With `INSTR-002` there is
no task id to read the failure from, and `instructor_tasks` is simply empty: to
the instructor the report just never appears.

**Suggested fix:** validate the location against the collected structure in
the view (400 with a clear message), or have the task fall back to the
modulestore; and return a task id (`INSTR-002`).

**Coverage impact:** the spec waits for the learner's Blocks API — built from
the same structure — to serve the unit before generating.


### `INSTR-008` — single-learner grade adjustments: not reproduced on this target

**Where:** the instructor dashboard's single-learner grading actions
(`tests/lms/instructor/grading-single-learner.spec.ts`), `main` and `verawood`.

**What happens:** the BTR sheet marks TC-00522 (Course Grading — Single Learner
Adjustments) **Failed**, pointing at wg-build-test-release#608. On both CI
targets the case passes: the rescore, the attempt reset and the score override
each complete and the learner's `progress` reflects the new score.

**Coverage impact:** open only upstream. TC-00522 is committed green, not
`fixme`d. Revisit if a PR target regresses; the sheet's reading may be tied to
a release or a configuration this suite does not reproduce.


## Epic 10 — Content libraries findings (2026-09-15 planning probe; `PLAT-010` from the CI runs of 2026-09-16/17)

### `LIB-001` — deleting a v2 library that ever held a container returns 500

**Where:** `DELETE /api/libraries/v2/<lib>/` (`content_libraries/rest_api/libraries.py`
`delete` → `api/libraries.py` `delete_library`) on the local Tutor `main` stack
(22.0.2-main, edx-platform master `e2e8edf73f`).

**What happens:** a library that only ever held components deletes cleanly
(`200 {}`, then `404`). A library that has had a unit/subsection/section, or a
publish with side effects, answers `500 {"error": "The Studio servers encountered
an error"}`; the CMS log shows `django.db.models.deletion.RestrictedError:
Cannot delete some instances of model 'LearningPackage' because they are
referenced through restricted foreign keys: 'EntityListRow.entity',
'DraftSideEffect.cause', 'DraftSideEffect.effect', 'PublishSideEffect.cause',
'PublishSideEffect.effect'`. Reproduced twice: the seeded probe library
(`lib:E2E:probe509391`) and a fresh library with one unit + one component
(`lib:E2E:blk509932`); both remain on the local stack. The legacy library
`library-v1:E2E+lp509391` from the same probe also remains (`DELETE /library/…`
is `405` — no delete API at all).

**Coverage impact:** the `seededLibrary` / `authoringLibrary` fixtures (Epic 10)
attempt the delete, type the `500` as `LibraryDeleteRestrictedError`, annotate
the test and carry on; libraries accumulate like courses, and run-unique slugs
keep runs apart. Upstream ask: cascade the delete (the MFE offers "Delete
library") or refuse with a `400` that names the blocker.

### `LIB-002` — the course "Review Content Updates" page lags the downstream sync state under load

**Where:** the course Libraries page's "Review Content Updates" tab
(`/course/<key>/libraries`, `frontend-app-course-authoring`) on local Tutor
`main`. The tab lists course blocks linked to a library that have a newer
published version.

**What happens:** after a library block/container is edited and published, the
downstream's own state flips to `ready_to_sync: true` promptly
(`GET /api/contentstore/v2/downstreams/<key>/` — what `waitForSyncAvailable`
polls). The Review tab, however, is populated from the course-content search
index, which is reindexed asynchronously (Celery) on publish. Under worker load
— several library publishes into the same course in one worker — the tab keeps
showing "All components are up to date" for well over two minutes even though
the API already reports the update, because the reindex is queued behind the
other publishes. In a fresh course with a single downstream it appears in ~30s.

**Coverage impact:** TC-00348 (`tests/studio/library/reuse-unit.spec.ts`) drives
the accept/reject from this page. It uses a fresh per-test `authoringCourse` (so
the course's review index stays small) and `courseLibrariesPage.waitForReviewCard`
reload-polls the tab under `TIMEOUTS.libraryMigration`. TC-00346, the same
accept/reject from the **unit page's** "Update available" affordance (which reads
the downstream directly, not the search index), has no such lag. Upstream ask:
back the Review tab with the downstreams API, or surface the index-staleness so a
just-published update is not silently reported as "up to date".

**Resolution (2026-10-13): by design — the diagnosis above was wrong.** On
`master` the tab's "All components are up to date" and its out-of-sync list come
from the entity-links API (`/api/contentstore/v2/downstreams/<course>/summary`
and `?ready_to_sync=true`), which computes `ready_to_sync` live in the database
from the upstream's published version against `version_synced`; the search
index only supplies display details for those keys. What lags is the **link row
itself**: adding a library block to a course creates it asynchronously
(`XBLOCK_CREATED` → `handle_create_xblock_upstream_link.delay`), and until that
task runs the course has no link to count. The single-downstream endpoint reads
the block's own upstream fields, so it never lags. The delay shows only when a
block is added and its library published within seconds while the CMS worker is
backed up — the suite's pattern, not an author's. Nothing to file; the reload-poll
stays.

### `LIB-003` — a sub-24px touch target on the library components page after a publish (CI `main` only)

**Where:** the library-authoring MFE's components page (`/library/<key>/components`)
right after publishing a component from its sidebar (TC-00321,
`tests/studio/library/components.spec.ts`), on the CI `main` image. axe rule
`target-size` (WCAG 2.2 AA 2.5.8, serious), one node.

**What happens:** `checkA11y(page, { label: 'library-components' })` reports
`target-size (serious): All touch targets must be 24px large, or leave
sufficient space — 1 node` after the publish. It does not reproduce on the
verawood CI image nor on a local Tutor `main` from 2026-09-15, so it is a
recent main-only MFE change; the offending node is not named in the CI summary
(the run's `error-context.md` artifact has it).

**Coverage impact:** open, no `fixme` — `target-size` is baselined on this one
scan (`additionalBaseline` in TC-00321), not in `LIBRARY_A11Y_BASELINE`, so the
other library a11y scans still guard it. Upstream ask: identify the control
(likely a sidebar status/publish affordance) and give it a 24px target.

### `LIB-004` — the library-authoring MFE ships five serious a11y violations across its surfaces

**Where:** `frontend-app-authoring`'s library pages on `main` and `verawood`,
measured by `checkA11y` (axe, WCAG 2.2 AA critical/serious) while building
Epic 10: library home / info sidebar, component sidebar, collection page, and
the legacy-library migration stepper.

**What happens:** `nested-interactive` (the header's "Library Info" button
nests interactive content), `aria-hidden-focus` (the component sidebar keeps
focusable content inside an `aria-hidden` tab pane), `label` (the collection
page's description textarea has no label), `list` (the collection breadcrumb
`<ul>` holds a non-`<li>` child), and `scrollable-region-focusable` (the
migration stepper's library list scrolls without keyboard access).

**Coverage impact:** open, no `fixme` — baselined as `LIBRARY_A11Y_BASELINE`
(`tests/studio/library/helpers.ts`) on the library scans only, so every other
scan still guards these rules. Upstream ask: one issue per rule against the MFE.


### `LIB-005` — the library-authoring MFE's controls can only be told apart by localized labels or position

**Where:** `frontend-app-authoring`'s library tree (library page, sidebar,
container pages, the course "Library Content" picker, the preview-changes
modal, the course Libraries page, the migration stepper), `main` and `verawood`.

**What happens:** only the card / sidebar kebab toggles, the sidebar, the block
preview iframe and two error alerts carry `data-testid`; every button label,
tab title and menu item is localized copy.

**Coverage impact:** open, no `fixme` — `src/config/selectors/library.ts`
anchors on Paragon tab `eventKey`s, `name` / `id` attributes, the few test ids
and structural position, each with the label it stands in for; every action
that clicks by position waits for the exact request it must cause and returns
the response, so a mis-located control fails loudly. Upstream ask (structural, not test ids): the Add Content buttons as a labelled group whose buttons carry their block type (a `value` or `name`), and the preview-changes footer's actions with a `value`/`name` naming the action.

**Narrowed and filed (2026-10-13)** as
[frontend-app-authoring#3309](https://github.com/openedx/frontend-app-authoring/issues/3309)
(tracked here as [#131](https://github.com/openedx/end-to-end-tests/issues/131)). Re-checked on `master`: the picker's library
radios (`name="selected-library" value=<library key>`) and the migration
stepper's destination radios (`value=<library key>`) are already keyed, so they
are not part of the ask. Two spots remain: `AddContentButton` does not expose
its `blockType`, and the preview-changes footer's actions differ only by text
and variant while the primary's meaning flips with the block's state.


### `LIB-006` — revoking library reuse by toggle: not reproduced on this target

**Where:** the library Team/Manage Team reuse toggle
(`tests/studio/library/public-read.spec.ts`), `main` and `verawood`.

**What happens:** the BTR sheet marks TC-00422 (turning the "allow reuse by all
Studio users" toggle off revokes access for unaffiliated users) **Failed**,
pointing at wg-build-test-release#604. On both CI targets the case passes: after
the toggle is turned off, a user with no grant on the library is refused again,
which is the API-side oracle the spec asserts.

**Coverage impact:** open only upstream. TC-00422 is committed green, not
`fixme`d. Note the sheet's scenario is written against the **Manage Team**
console, which is admin-only here (see `LIB-005` and the Epic 12 plan), so the
sheet may be recording a UI failure this suite reaches by a different route.

### `PLAT-010` — the user clipboard save deadlocks with its own cleanup task

**Where:** `POST /api/content-staging/v1/clipboard/`
(`openedx/core/djangoapps/content_staging/views.py:136` →
`api.py:189 save_xblock_to_user_clipboard` → `models.py:176 UserClipboard.save`)
on the CI Tutor stacks, both `main` and `verawood` (runs 35164428487 and
35216220303, 2026-09-16/17).

**What happens:** the copy answers `500 {"error": "The Studio servers
encountered an error"}` and the CMS log carries
`django.db.utils.OperationalError: (1213, 'Deadlock found when trying to get
lock; try restarting transaction')` from the `update_or_create` on the row. Rare
and load-dependent: four deadlocks in a whole run on `main`, two of them this
save. Each worker copies as its own author, so the contention is not two workers
writing one clipboard row; it is the surrounding transaction taking locks in an
order that another concurrent CMS write can cross.

**Cause (measured 2026-09-24, run 36052847274, `verawood.1` source):** Studio
requests run in one transaction (`ATOMIC_REQUESTS`). A copy first marks the
user's previous `StagedContent` rows `EXPIRED`, then enqueues
`delete_expired_clipboards.delay(expired_ids)` from inside that transaction
(`content_staging/api.py`), not from `transaction.on_commit`. An idle CMS worker
starts at once. It deletes the expired row and, by cascade, the user's
`UserClipboard` row that still points at it. Meanwhile the request goes on to
`update_or_create` that same clipboard row. The two take the locks in opposite
orders and MySQL kills the request. In the CMS logs the worker reports
`Successfully deleted StagedContent entries` about 30 ms before the request's
`Internal Server Error`. So the race needs a *quiet* worker, not a busy CMS. The
original "under parallel authoring load" reading was backwards: in one
long run the worker's queue delayed the deletion past the commit. After the
suite split into shards, each on its own Tutor install, a shard's worker was idle
enough to lose the race on all three attempts of the `clipboard.spec.ts`
paste case (verawood shard 3).

**Coverage impact:** TC-00334/00335
(`tests/studio/library/clipboard.spec.ts`). They used to report as flaky; once
CI was sharded, they failed. Worked around since 2026-09-24:
`copyToClipboard` (`src/api/clipboard.ts`) re-issues a copy that answers 500,
up to twice. The failed request rolls back, but the worker's deletion stands,
so the retry finds nothing left to cross and succeeds. The UI "Copy to
clipboard" path is not retried; an author who hits the race sees the error.
Upstream ask: enqueue the cleanup with `transaction.on_commit`, or retry the
deadlock (`transaction.atomic` plus a bounded retry), as the platform does
elsewhere for 1213.

## Epic 11 — Authoring sidebar / tagging findings (2026-09-16)

### `AUTH-001` — the Verawood authoring sidebar carries two critical axe violations

**Where:** the course-outline and unit page with the Verawood sidebar open
(`src/generic/sidebar`), `main` and `verawood`.

**What happens:** an axe scan of the outline / unit page with the sidebar open
reports two critical WCAG violations the suite does not otherwise see:
`button-name` (icon-only rail/panel buttons with no accessible name) and
`aria-allowed-attr` (a control carrying an unsupported ARIA attribute).

**Coverage impact:** open, no `fixme` — baselined on the sidebar scans only
(`SIDEBAR_A11Y_BASELINE` in `tests/studio/sidebar/helpers.ts`, merged through
`checkA11y`'s `additionalBaseline`), never added to the global baseline, so a
new regression elsewhere still fails. Upstream ask: give the icon buttons a
discernible name and drop the unsupported ARIA attribute.

### `AUTH-002` — a unit cannot be selected from the course outline by a normal click

**Where:** the course-outline sidebar, `main` and `verawood`.

**What happens:** a section or subsection card selects (opens its Info sidebar)
on a click of its `*-card__content` row. A **unit** card has no such clickable
row — `unit-card__content` is the empty children container (height 0), and the
header is filled by the title link (which *navigates* to the unit page), the
edit button and the kebab. The card's own `onClick` only fires when
`e.target === e.currentTarget`, but the header covers the card entirely, so no
click point selects the unit. Measured 2026-09-16.

**Coverage impact:** TC-00483 asserts sidebar switching across the section and
subsection levels (both select cleanly); selecting a unit *from the outline*
is left to TC-00489 (Epic 11 step 3), which reads unit Info by navigating to
the unit page. Upstream ask: give the unit card a select affordance distinct
from its navigating title link.

**Against the sheet:** the sheet marks TC-00489 **Passed**, with the note that
it was "blocked on testing if the library reference icon shows up until 587 is
fixed" (wg-build-test-release#587). This suite skips TC-00489 instead, because
the outline-side selection the case describes has no click point here. The two
readings are not in conflict: the sheet exercised the unit page, which this
suite also reaches, and left the outline path untested.

**Resolution (2026-10-13): does not reproduce.** Re-measured on the local
`main` sandbox (authoring MFE after the outline refactor, #3073): the unit
card's header (`[data-testid="unit-card-header"]`) has its own `onClick`, and a
click on its blank space between the title link and the action buttons (320 to
520 px wide at 1600 px) has the header itself as the target, so it selects the
unit (`outline-card-selected`) without navigating. Three of three units
selected. The 2026-09-16 reading probed only the title, buttons and the empty
content row. A maintainer said the same on frontend-app-authoring#3135. Nothing
to file; TC-00489's `fixme` can lift once the page object clicks the header's
blank space.

**Re-measured (2026-11-09): reproduces at the suite's viewport.** At 1280 px
with the authoring sidebar open, a one-unit outline's unit header is filled
edge to edge by its two children: the title group (title link and Rename, x
97–357 px) and the right-aligned badges and actions (from 357 px). The point
under every x across the header, and along its top edge, is one of those
children, so no click has the header itself as its target and the unit cannot
be selected from the outline. The strip measured on 2026-10-13 exists only at
wider viewports (or with shorter titles and fewer badges). Upstream ask, as
before: a select affordance distinct from the navigating title link — which
would also answer `AUTH-005`.

**Re-measured (2026-11-23): no mouse target on `main`; the keyboard selects.**
On the local `main` sandbox the unit header's two children now cover it at
1600 px as well as 1280 px (every point over the header is the title group or
the badge group), so the blank strip is gone at any width. The unit's sortable
row, though, is focusable (`tabindex="0"`) and selects its card on Enter or
Space without navigating — in the source since frontend-app-authoring#2732, on
`release/verawood` too (read there, not run). TC-00489 is no longer a `fixme`:
the page object clicks the header's blank space where there is any and
otherwise focuses the row and presses Enter. The case runs at 1600 px so the
mouse path still has its strip on `verawood`. The upstream ask stands for mouse
users.

### `AUTH-003` — the sheet-failed Add-sidebar cases do not reproduce

**Where:** the Add sidebar on the course outline and on the unit page
(`tests/studio/sidebar/add-sidebar.spec.ts`), `main` and `verawood`.

**What happens:** the sheet marks two Add-sidebar cases **Failed** —
TC-00491 (the Add button opens the Add sidebar on the course outline,
wg-build-test-release#587) and TC-00496 (the Add sidebar on the unit page allows
adding new components, no issue recorded) — and carries
wg-build-test-release#578 against TC-00494, which it nonetheless passed. All
three pass here on both targets: the sidebar opens from either surface with its
Add New and Add Existing tabs, both tabs are reachable, and every component type
creates.

**Coverage impact:** open only upstream. The three cases are committed green,
not `fixme`d, and none of them is worked around. Recorded so a later red does
not look like a new regression: the sheet has already seen these fail somewhere.

### `TAG-002` — outline tag counts refresh late, and the course-level count not at all

**Where:** the course-outline cards' tag-count badge and the course-level
"Course Tags — Manage Tags" field, authoring MFE, `main` and `verawood`.

**What happens:** two readings from the sheet, both recorded against cases it
passed. On the section and subsection cards the count "changes not at once but
after page refresh" while the drawer's own count updates immediately
(TC-00181/00182). At the **course** level the count never updates at all: the
sheet passes TC-00190 and TC-00193–00196 "partially", noting that the final step
— "I also see the tag count updated in the Course Tags—Manage Tags field on the
Course Outline Page" — does not work, and files wg-build-test-release#592.

**Coverage impact:** open, no `fixme`, and deliberately not asserted. The 21
drawer cases take `object_tags` (values and lineage) and
`object_tag_counts?count_implicit` as their oracle, both of which are correct
immediately, so none of them depends on the rendered badge. That is why all five
course-level cases pass here while the sheet records them as partial: this suite
does not read the surface the defect is on. Upstream ask: refresh the card badge
and the course-level field from the same response the drawer already uses. If
the badge is ever asserted, it must be polled after a reload.

**Resolution (2026-10-13):** two different outcomes.

- **Card badge — filed** as [frontend-app-authoring#3308](https://github.com/openedx/frontend-app-authoring/issues/3308)
  (tracked here as [#130](https://github.com/openedx/end-to-end-tests/issues/130)). The drawer's mutation invalidates
  `['contentTags', 'contentTagsCount', pattern]`, but the card's
  `useContentTagsCount` queries `['contentTagsCount', pattern]`; React Query
  matches by prefix, so the card's query is never invalidated.
- **Course-level field — by design.** The "Course Tags — Manage Tags" header
  field was removed in
  [frontend-app-authoring#3005](https://github.com/openedx/frontend-app-authoring/pull/3005);
  course tags are managed from the outline sidebar. The comments on
  wg-build-test-release#592 confirm it, and the sheet's owner is updating the
  cases.


## Epic 11 — Files / taxonomy admin findings (steps 7–11, 2026-09-16)

### `FILES-002` — the Files copy-URL actions cannot be verified via the clipboard on `http`

**Where:** the Studio Files page 3-dot menu ("Copy Studio Url", "Copy Web Url"),
`main` and `verawood`.

**What happens:** the copy actions write to the clipboard, which the browser
denies to a page served over `http` (the local and CI targets), so a test
cannot read back what was copied.

**Coverage impact:** open, no `fixme`. TC-00140 replaces `navigator.clipboard`
with a recording stand-in before the page loads, so the text each copy action
writes is compared with the asset's own URLs (`portable_url`, and the absolute
URL, which must serve the uploaded bytes). What the system clipboard would
hold is still unobservable here.

### `FILES-004` — the Files search does not match words typed apart

**Where:** the Studio Files page's search field, `main` (Tutor, 2026-11-24).
Not checked on `verawood`.

**What happens:** the search matches the typed text as one substring of the
file name. For `FirstCourseImage.jpg`, "First Image" and "First .jpg" (the
terms TC-00136 gives) find nothing; a term whose words appear together in the
name, space included, finds the file.

**Expected by the sheet:** each word narrows the list.

**Coverage impact:** open, not filed, and treated as a sheet wording question
rather than a defect. TC-00136's "searches by separate words of a file name"
asserts what the search does (each part alone finds its file, the parts typed
apart find nothing) and is marked `disputed`, so its passing row says the sheet
is out of step; the substring search with a space is asserted in the case's
other test.

**Sheet should say:** search terms that appear in the file name as typed
("First", "Image", ".jpg"), not parts of the name separated by a space.

### `FILES-001` — sort/filter under a search: not reproduced on this target

**Where:** the Studio Files DataTable, `main` (Tutor, 2026-09-16).

**What happens:** the BTR sheet marks TC-00137 (sort/filter with no search term)
as a UI failure (frontend-app-authoring#3096). On this target the case **passes**
— sorting by name and filtering by type both compose correctly with no search —
so TC-00137 is committed green, not `fixme`d. Revisit if a PR target regresses.

### Taxonomy list route can cold-load to Studio home

**Where:** the authoring MFE `/authoring/taxonomies` route, `main`.

**What happens:** a hard navigation straight to the taxonomy list occasionally
settles on Studio home before the router registers the tagging routes (the
`/taxonomy/<id>` detail route does not show this). `TaxonomyListPage.goto`
reloads once when the Import button has not appeared, which the router has by
then registered. Not a coverage gap — noted so the reload is not mistaken for
dead code.

### `TAG-001` — resolved: an author can tag a course it created this run

Confirmed in 0b: the earlier `403` on `object_tags` was a pre-migration course,
not a permission model. A course the worker author creates in the run carries
`course_admin`, so the author's own `PUT object_tags` succeeds (the basis for the
`tagging-bootstrap` author case). No open issue.

### `FILES-003`, `TAG-003`, `STUDIO-010` — a11y debt the new page scans found

**Where:** the authoring MFE's Files page, tag drawer and Textbooks page, on
`main` and on `verawood`.

**What happens:** none of these pages had an accessibility gate until now (Epic
11 scanned only the sidebar). Adding one to each surfaced, on a clean course:

```
Files page      aria-allowed-attr (critical, 2 nodes)
Tag drawer      aria-allowed-attr (critical, 3 nodes)
                button-name       (critical, 2 nodes)
                label             (critical, ~40 nodes)
Textbooks page  list              (serious, 1 node)
                button-name       (critical, 3 nodes) — verawood only
```

The drawer's ~40 unlabelled form controls are its taxonomy tree: every checkbox
in the tree is a form element with no accessible label.

The Textbooks `button-name` violation is release-specific, and the only one of
these rules that differs between releases: on `verawood` the textbook card's
three icon-only actions render with no accessible name, and on `main` they are
labelled. It is the one thing the first CI run of these new gates caught that
local measurement on `main` could not — the scan passed on `main` and failed on
`verawood` in the same run
([#35794526218](https://github.com/openedx/end-to-end-tests/actions/runs/35794526218)).

**Coverage impact:** open, no `fixme`. Each rule is baselined **on its own scan
only**, the way `STUDIO-007`/`STUDIO-008` are, so the pages are gated against
everything else and the debt is reported on every run. The Textbooks
`button-name` entry is baselined unconditionally rather than gated on a
capability — a capability describes a *feature* a release has, not debt it
carries, and an unconditional per-scan entry keeps the rule gating every other
page on both releases. It comes out when the oldest supported release ships the
labelled card actions. This is the answer to the
review question on PR #79 about whether these gates should wait: adding them cost
three lines per page and found four rules across three pages.

### `TAG-004` — the taxonomy pages' breadcrumb is not a valid list

**Where:** the authoring MFE's taxonomy detail page (`/taxonomy/<id>`), measured
on local `main` on 2026-09-30, and its Competency Management page
(`/taxonomy/<id>/competencies`), which renders the same breadcrumb, measured on
local `main` (Tutor dev) on 2026-11-05.

**What happens:** the page gained an accessibility gate on the second PR #79
review, and axe reports `list` (serious, 1 node): the breadcrumb's
`<ol class="list-inline">` directly contains elements other than `<li>`.

**Coverage impact:** open, no `fixme`. `list` is baselined on the
`studio-taxonomy-detail` and `studio-competency-management` scans only, as the
rules above are, so each page is gated against everything else.

### `TAG-005` — the taxonomy import wizard's Continue does nothing when a used file is selected again

**Where:** the authoring MFE's taxonomy import wizard, opened from the list page's
Import button and from the detail page's re-import. Reported on the Master
Sandbox and filed as
[openedx-core#827](https://github.com/openedx/openedx-core/issues/827); the suite
works around it on local Tutor `main` since 2026-10-29.

**What happens:** after a wizard is closed without finishing, opening it again in
the same page session and selecting the same file leaves Continue doing nothing.
The button looks enabled, no request is sent, and only a page reload restores it.

**Coverage impact:** open, no `fixme`. Every wizard run in
`tests/studio/tagging/taxonomy-type.spec.ts` starts from a fresh page load
(`list.goto()` or `detail.goto()`), and TT-07's re-import uses
`taxonomyImportFileExtended()` so the file differs. The Competency Management page's
import wizard has the same bug: every wizard run in
`tests/studio/tagging/import-competency-framework.spec.ts` starts from
`competency.goto()`, and the test "reopens the wizard from a clean state after a
failed import" in the same file reopens the wizard without a reload with a different
file (JSON after the CSV). The workaround comes out
once #827 is fixed.

### `TAG-006` — the taxonomy card is wider than a phone window

**Where:** the authoring MFE's taxonomy list page (`/taxonomies`) in a 375 px wide
window under phone emulation (`isMobile` and `hasTouch`), measured on local `main`
(Tutor dev) on 2026-11-06.

**What happens:** `.taxonomy-card` has a fixed `width: 400px`
(`src/taxonomy/taxonomy-card/TaxonomyCard.scss`), so at phone width the card is
wider than the window. The list's inner container scrolls horizontally, and the
right part of the card, including the Apply Competencies footer button, lies
outside the window: the measured card spans x 12 to 412 in a 375 px window, and the
footer button's right edge is at 392.

**Coverage impact:** open, not asserted. 'keeps the menu inside a phone-width window and
the footer button usable' in `tests/studio/tagging/competency-entry-points.spec.ts`
asserts the [openedx-core#663](https://github.com/openedx/openedx-core/issues/663)
acceptance criteria: the menu items are inside the window's width, and
the footer button is visible and clickable. That the card fits the window is not
asserted.

**Not filed:** the card fits a window about 500 px wide, the width the taxonomy
list was checked at by hand, so the overflow is accepted below that width.

### `TAG-007` — deleting a tag or taxonomy emits search-index events for objects tagged in other taxonomies

**Where:** `tag_pre_delete` in openedx-core's
`src/openedx_tagging/signal_handlers.py`, added in
[openedx-core#571](https://github.com/openedx/openedx-core/pull/571) and extended
to taxonomy deletes in
[openedx-core#575](https://github.com/openedx/openedx-core/pull/575). It is on
`main` and in the 1.0.x line that `verawood` pins. The timings below were
measured on local Tutor dev with openedx-core `7e150e7` on 2026-11-12.
`signal_handlers.py` is unchanged on openedx-core `main` at `62e3ff2`.

**What happens:** before a tag is deleted, the handler collects the objects to
re-index with `ObjectTag.objects.filter(tag__lineage__startswith=instance.lineage)`.
A tag's `lineage` is built from tag values only, so the filter also matches
objects tagged with a same-valued tag in any other taxonomy. A taxonomy delete
runs it for each root tag. Deleting a taxonomy whose root is "E2E Parent One",
with no ObjectTags of its own, matched 60 objects left behind by earlier runs in
other taxonomies, and CMS logged `Deleted tag(s) affected 60 associated objects`.
On Tutor dev, where Celery runs eagerly, the DELETE answered 204 after 18.8 s; with
those ObjectTags removed, the same delete took 0.15 s.

**Coverage impact:** filed as
[openedx-core#934](https://github.com/openedx/openedx-core/issues/934), not
asserted. The defect is outside the acceptance criteria the suite covers. It
shows up in fixture cleanup: the suite seeds taxonomies with fixed tag values,
tag-assignment tests leave ObjectTags behind, and on a stack where those
accumulate, a taxonomy delete can exceed the client's 15 s `TIMEOUTS.action`. A
fresh CI database is not affected.

### The upload-agreement bump raced its own acceptance (suite-side)

**Where:** `tests/studio/files/agreements.spec.ts` TC-00505, measured 2026-09-22.

**What happens:** the admin stores `UserAgreement.updated` **to the second**, and
`is_current` treats an acceptance at the same second as "at or after". Bumping
`updated` to *now* therefore left the acceptance current whenever the two landed
in the same second — the flake CI reported on this case in consecutive runs.

**Coverage impact:** fixed in the suite, nothing to file. The bump is now taken
from the acceptance the platform recorded plus one second, waited for rather than
slept through, and clamped to the present so `updated` never lands in the future
(which would leave the type outstanding for every worker sharing it).

## Epic 12 — Roles and Permissions (RBAC) findings (steps 1–8, 2026-09-19 … 2026-09-21)

Measured on Tutor `main` with openedx-authz 1.23.0 and the admin-console MFE it
ships; `verawood` runs 1.21.0. Where a finding decides how a case is written,
the case names the ID.

### `RBAC-001` — the admin console's controls can only be told apart by their localized labels

**Where:** `frontend-app-admin-console` (the Roles and Permissions console),
`main` and `verawood`.

**What happens:** the app's own DOM carries exactly **one** test id of its own,
`toggle-scope-<external key>` in the Assign Role wizard's scope step. Everything
else — tabs, filters, the table, the pager, the audit view's controls, the error
views — is Paragon markup whose only distinguishing features are localized
labels and accessible names ("Assign Role", "Permission granted in Course Admin
role", "Back to Studio").

**Coverage impact:** open, no `fixme`. ADR-0002 forbids matching localized text,
so `src/config/selectors/admin-console.ts` anchors on Paragon's own test ids,
ARIA roles with no name, and structural classes, each documented with the label
it stands in for and the release it was read on. Upstream ask (structural, not
test ids): tabs rendered as a `tablist` with `aria-controls`, filter toggles
with a `name` or `value` naming the filter, row actions in a column of their
own, and the error views as landmarks (`main` / `role="alert"`) with a stable
`id`.


**Re-checked (2026-10-16), moved to the accessibility queue.** On `master` the
tabs are already `role="tab"` with `aria-controls`, so that ask is dropped.
What holds is state shown only by colour: the matrix's Courses/Libraries switch
and the filter toggles expose "active"/"applied" only through the button
variant (no `aria-pressed`), and each filter's checkbox-group `name` is its
translated label. WCAG 4.1.2.
### `RBAC-002` — openedx-authz exposes no assignment rows for superusers or global staff

**Where:** `GET /api/authz/v1/users/<username>/assignments/` and
`assignments/`, openedx-authz 1.23.0.

**What happens:** a superuser's own assignments read back as `count: 0`, and no
platform-level row appears in `assignments/` either. The console can only render
what the API returns, so its "platform-managed" treatment of Super Admin and
Global Staff rows has no subject on this target.

**Cause (2026-10-13):** deliberate and temporary.
[openedx-authz#345](https://github.com/openedx/openedx-authz/pull/345) dropped the
staff/superuser rows (`SuperAdminAssignmentData`, not Casbin-backed, so they
bypassed every filter) from `assignments/` to unblock a release, and
[openedx-authz#347](https://github.com/openedx/openedx-authz/issues/347) tracks bringing them back with proper filtering. On `master`
`get_superadmin_assignments()` has no callers, so the per-user endpoint returns
none either; that is noted on #347.

**Coverage impact:** duplicate of [openedx-authz#347](https://github.com/openedx/openedx-authz/issues/347)
(tracked here as [#127](https://github.com/openedx/end-to-end-tests/issues/127)). TC-00568 is held as `fixme` + `knownGap`; lift it
once #347 lands.

### `RBAC-003` — three migrated course roles render an empty Role cell

**Where:** the console's Team Members table and user audit view, `main`.

**What happens:** the console knows ten role names (the four library roles,
`course_admin`, `course_staff`, `course_editor`, `course_auditor`,
`django.superuser`, `django.globalstaff`). The three roles automatic migration
also creates — `course_limited_staff`, `course_data_researcher` and
`course_beta_tester` — have no display name, so their rows render with the Role
cell empty. This is the sheet's own note on TC-00619.

**Coverage impact:** TC-00619's sync test asserts the row is listed; a
`test.fail` sibling asserts the console names the role (`namesRole`: a non-empty
`data-role` by assignment, anything but the bare key by user), never by its text.


**Filed (2026-10-13)** as
[frontend-app-admin-console#259](https://github.com/openedx/frontend-app-admin-console/issues/259)
(tracked here as [#138](https://github.com/openedx/end-to-end-tests/issues/138)). Re-checked on `master` (2026-10-12): the map still
has ten roles; the user audit view's `RoleCell` still renders `''` for the
three, while the Team Members table, redesigned in admin-console#222
(2026-10-05), now falls back to the raw key (`course_beta_tester`). The issue
also notes that the labels are hard-coded English, not `messages`. TC-00619
already follows the redesign
([end-to-end-tests#140](https://github.com/openedx/end-to-end-tests/pull/140)):
an empty Role cell on `verawood` and the bare key on `main` both count as unnamed.

**Resolved — by design (2026-11-10).** The maintainers closed #259: the console
names the roles it knows and falls back to the role key for the rest
(admin-console#179). Since admin-console#262 the names come from the
openedx-authz role catalog, which leaves out hidden roles, and the three
migrated legacy roles are defined `hidden: true`, so on `main` their rows show
the key (`course_beta_tester`). TC-00619's role test now asserts that key and is
marked `disputed`. `verawood` predates the fallback and still renders the cell
empty, so the test runs there as an expected failure (`rbac-console-next`
undeclared).

**Sheet should say:** the user is listed with the role `course_beta_tester`,
not "Beta Tester".
### `RBAC-004` — a failed list produces a toast with a retry, not a Server Error view

**Where:** the console's Team Members tab, `main`.

**What happens:** with `assignments/` answering `500`, the console renders its
empty table plus **two** alerts carrying Close and Retry, and its pager reads
"Page 1, Current Page, of -1". The sheet's TC-00440/00441/00443 describe a
full-page Server Error view offering *Reload Page* and *Back to Libraries*; this
build has neither. Its only full-page error view is the 404.

**Coverage impact:** the three cases are asserted against what the console
actually renders — the alert with a retry, an empty table, one retry request,
and no alert after navigating away — under ADR-0003, and marked `disputed`.

**Sheet should say:** a failed list shows an error toast with Retry over an
empty table; Retry clears the toast and sends one request; leaving mid-retry
shows nothing on the next page.

**Resolution (2026-10-13): by design.** The console maps 500/502/503/408 to an
`error-retry` toast on purpose (`ToastManagerContext.tsx`: "Transient
(retryable) server errors"); its full-page `ErrorPage` (with Reload Page and
*Back to Studio*) is for errors that reach the error boundary. TC-00440/00441/00443
date from Ulmo (old RBAC-71/72/74) and have no Verawood result; raised with the
test plan as [wg-build-test-release#619](https://github.com/openedx/wg-build-test-release/issues/619) (tracked here as [#137](https://github.com/openedx/end-to-end-tests/issues/137)), suggesting a
feature request if the full-page view is wanted. Left as a minor note, not
filed: the failed list's pager reads "of -1" (likely Paragon `Pagination` with
`pageCount` 0).

### `RBAC-005` — both pager buttons carry the `previous` class

**Where:** the console's table footer, `main`.

**What happens:** the Previous and Next controls render with the same
`previous` class, so the class cannot tell them apart.

**Cause (2026-10-16):** Paragon, not the console. `Pagination`'s
`NextPageButton.jsx` sets `className="previous page-link"` in both branches (a
copy of `PreviousPageButton`), while Paragon's own SCSS styles `button.next`.
Unchanged since paragon#2995 (2024-01).

**Coverage impact:** filed as [paragon#4499](https://github.com/openedx/paragon/issues/4499) (tracked here as [#149](https://github.com/openedx/end-to-end-tests/issues/149)), no
`fixme`. The pager is located by position (previous first, next second), which
the selector module records.

### `RBAC-006` — accessibility debt in the console

**Where:** `frontend-app-admin-console`, `main`.

**What happens:** three axe rules fail on a clean console: the Team Members
table nests `role="cell"` inside a cell (`aria-required-parent`), the header's
icon-only control has no accessible name (`button-name`), and the audit view's
breadcrumb puts a non-`<li>` child in its `<ol>` (`list`).

**Coverage impact:** open, no `fixme`. The three rules are baselined for console
scans only (`ADMIN_CONSOLE_A11Y_BASELINE`), so they are reported on every run
without failing it, exactly as the library MFE's debt is handled.

### `RBAC-007` — self-protection is a UI courtesy; the API allows self-revoke

**Where:** the console's user audit view, and `DELETE /api/authz/v1/roles/users/`.

**What happens:** on `verawood` the console omits the delete control on your
own admin row (rather than disabling it with an explanatory tooltip, as the
sheet describes), and in a course-scope audit view the Actions cell is empty for
your own row. On `main` the console now greys the control out with a tooltip, as
the sheet asks (frontend-app-admin-console#255). The platform does not enforce
the rule at all: a library admin revoking its own `library_admin` is answered
`207 role_removed`.

**Coverage impact:** filed as
[openedx-authz#526](https://github.com/openedx/openedx-authz/issues/526)
(tracked here as [#126](https://github.com/openedx/end-to-end-tests/issues/126)). The rule comes from authz#54's acceptance
criteria, which cover the UI only; `RoleUserAPIView.delete` has no self-check
(unchanged in v1.32.1). TC-00567 asserts the console's behaviour.

**Resolved on `main` (2026-10-27):** [openedx-authz#543](https://github.com/openedx/openedx-authz/pull/543)
("Prevent users from removing their own admin roles", in openedx-authz 2.0.0 and
later) answers the self-revoke with a `cannot_remove_own_admin_role` error row and
keeps the role; measured on the Tutor `main` sandbox (2026-11-08). `verawood`
pins openedx-authz 1.23.0 and still removes it. TC-00567's API test asserts the
refusal, gated on `rbac-self-revoke-guard` (declared for `main` only), so on
`verawood` the case reads partial.

### `RBAC-008` — the 404 view's only action does nothing (a regression on `main`)

**Where:** the console's not-found view (`/authz/<unknown route>`), `main` only.

**What happens:** the view's single action ("Back to Studio") is an anchor with
no `href` whose click handler leaves the route unchanged. **`verawood` renders
the same view with a working link**, so this is a regression in the newer
console rather than a feature that was never built.

**Coverage impact:** open. TC-00442 drives the action and waits for the route to
change, gated on the `rbac-error-view-action` capability — declared for
`verawood`, where it passes, and undeclared on `main`, where the case has
nothing to drive. The regression is therefore visible as a capability `main`
does not have, rather than as a permanently failing case.

**Cause (2026-10-13), filed as** [frontend-app-admin-console#260](https://github.com/openedx/frontend-app-admin-console/issues/260)
(tracked here as [#139](https://github.com/openedx/end-to-end-tests/issues/139)): the frontend-base migration (admin-console#210,
merged via #227 on 2026-09-19) changed the button's destination from
`` `${getConfig().COURSE_AUTHORING_MICROFRONTEND_URL}` `` to
`getUrlByRouteRole('org.openedx.frontend.role.courseAuthoring') ?? undefined`.
On Tutor `main` the authoring MFE is not an app of the frontend-base site, so
the lookup returns nothing and the anchor gets no `href`.

### `RBAC-009` — the permission matrix loses its row labels sideways and offers no scroll to top

**Where:** the console's Roles and Permissions tab, `main`.

**What happens:** the column headers are correctly sticky (`position: sticky;
top: 0`), but the row-label column is `position: static`, so scrolling the
matrix horizontally takes the permission names off screen; and the tab renders
no scroll-to-top control (its only buttons are the two Courses / Libraries
switches). TC-00569 asks for both.

**Coverage impact:** open. The clauses this build does implement are asserted
green; the two missing ones are a `fixme` + `knownGap` sibling carrying the same
test id, written as the case asks.

**Resolution (2026-10-13): does not reproduce on `master` — nothing to file.**
The tab does have a scroll-to-top control: `AnchorButton`
(`components/AnchorButton.tsx`, in `RolesPermissions.tsx`) appears once the page
has scrolled more than 300 px, which the 2026-09-22 reading never did. And since
#250 (2026-10-12) the matrix is 432 px at min-content, so it scrolls sideways —
and loses its row labels — only on `xs` (phone-width) screens. The accessibility
residue is split out as `RBAC-018`.

The sibling on TC-00569 ("keeps the matrix headers in view while it is
scrolled") was rewritten for this layout on 2026-11-23 and is no longer a
`fixme`: with the window narrowed to phone width the card around the matrix is
its scroller (`max-height: 80vh`), and the case scrolls it down and sideways,
reading that the role columns' header row stays at the top of the card (and
goes sideways with its columns); then scrolls the page
past 300 px, where `AnchorButton` (a `fixed-bottom` up-arrow icon button)
appears, returns the page to the top and goes. The row labels are still not
sticky, which the case does not assert.

### `RBAC-018` — the permission matrix's row labels are not row headers

**Where:** the console's Roles and Permissions tab
(`src/authz-module/components/PermissionTable.tsx`), `master` (2026-10-12).

**What happens:** each permission's label is a plain `<td class="d-flex …">`,
not a `<th scope="row">`, while the role columns are `<th>`s. A screen reader
moving through the ✓/✗ cells hears the role (column header) but not the
permission (no row header), so the matrix cannot be read cell by cell. WCAG
1.3.1 (Info and Relationships). `d-flex` on a table cell also takes it out of
table layout, which is part of why making it sticky is awkward.

**Coverage impact:** open, not asserted. Upstream ask (structural): render the
label cell as `<th scope="row">` (layout inside it with an inner wrapper), and
the group rows' labels as headers too (`<th scope="rowgroup" colspan=…>`).

### `RBAC-019` — the Roles and Permissions tab lists roles, and the matrix moved to each role's page

**Where:** `openedx/frontend-app-admin-console` from `898c7c0` ("list roles
from the catalog in the new roles and permissions table", 2026-11-24). Tutor
`main` since `overhangio/tutor-mfe` `1f7b3dc` moved the site lockfile from
1.0.0-alpha.13 to 1.0.0-alpha.16. `verawood` is unaffected.

**What happens:** the console's Roles and Permissions tab shows a table of
roles (name, type of resource, members, permissions granted, last updated,
row actions) where it showed the permission matrix. In 1.0.0-alpha.16 the
matrix component is still in the package but nothing renders it, and the row's
view action does nothing. Upstream has since put it back, elsewhere: the view
action opens a role page at `/role/<roleId>` (#294, in 1.0.0-alpha.17), and
that page's Comparison tab renders the matrix fixed to the role's own scope
type, without the Courses / Libraries switch
([#296](https://github.com/openedx/frontend-app-admin-console/pull/296),
merged 2026-12-02, not yet in a published package).

**Not a defect:** this is the console's new design. TC-00569's wording (a
matrix on the tab, in a Courses half and a Libraries half) describes the old
one and wants rewording.

**Coverage impact:** open. Measured in CI on `main` (runs 46720856827 and
46744672739, 2026-12-01): all four TC-00569 tests fail waiting for
`table.permission-table` on the tab. They are marked expected failures where
the tab renders the roles list (`PermissionsMatrix.replacedByRolesList`, keyed
to what rendered, so `verawood` still runs them for real), and
`PermissionsMatrix.open` throws at once there instead of waiting out the
matrix. The marker does not lift itself: the tab keeps the roles list, so the
tests stay expected failures until the page object reaches the matrix through
a role's Comparison tab — one course role and one library role in place of
the switch — once a package with #296 is in tutor-mfe's site lockfile.

### `RBAC-010` — a `library_user` sees draft content

**Resolution (2026-10-09):** by design, not a platform defect. `library_user`
holds `view_library`, `reuse_library_content` and `view_library_team`
(openedx-authz `constants/roles.py`); `view_library` is the same viewing
permission every library role has, and it serves drafts. The role docs describe
it as "view and reuse content", not published-only. The draft clause comes from
the BTR sheet's TC-00573 (which the tester marked Passed); raised as
[wg-build-test-release#618](https://github.com/openedx/wg-build-test-release/issues/618),
suggesting a feature request if published-only viewing is wanted.

**Where:** content libraries v2 (`GET blocks/?library_id=`) and the library MFE,
`main`.

**What happens:** a `library_user` — the read-only library role — is listed
every draft an author sees: a never-published block appears in their card list
and in the API listing, and a published block with unpublished changes shows its
**draft** display name. TC-00573 asks for draft items to be invisible to this
role.

**Coverage impact:** open. TC-00573 asserts the read-only half that does hold
(no create, edit, publish or commit, and no authoring control in the MFE). Since
2026-11-24 a sibling asserts what the platform does (the never-published block
is listed, the published block goes by its draft title) and is marked
`disputed`.

**Sheet should say:** drop "draft items are not visible" from TC-00573, or
request published-only viewing as a feature (wg#618).

### `RBAC-011` — a `library_contributor` is offered an item publish the platform refuses

**Where:** the library MFE's item sidebar, `main`.

**What happens:** a `library_contributor` opening a draft item is shown the
"Publish Changes (Draft)" control and its two-step confirmation; confirming
sends `POST blocks/<key>/publish/`, which answers **403**, and the item stays a
draft. The library-level "Publish All" is correctly hidden from this role, so
only the per-item control is wrong.

**Cause (2026-10-13):** the item-level half of
[openedx-authz#139](https://github.com/openedx/openedx-authz/issues/139), whose fix
(frontend-app-authoring#2685) added `canPublish` to `LibraryContext` and gated
only the library-level "Publish All". `ComponentInfo` renders `PublishDraftButton`
under `!readOnly` alone, and `ContainerInfo` with no permission check.

**Coverage impact:** filed as
[frontend-app-authoring#3310](https://github.com/openedx/frontend-app-authoring/issues/3310)
(tracked here as [#132](https://github.com/openedx/end-to-end-tests/issues/132)), no `fixme`. TC-00572 drives the click and asserts the
403 and the unchanged draft — the platform decides, and a control that cannot
work is the case's real risk.

### `RBAC-012` — a `library_author` may publish the library, contrary to the sheet

**Where:** openedx-authz library roles, `main` (1.23.0).

**What happens:** `library_author` holds `content_libraries.publish_library_content`,
the info panel offers it "Publish All", and `POST <lib>/commit/` answers 200.
TC-00571 states that a Library Author cannot publish the library.

**Coverage impact:** open. TC-00571 asserts the platform's model (the role may
publish) and is marked `disputed`, rather than encoding the sheet's wording.
Whether the role definition or the sheet is wrong is a product decision, so
this is recorded for the release team rather than filed as a bug. If the sheet
wins, the publish clause becomes a `test.fail` sibling.

**Sheet should say (if the role model stands):** a Library Author can publish
the library.

### `RBAC-013` — the public-reuse switch saves silently

**Where:** the library info sidebar's "Allow public read" switch, `main`.

**What happens:** flipping the switch sends `PATCH <lib>/` and it answers 200,
but the MFE shows nothing in either direction — no toast, no alert, no saving
state (`#toast-root` stays empty). TC-00575 and openedx-authz#239's acceptance
criteria both ask for a success message (and an error message with a retry on
failure).

**Corrected (2026-10-13):** "in either direction" overstated it. On `master`
`PublicReadToggle` (#2942) disables the switch while the save is pending and
shows an error toast on failure; what is missing is the **success** toast (it
only calls `showToast` in the `.catch`) and the error toast's Retry action.

**Coverage impact:** filed as
[frontend-app-authoring#3311](https://github.com/openedx/frontend-app-authoring/issues/3311)
(tracked here as [#133](https://github.com/openedx/end-to-end-tests/issues/133)). TC-00575 reads the outcome from the API and the
outsider's picker; the message clause is a `fixme` + `knownGap` sibling.

### `RBAC-014` — the console cannot remove a **course**-scope assignment

**Where:** the console's user audit view, `main`.

**What happens:** for an assignment whose scope is a course, the audit view's
"Delete role action" control renders **disabled** (and in some renderings is
absent altogether) — including for a viewer that holds
`courses.manage_course_team` on that course and can remove the same assignment
through Studio's own Course Team endpoint or `DELETE roles/users/`. Library-scope
assignments are removable from the same view.

**Coverage impact:** open. TC-00620 drives the removal through Studio's endpoint
and asserts both systems clear; a `fixme` + `knownGap` sibling carries the
console path. This is the mirror image of wg#603 (since fixed) — there the
console offered an action the platform refuses, here it refuses one the platform
allows.

**Re-measured and filed (2026-10-13)** as
[frontend-app-admin-console#258](https://github.com/openedx/frontend-app-admin-console/issues/258)
(tracked here as [#136](https://github.com/openedx/end-to-end-tests/issues/136)). Not the console's deliberate flag gate (its
ADR-0003 disables course actions where course authoring is off): within one page
load the course was in `waffle-flag-states` `course_overrides.on` and
`validate/me` allowed `courses.manage_course_team`, yet the row rendered the
`DisabledCourseActionButton` branch, so `isCourseEnabled(scope)` resolved
`false`. Suspected cause, not confirmed: the cell is rendered from the flag
hook's loading state (everything `false`) and not re-rendered. The held case's
body is complete; it was run once as a plain `test` to measure this and still
fails at `toBeEnabled()`.

**Fixed on `main` (2026-11-24).** frontend-app-admin-console#258 was closed on
2026-10-22, and the audit view's delete control now removes a course-scope
assignment: TC-00620's console removal runs as a plain test and TC-00577
removes a member the same way. `verawood`'s console still renders the control
disabled (the CI run of 2026-11-24 timed out waiting for it), so TC-00620's
removal runs there as an expected failure (`rbac-console-next` undeclared) and
TC-00577's carries `@rbac-console-next` and skips.

### `RBAC-015` — an organization-level override blocks course creation for legacy creators

**Corrected (2026-10-09), filed as
[openedx-authz#521](https://github.com/openedx/openedx-authz/issues/521):** the
explanation below is wrong. Studio does not ask AuthZ for `create_course`;
`is_content_creator` checks only the legacy creator groups, and it passes. The
course **is created**, and the 403 comes afterwards: `add_instructor` assigns the
creator's instructor role through AuthZ, then `auth.add_users(…, CourseStaffRole)`
→ `_check_caller_authority` does not see that role and raises `PermissionDenied`.
Enrollment, forum roles and the rest of `create_new_course` are skipped. Any
non-superuser creator is affected, not only legacy ones. Related:
[openedx-authz#354](https://github.com/openedx/openedx-authz/issues/354)
(closed; same symptom, failed at the creator check).

**Where:** Studio's course-creation endpoint for an organization under
`authz.enable_course_authoring`, `main`.

**What happens:** once an organization has an AuthZ override, Studio asks AuthZ
for `create_course` in that organization and answers **403** to an account whose
course-creator rights are legacy — including an organization-wide `instructor`
that the migration itself has just created, and the course author that created
the organization's other courses. A superuser is unaffected.

**Coverage impact:** open. TC-00640 is the sheet's expectation — the
organization-level permission enables creation — as a `test.fail` (each run
leaves the half-created course behind). A supporting test with no case id
asserts today's behaviour: the refusal, and that the organization-wide role
does reach the organization's existing courses. TC-00632 takes its re-run as
the superuser for the same reason.

### `RBAC-016` — a re-run does not copy a course's AuthZ team

**Resolution (2026-10-09):** by design, not a platform defect. Re-runs have never
copied the course team, with or without AuthZ: `rerun_course`
(`cms/djangoapps/contentstore/tasks.py`) clones the content and calls
`initialize_permissions` for the re-running user only, and `_create_or_rerun_course`
adds only the requester as instructor. The expectation comes from the BTR sheet's
TC-00632; raised as [wg-build-test-release#617](https://github.com/openedx/wg-build-test-release/issues/617),
suggesting a feature request if copying the team is wanted.

**Where:** Studio's course re-run of a course under AuthZ, `main`.

**What happens:** re-running a migrated course produces the new run, but the
source's AuthZ assignments do not come with it: the copy's team lists neither the
source's `course_staff` in `roles/users/?scope=` nor a legacy row for them.

**Coverage impact:** TC-00632 asserts what the copy actually inherits and is
marked `disputed`, so its passing row says the sheet is out of step.

**Sheet should say:** drop "all team members are copied to the new course" (and
"both legacy and AuthZ roles are created" for them), or request the feature.

### `RBAC-017` — the library permission matrix is inaccurate on `verawood`

**Where:** the console's Roles and Permissions tab, Libraries half, `verawood`
(openedx-authz 1.21). Fixed on `main` (1.23).

**What happens:** the matrix renders **14 rows** where `roles/?scope=<library>`
advertises **11** permissions, so it is not a rendering of the API's own
vocabulary. `main` renders exactly eleven, and each role column's ticks equal
that role's permission count (11 / 9 / 8 / 3). This is the release the sheet
measured when it filed wg#609 ("Library permissions tab info are not accurate"),
which is closed against `main`.

**Coverage impact:** open on `verawood` only. TC-00569's structural clauses run
everywhere; the comparison against the API is a second test gated on the
`rbac-console-next` capability, declared for `main`. The gap is therefore
visible as a capability `verawood` does not have, rather than as a red case on a
release nobody is going to fix.

### The console's Studio session answers reads it will refuse writes

**Where:** Studio, measured while shortening `resyncStudioAuthor` (2026-09-22).

**What happens:** a Studio **read** (`fetchStudioHome`) answered on a session
whose very next **write** (`POST /course/`) was redirected to sign-in. So "the
API answered" is not evidence that the session is live for authoring.

**Coverage impact:** not a coverage gap — a rejected optimisation. `resyncStudioAuthor`
deliberately keeps its browser navigation instead of a cheap API pre-check, and
says so in a comment, so the shortcut is not re-introduced.

### `AUTH-004` — the outline sidebar's Help topics carry documentation links on some builds and not others

**Where:** the authoring MFE's course-outline sidebar, Help panel, `main`.

**What happens:** the panel renders a heading per topic for the selected level
("Creating your course organization", "Reorganizing your course", "Setting
release dates and grading policies"). On some builds each topic is a link to the
documentation; on others the same three render as headings alone, with no anchor
in the panel at all. Both were seen on CI `main` within a week, with no change on
this branch between them.

**Coverage impact:** open, no `fixme`. TC-00492 asserted "the panel renders at
least one link" and went red the day a build rendered none, three attempts
running. It now asserts the **topics**, which every build renders; whether a
topic links out depends on the installation's docs URLs, and a deployment-agnostic
suite cannot require them. The Settings tab's links are a different thing — MFE
routes, not docs — and are still asserted.

### `AUTH-005` — outline cards can only be selected with a mouse

**Where:** the authoring MFE's course outline, section, subsection and unit
cards, `main` (measured 2026-10-13 on the local sandbox).

**What happens:** a card is selected — highlighted, with its Info sidebar
opened — by a click handler on plain `div`s: the card header
(`*-card-header`, `class="item-card-header"`, no `role`, no `tabindex`) and the
card's content row, each acting only when the click lands on the element itself
(`e.target === e.currentTarget`). Neither is focusable or exposes a role, so a
keyboard or screen-reader user has no way to select a card; the focusable
controls inside it (the title link, which navigates; the edit and menu buttons)
do other things. On a unit card the only mouse target is the header's blank
space between the title and the actions (see `AUTH-002`).

**Coverage impact:** open, not asserted. Upstream ask (structural): make
selection an interactive element — a button (or `role="button"` with
`tabindex="0"` and Enter/Space handling) per card, or the cards as a
`listbox`/`tree` with `aria-selected` — rather than a click on a non-interactive
container.

**Re-measured (2026-11-23): narrower than first written.** Each card's sortable
row (the `Row` around it) does carry `tabindex="0"` and selects the card on
Enter or Space — TC-00489 selects a unit that way on `main`. What remains is
that the row has no role, no accessible name and no selected state, so a
screen-reader user is not told it is a control or what it selects.


### `AUTH-006` — on `verawood` the sidebar's Move Up stays disabled after a Move Down

**Where:** the course outline's Info sidebar, item menu, `verawood` (CI run of
2026-11-24). Not present on `main`.

**What happens:** a section moved down with the sidebar menu's Move Down is
shown second in the outline, but selecting it again offers Move Up disabled and
Move Down enabled, as if it were still first: the panel keeps the position the
item had before the move.

**Expected:** the menu follows the item's current position, as on `main`.

**Coverage impact:** open, not filed (fixed on `main`, so it would be a
backport request). TC-00485 loads the outline afresh before Move Up, which
both releases accept. The reload as a cure was inferred from the stale state;
the `verawood` CI run of 2026-11-25 passed with it.

### `AUTH-007` — on `verawood` the authoring sidebar pushes its rail off a narrower window

**Where:** the course outline with its sidebar open, at 1024 px wide,
`verawood` (CI run of 2026-11-24). Not present on `main`.

**What happens:** the panel keeps its 440 px minimum width beside the outline,
and the rail of page buttons to its right ends up past the window's right edge:
the page scrolls sideways.

**Expected:** the page fits the window, as on `main`, which caps the panel's
width to the window and stacks the rail above the panel when there is no room.

**Coverage impact:** open, not filed (fixed on `main`, so it would be a
backport request). TC-00482's "fits a narrower window without scrolling
sideways" carries `@studio-sidebar-narrow-layout` and skips on `verawood`; the
panel and outline not overlapping at that width is asserted on both.

### `NOTIF-001` — a cadence change without a channel answers 500

**Where:** `PUT /api/notifications/v3/configurations/`, `main`.

**What happens:** the serializer accepts a body with `email_cadence` and no
`notification_channel`, and the view then reads
`validated_data['notification_channel']`: a `KeyError` in
`_prepare_update_data`, answered as a bare 500. The account MFE always sends
`notification_channel: "email_cadence"`, so it is only reachable through the
API.

**Root cause (2026-10-13):** the serializer allows this on purpose — its
`validate()` only requires `notification_channel` when there is no
`email_cadence` — and `_prepare_response_data` already infers
`channel = 'email_cadence'`. `_prepare_update_data` and
`_log_preference_update_event` do not, so the expected fix is to infer the
channel there too (a 400 from the serializer is the alternative).

**Coverage impact:** filed as
[openedx-platform#39221](https://github.com/openedx/openedx-platform/issues/39221)
(tracked here as [#121](https://github.com/openedx/end-to-end-tests/issues/121)), no `fixme`. `setEmailCadence` always sends the
channel, and its doc comment names this finding.

### `NOTIF-002` — the ORA staff grader answers a learner with 500, not 403

**Where:** `GET /api/ora_staff_grader/initialize?oraLocation=…` (edx-ora2
7.1.1), `main`.

**What happens:** called by a learner, the view answers **500** with
`{"error": "ERR_INTERNAL", "handler": "list_staff_workflows", "details": "…You
do not have permission to access ORA staff grading…"}`. The permission check
works; it is reported as a server error instead of a refusal.

**Root cause (2026-10-13):** the staff-grader json handlers
(`openassessment/staffgrader/staff_grader_mixin.py`) use
`@require_course_staff("STUDENT_GRADE")` without `with_json_handler=True`, so a
non-staff caller gets `render_error()`: an HTML page with status 200. The
platform's proxy (`lms/djangoapps/ora_staff_grader/ora_api.py`) fails to parse it
as JSON and raises `XBlockInternalError`, answered as 500 `ERR_INTERNAL`.

**Coverage impact:** filed as
[edx-ora2#2460](https://github.com/openedx/edx-ora2/issues/2460)
(tracked here as [#129](https://github.com/openedx/end-to-end-tests/issues/129)), no `fixme`. The suite only calls it as course staff
(to find a submission's uuid for `staffAssessOra`).

### `NOTIF-003` — the preference centre's switches have no accessible names

**Where:** `frontend-app-account`, the `#notifications` section of Account
Settings, `main`.

**What happens:** every preference switch (`input[role="switch"]`,
`toggle-<type>-<channel>`) is paired with an **empty** `<label for=…>`, so axe
reports `label` (critical) on all fourteen of a plain learner's switches. A
screen reader announces each only as "switch".

**Coverage impact:** filed as
[frontend-app-account#1464](https://github.com/openedx/frontend-app-account/issues/1464)
(tracked here as [#49](https://github.com/openedx/end-to-end-tests/issues/49)),
no `fixme`. `label` is baselined for the preference centre's scan only
(`NOTIFICATION_PREFERENCES_A11Y_BASELINE`); TC-00472 passes.

### `NOTIF-004` — `send_email_digest` no longer sends digests

**Where:** `openedx/core/djangoapps/notifications/management/commands/send_email_digest.py`,
`release/verawood` and `main`.

**What happens:** `handle()` emits a `DeprecationWarning` and returns. Digests
are now Celery tasks scheduled with `eta` at a clock time
(`NOTIFICATION_DAILY_DIGEST_DELIVERY_HOUR/MINUTE`, 17:00 UTC by default;
weekly on `NOTIFICATION_WEEKLY_DIGEST_DELIVERY_DAY`). That is a behaviour change,
not a bug, but the BTR sheet's digest cases (TC-00478, TC-00480, both "In
progress / Awaiting result", wg-btr#611) assume a digest can be produced on
demand, and nothing in a run can do that now.

**Coverage impact:** both cases are written to the intended behaviour and held
with a declarative `fixme` and `knownGap` in `email-digest.spec.ts`, so the
results sheet shows the reason. A target that set its delivery time a few
minutes into a run could run them; the suite does not.

### `DISC-001` — the discussions post list is not a valid ARIA list

**Where:** `frontend-app-discussions`, the post list, `main`.

**What happens:** the list is `<div role="list">` whose rows are `<a
role="option">`, so axe reports `aria-required-children` (a list with no list
items) and `aria-required-parent` (options outside a listbox), both critical.

**Coverage impact:** open, no `fixme`. Both rules are baselined for the
discussions scans only (`DISCUSSIONS_A11Y_BASELINE`); TC-00030 and TC-00311
pass.

### `DISC-002` — deleting a thread that no longer exists answers 500

**Where:** `DELETE /api/discussion/v1/threads/<id>/` with `openedx-forum` (MySQL
backend), `main`.

**What happens:** once a thread is deleted, a second `DELETE` of it raises
`forum.utils.ForumV2RequestError: Thread does not exist with Id: <id>` (from
`get_thread` → `validate_object`), which the LMS answers as a bare **500**. A
404 is the expected answer for a resource that is not there.

**Root cause (2026-10-13):** the platform, not the forum. `_get_thread_and_context`
(`lms/djangoapps/discussion/rest_api/api.py`) maps a missing thread to
`ThreadNotFoundError` (404) only on `CommentClientRequestError`, the old HTTP
comments-service client's error; the comment client now calls the forum's
Python API, which raises `ForumV2RequestError`, so it escapes. The module has
four such `except` clauses.

**Coverage impact:** filed as
[openedx-platform#39225](https://github.com/openedx/openedx-platform/issues/39225)
(tracked here as [#128](https://github.com/openedx/end-to-end-tests/issues/128)), no `fixme`. `deleteThread` is not idempotent and
says so; specs delete each thread exactly once, and TC-00029, whose last step deletes
its own post through the UI, has no teardown delete.

## Epic 14 — LMS learner completion findings (2026-09-23)

### `BASE-003` — the shell header's narrow-layout menu toggle has no accessible name

**Where:** `frontend-base` shell header, narrow layout (768 px and below),
catalog MFE home on a Tutor `main` install.

**What happens:** the toggle that opens the narrow layout's menu is
`<button type="button" class="btn btn-outline"></button>`: no text, no
`aria-label`, and its icon carries no title. axe reports `button-name`
(critical, WCAG 4.1.2). A screen reader announces an unnamed button as the
first control of the page.

**Coverage impact:** open, no `fixme`. `button-name` is baselined for the
landing and course About scans only (`SHELL_CHROME_A11Y_BASELINE` in
`tests/lms/chrome/helpers.ts`).

### `BASE-005` — the shell header's narrow-layout menu is empty for a signed-out visitor

**Where:** `frontend-base` shell header on the catalog MFE home, signed out, at
768 px and below. Tutor `main`.

**What happens:** below the header's `maxWidth: 768` breakpoint the wide layout
(the "Explore courses" link, Login and Sign Up) is hidden and the narrow layout
shows the menu toggle, the logo, Login and Sign Up. Opening the toggle renders
its focus-locked panel with an empty `<div class="flex-column nav"></div>`: the
primary links are not moved into it, so "Explore courses" — the only route from
the landing page to the catalog for a visitor who has not searched — cannot be
reached at phone or tablet width.

**Cause (2026-10-16), filed as** [frontend-base#322](https://github.com/openedx/frontend-base/issues/322)
(tracked here as [#151](https://github.com/openedx/end-to-end-tests/issues/151)): broader than "signed out". The wide layout renders
the `header.primaryLinks.v1` slot, the narrow menu a separate
`header.mobileMenuLinks.v1` slot that no app in the `openedx` org fills; since
frontend-base#316 (2026-09-22) it holds only the language selector, so it is no
longer empty, but every app's primary links (the catalog's signed-out "Explore
courses" and signed-in Courses/Programs/Discover, learner-dashboard's) are
missing below 768 px.

**Coverage impact:** filed. TC-00061 (public-site responsiveness) runs at phone,
tablet and desktop widths; its phone and tablet tests are marked `test.fail` by
the `publicChrome` fixture wherever the shell renders the header
(`KNOWN_CHROME_DEFECTS` in `src/steps/chrome.ts`). The marker is keyed to the
rendered generation and the width, not to a release, so it stops applying
wherever the page moves to a header without the defect.

### `CATALOG-001` — the catalog's refine filters camel-case facet values

**Where:** `frontend-app-catalog`, the catalog page's "Refine your search"
filters, Tutor `main`.

**What happens:** the facet values the search API answers under `aggs`
(`org: {"E2E": …, "E2EAUTHZMUCNHJIJO0": …}`) reach the page camel-cased, the
way the MFE's API layer converts object keys: the organization `E2E` is offered
as a checkbox with `value="e2E"` and the label "E2e", and `E2EAUTHZMUCNHJIJO0`
as `e2Eauthzmucnhjijo0`. The filter still works on the local Meilisearch
backend, which matched the mangled value, but the labels misname every
organization whose code is not already camel case, and a case-sensitive search
backend would find nothing.

**Cause (2026-10-16), filed as** [frontend-app-catalog#171](https://github.com/openedx/frontend-app-catalog/issues/171)
(tracked here as [#153](https://github.com/openedx/end-to-end-tests/issues/153)): `src/data/course-list-search/api.ts` returns
`camelCaseObject(data)` for the whole search response, and `aggs.*.terms` keys
are facet values, not field names.

**Coverage impact:** filed, no `fixme`. TC-00017 asserts that every course
shown under an organization filter belongs to it, comparing organization codes
case-insensitively, so the case passes on the mangled values.

### `LEARN-002` — the learning header renders its Help link as `href="null"` when no support URL is configured

**Where:** `frontend-component-header`'s learning header (`LearningHeaderHelpLink`),
on the learning MFE's course home and in-course pages, Tutor `main` (the
learning MFE is still on the legacy header there).

**What happens:** the header renders `<a class="text-gray-700" href="null">`
whenever `SUPPORT_URL` is absent from the MFE config — which is the default,
since neither the platform nor Tutor sets it for the learning MFE. Following it
navigates to a relative `null` path. The header should leave the link out when
there is nowhere to send it, as the shell's Help widget does. This is the
"Help link does not redirect" half of wg-build-test-release#579 (TC-00021).

**Cause (2026-10-16), filed as** [frontend-component-header#685](https://github.com/openedx/frontend-component-header/issues/685)
(tracked here as [#152](https://github.com/openedx/end-to-end-tests/issues/152)): `LearningHeaderHelpLink.jsx` builds the href as
`` `${getConfig().SUPPORT_URL}` ``, so an unset value becomes `"null"` and the
link always renders; unchanged since #545 (2024-10). A 2022 fix (#276) was
closed unmerged.

**Coverage impact:** filed. The Help-link tests of TC-00020, TC-00021 and TC-00023
are split. "is absent without `SUPPORT_URL`" runs where `no-support-url` holds,
which is the stock default and so on by default. "points at `SUPPORT_URL`" runs
where a target declares `support-url`: in CI, that is the `extended` profile,
which sets one. The absent test is marked `test.fail` by `chromeCase` wherever
the learning header renders (`KNOWN_CHROME_DEFECTS` in `src/steps/chrome.ts`);
on the dashboard, which the shell renders on `main`, it passes. With a
`SUPPORT_URL` set, every header generation offers the right link on both
`main` and `verawood` (CI run 36124418941, 2026-09-25), so the defect is only
the unset case.

### `BASE-004` — logo sizes differ between pages rendered by different frontend generations

**Where:** Tutor `main`, where the catalog and the learner dashboard are
frontend-base shell apps and the learning MFE still uses the legacy header and
footer.

**What happens (measured):** the header logo is 32 px tall on the landing page
and the dashboard (the shell's `max-height: 2rem`) and 28 px on the course home
and in-course pages (the legacy header's `height: 1.75rem`). The footers
differ as well: the shell's "Powered by Open edX" logo is 48 px and the legacy
footer's 45 px, and only the shell footer carries the site logo. TC-00060 asks
for one logo size across these four pages. On `verawood` every page is legacy
chrome, where wg-build-test-release#584 reports a position difference but not a
size difference.

**Coverage impact:** open. TC-00060 reads the logo heights on all four pages and
is marked `test.fail` by `chromeCase` whenever the pages it read mix the shell
with a legacy header. Where every page is legacy (verawood, whose legacy and
learning headers agree) the case runs unmarked and passes. The marker therefore
lifts itself once the learning MFE moves to the shell.

### `FP-001` — frontend-platform MFEs never set `<html lang>` to the learner's language

**Where:** every MFE built on `@edx/frontend-platform`: on Tutor `main`,
Account Settings and the learner profile (and the learning MFE); on
`verawood`, every MFE. Measured on the local `main` sandbox, and on verawood CI
through TC-00066's dashboard reading.

**What happens (measured):** after a learner switches the site language to
Arabic, the LMS serves Arabic (`Content-Language: ar`) and the
frontend-base shell's dashboard renders `<html lang="ar">`. The Account
Settings and profile pages render `<html dir="rtl" lang="en-us">`: the text
and the direction follow the choice, but the declared language stays the
`lang` the MFE's `index.html` was built with. frontend-platform's `handleRtl()`
(`src/i18n/lib.js`) sets `dir` from the locale and nothing in the package sets
`lang`. Screen readers therefore read Arabic text with English pronunciation
rules, and axe cannot flag it because the attribute is present and valid (WCAG
3.1.1 Language of Page).

**Coverage impact:** open. TC-00066's "every page served after the switch
declares the language" test reads `<html lang>` on the dashboard, Account
Settings and the profile. `chromeCase` marks it `test.fail` whenever one of
them is rendered by a legacy header (`KNOWN_CHROME_DEFECTS` in
`src/steps/chrome.ts`), so the marker lifts itself once those apps move to the
frontend-base shell. The Account Settings switch case itself asserts the served
language through `Content-Language` and passes on every release.

### `LMS-001` — the course Bookmarks page's breadcrumb link is distinguished by colour only

**Where:** the LMS-rendered course Bookmarks page (`/courses/<key>/bookmarks/`),
which the learning MFE's course-home Bookmarks tool links to. Measured on the
local Tutor `main` sandbox, whose legacy LMS pages still serve the `indigo`
theme's assets; a default-theme reading on CI is owed.

**What happens:** axe reports `link-in-text-block` (serious, WCAG 1.4.1) on the
page's `<a href=".../learning/course/<key>/home">Course</a>` breadcrumb: it
sits in running text and differs from it only by colour.

**Coverage impact:** open, no `fixme`. The rule is baselined on the
`course-bookmarks` scan only; TC-00036 passes.

### `LEARN-003` — the course tabs make the courseware page wider than a phone screen

**Where:** `frontend-app-learning`, the course tabs strip
(`nav.nav-underline-tabs` in `#courseTabsNavigation`) on the course home and
the unit pages, 375 px wide. Tutor `main`.

**What happens:** at phone width the tabs strip keeps several tabs inline
instead of folding them into its overflow menu, and measures 477 px. The page
then scrolls sideways (`scrollWidth` 489 against a 375 px viewport). With
mobile emulation the browser lays the page out 489 px wide to fit it, and the
opened outline tray's heading is then hit-tested over its own collapse
button, so a tap on the button does not reach it under Playwright.

**Coverage impact:** open. TC-00056's "fits the unit to the screen" test is
marked an expected failure at phone width (`test.fail` with the reason).
`UnitPage.collapseSidebar` falls back to invoking the button's click handler
when a real click cannot land, with a comment naming this finding, so the
tray's open → collapse → navigate behaviour stays covered at phone width.

### `LEARN-004` — no in-context discussions sidebar once Learning is a frontend app

**Where:** Tutor `main` since `overhangio/tutor-mfe` `1f7b3dc`
([#386](https://github.com/overhangio/tutor-mfe/pull/386), "ship the Learning
app as a frontend app", merged 2026-12-01): `@openedx/frontend-app-learning`
1.0.0-alpha.1 in the frontend-base site, beside the legacy Discussions MFE.
`verawood` is unaffected.

**What happens:** a unit whose discussion topic is enabled in context shows no
discussions trigger above the unit and no panel beside it. The Discussion tab
and the Discussions MFE itself still work.

**Cause (read from the published package):** the learning app offers the
sidebar only when the site provides a route for the role
`org.openedx.frontend.role.discussionsSidebar`
(`widgets/DiscussionsSidebar/urls.js`: no route, no widget). tutor-mfe
registers an external route for `org.openedx.frontend.role.discussions` only.
The #386 description says the sidebar role was left out on purpose: the legacy
Discussions MFE has no chromeless route to point it at, and the learning app's
sidebar README says pointing the role at the legacy MFE embeds the whole
Discussions page. So no site setting restores the sidebar. It returns when
Discussions ships as a frontend app
([tutor-mfe#387](https://github.com/overhangio/tutor-mfe/pull/387), a draft
that waits on
[frontend-app-discussions#890](https://github.com/openedx/frontend-app-discussions/pull/890)).

**Coverage impact:** open, not filed. Measured in CI on `main` (runs
46720856827 and 46744672739, 2026-12-01): TC-00053 ("opening one sidebar
closes the other") and TC-00029 ("a learner posts, responds, edits and deletes
from the unit sidebar") fail on all three attempts waiting for
`.sidebar-trigger-btn`. Both are marked expected failures where the unit page
renders in the shell (`discussionsSidebarDefect` in `src/steps/discussions.ts`,
keyed to the rendered header, not to a release), so they still pass on
`verawood` and pass unexpectedly on `main` the day the sidebar is back.

### `EXAM-001` — special-exams 5.0.0 ships CommonJS, so the learning MFE bundles two React Query copies and crashes

**Where:** `openedx/frontend-lib-special-exams` 5.0.0 (`f6ba3d0`), as
`openedx/frontend-app-learning` `master` (`732a040`) consumes it since #2168
(merged 2026-10-15). Tutor `main`, scheduled CI run 38878211476,
[attempt 1](https://github.com/openedx/end-to-end-tests/actions/runs/38878211476/attempts/1)
(2026-10-16). `verawood` is unaffected: `release/verawood` pins
special-exams `^4.0.0`.

**What happens:** every learning-MFE page (course home, courseware, progress,
dates) renders its error page ("An unexpected error occurred") and logs
`Error: No QueryClient set, use QueryClientProvider to set one` from
`useActiveAttemptQuery`. The learning app does mount a `QueryClientProvider`;
the hook reads a different React Query context.

**Cause (measured):** special-exams compiles with `tsc` under
`"module": "CommonJS"` (`tsconfig.json`), so `dist/` calls
`require("@tanstack/react-query")`, although its `exports` map declares only an
`import` condition. React Query's own `exports` map sends `require` to
`build/modern/index.cjs` and `import` to `build/modern/index.js`. npm installs
one copy (5.104.2, deduped), but a production webpack build of the learning MFE
includes both: 45 React Query modules (22 `.js`, 23 `.cjs`), among them both
`QueryClientProvider.js` and `QueryClientProvider.cjs`. The webpack stats show
`index.js` imported by the app's `src/` and `index.cjs` by
`@edx/frontend-lib-special-exams/dist` — two module instances, two contexts.

**Suggested fix:** build special-exams as ES modules (`"module": "ESNext"` or
`"ES2020"` in the build tsconfig), matching its `import`-only `exports`. A
consumer-side workaround is a webpack `resolve.alias` pinning
`@tanstack/react-query` to one entry point.

**Coverage impact:** filed as
[frontend-lib-special-exams#178](https://github.com/openedx/frontend-lib-special-exams/issues/178)
(tracked here as [#148](https://github.com/openedx/end-to-end-tests/issues/148)),
confirmed on the local `main` sandbox; no `fixme`. On `main` 59 learning-facing tests failed
on the error page, and the four `advanced-modules.spec.ts` cases failed on
retry ("… offered before it is listed") because the crashed first attempt had
already added the module. Nothing was skipped: the failures were the regression.

**Resolution (2026-10-16): fixed upstream in special-exams 5.0.1.**
[frontend-lib-special-exams#179](https://github.com/openedx/frontend-lib-special-exams/pull/179)
removed the `"module": "CommonJS"` override, and `frontend-app-learning` `master`
now locks 5.0.1. The re-run of the same scheduled run
([attempt 2](https://github.com/openedx/end-to-end-tests/actions/runs/38878211476/attempts/2))
is green.

### `NOTES-001` — HTML components cannot be annotated: the extracted HTML block has no notes support

**Where:** `openedx/edx-platform` (`xmodule/html_block.py`) with
`xblocks-contrib` 1.0.6, on `master` and `release/verawood.1`, where
`USE_EXTRACTED_HTML_BLOCK` defaults to `True`. Measured on the local Tutor
`main` sandbox with the notes plugin running and `ENABLE_EDXNOTES` on.

**What happens:** the platform makes components annotatable with its
`@edxnotes` decorator, which wraps `get_html` in the `edx-notes-wrapper` the
annotator attaches to. The decorator is applied to the built-in HTML block
(`_BuiltInHtmlBlock`) only. With the extracted-block setting on — the default —
HTML components are `xblocks_contrib.html.HtmlBlock`, which carries no notes
support, so a unit renders the notes tool's show/hide control and loads its
scripts but no component is wrapped. There is no text a learner can select to
take a note on, and the Notes page stays empty.

**Coverage impact:** filed as
[openedx-platform#39223](https://github.com/openedx/openedx-platform/issues/39223)
(tracked here as [#123](https://github.com/openedx/end-to-end-tests/issues/123)); an earlier fix,
[openedx-platform#38014](https://github.com/openedx/openedx-platform/pull/38014),
was closed unmerged. TC-00038 is split: the Notes tab, the "Show Notes"
switch and the visibility round trip pass; "takes a note on a unit's text and
lists it on the Notes page" is written to the intended behaviour and marked
`test.fail`. The marker is unconditional: an install with
`USE_EXTRACTED_HTML_BLOCK` off annotates the built-in HTML block, and the test
then reports an unexpected pass there.

### `PROF-003` — the profile offers no country to choose

**Where:** `frontend-app-profile`, "Add country" on the profile page, Tutor
`main`. Reported for `verawood` as wg-build-test-release#575 (TC-00068).

**What happens (measured):** the country select opens with a single empty
option. The profile MFE builds its country list from the registration form
description (`GET /user_api/v1/account/registration/`), and under the
platform's default `REGISTRATION_EXTRA_FIELDS` that form has no `country`
field at all — it lists `year_of_birth` and `level_of_education`, but no
country — so there is nothing to choose. A learner cannot add a location from
the profile page.

**Coverage impact:** open. TC-00068's "adds a location from the profile" test
is marked `test.fail` with `issue(wg#575)`. Its sibling, "shares the location
with other learners only while it is visible to them", sets the country
through the accounts API and passes. The marker is unconditional: an install
whose `REGISTRATION_EXTRA_FIELDS` includes `country` offers a list, and the test
then reports an unexpected pass there.

### `PROF-004` — the profile's icon buttons have no accessible name at phone width

**Where:** `frontend-app-profile`, profile page at 375 px, Tutor `main`.

**What happens:** axe reports `button-name` (critical) on the photo menu's icon
button (`pgn__dropdown-toggle-iconbutton`) and on each filled section's edit
button (`p-1.5 btn btn-link btn-sm`), which carry only an icon. At desktop width
the scan passes.

**Coverage impact:** open, no `fixme`. `button-name` is baselined on the profile
scans only (`PROFILE_A11Y_BASELINE`).

### `CERT-002` — the certificate web view answers 500 on an install with no marketing site (a regression on `master`)

**Where:** `openedx/edx-platform`, `/certificates/<uuid>` (`render_cert_by_uuid`
→ `certificates/valid.html`), `master`. Measured on the local Tutor `main`
sandbox, whose `MKTG_URLS` is empty (the default).

**What happens:** `valid.html` includes `certificates/_about-edx.html`, which
renders `${company_about_url}` unconditionally. The view's context only defines
it from `get_certificate_footer_context()`, and that adds `company_about_url` only
when the marketing About link is not empty (`branding_api.get_about_url()`),
while the `CertificateHtmlViewConfiguration` that could supply it ships
disabled. So on a default install the template raises `NameError: Undefined`
and the learner's "View my certificate" link answers **500**. The certificate
itself is issued, listed and linked correctly.

**Why only `master`:** the template and the view are unchanged since verawood.
What changed is `marketing_link()` (`common/djangoapps/edxmako/shortcuts.py`):
on `release/verawood` an install without a marketing site
(`ENABLE_MKTG_SITE` off) falls back to the LMS's own page through
`MKTG_URL_LINK_MAP` (`ABOUT` → `about`), so `get_about_url()` is set and the
footer context defines `company_about_url`. `master` dropped that fallback —
an unconfigured link is now `'#'` and `is_marketing_link_set('ABOUT')` is
false — so the name is never defined. Verawood CI renders the certificate.

**Coverage impact:** filed as
[openedx-platform#39222](https://github.com/openedx/openedx-platform/issues/39222)
(tracked here as [#122](https://github.com/openedx/end-to-end-tests/issues/122)); the fallback went in
[openedx-platform#38720](https://github.com/openedx/openedx-platform/pull/38720).
TC-00033 is split: "links View my certificate to the
issued certificate" passes everywhere; "renders the certificate for the learner
and the course" is gated on the `certificate-web-view` capability, declared for
every release but `main` (like `rbac-error-view-action` for `RBAC-008`), so it
passes on verawood and the regression shows on `main` as the undeclared
capability.

### `PROF-002` — the profile has no certificate-visibility control

**Where:** `frontend-app-profile` (`master` and `release/verawood`, identical
source). Reported as wg-build-test-release#582 (TC-00067).

**What happens:** the profile's Certificates section says the learner's
certificates are "only visible to you" and renders the learner's certificates,
but offers no "Everyone on {site}" / "Just me" control. The preference that
decides it, `visibility.course_certificates`, is written only by the page's
load-time bulk visibility update. The platform does honour it: another learner
reads the certificates while it is `all_users` and is refused (403) while it is
`private`.

**Coverage impact:** open. TC-00067's "shows the certificate to other learners
only while it is visible to everyone" sets the preference through the API and
passes; "sets certificate visibility from the profile page" is a declarative
`fixme` with `knownGap` and `issue(wg#582)`.

### `FOOTER-001` — the legacy footer has no legal or copyright line

**Where:** `frontend-component-footer` (every MFE on `verawood`; the learning,
profile and account MFEs on `main`).

**What happens:** the footer renders one image link to the LMS home, `<img
src={logo || config.LOGO_TRADEMARK_URL}>`, and Tutor sets `LOGO_TRADEMARK_URL`
to the site's `logo.png`, so that image is the site logo, not the "Powered by
Open edX" logo. The frontend-base shell's footer renders "© {year}
{siteName}.", a trademark line and the Powered by Open edX logo; the legacy one
renders none of them. This is why TC-00064 ("the copyright is mentioned") is
Failed on `verawood` in the manual run.

**Coverage impact:** open, no `fixme`. TC-00063 (the Powered by Open edX logo)
and TC-00064 (the legal line) are tagged `@frontend-base`, the only footer that
renders either, so neither runs on `verawood`. Without the tag TC-00063 passed
there off the site logo, since `poweredByLink` is the footer's last image
link.

### `DEMO-003` — the demo course shows no effort estimates

**Where:** the platform's `openedx/features/effort_estimation` transformer and
edx-val, on any install without the video upload pipeline; seen first on the
demo course.

**What happens:** the platform estimates a course's effort only when every
video in it has a duration in edx-val; one video without one disables the
estimates for the **whole course** (`MissingEstimationData`). The demo course's
YouTube videos have no edx-val duration, so the outline API reports
`effort_time: null` for all 17 subsections and the course home shows none.
Suite-authored HTML5 videos have none either.

**Root cause (2026-10-13):** not the demo course's data. The transformer reads
durations through `edxval.api.get_videos_for_course()`, which only returns
videos linked to the course (`CourseVideo`), and edx-val never links an
`external` video: `import_from_xml` marks a `<video_asset>` with no
`<encoded_video>` profiles `external` with no courses even when it carries a
duration, and Studio's `create_external_video` makes YouTube/URL videos
`external` with duration 0. So no YouTube or HTML5-URL video can ever supply a
duration, and **any** course with one gets no estimates. On the local sandbox
all 18 edx-val rows are `external`, duration 0.0, linked to no course. Giving
the demo course durations would not help. The all-or-nothing rule is
deliberate (the transformer's docstring); the upstream issue asks whether
excluding external videos is too.

**Coverage impact:** filed as
[openedx-platform#39224](https://github.com/openedx/openedx-platform/issues/39224)
(tracked here as [#124](https://github.com/openedx/end-to-end-tests/issues/124)), no `fixme`. TC-00027 runs on `videoFreeCourse`, a
worker course that never holds a video, where a 530-word text unit is estimated
at two minutes.

## Epic 15 — Studio content long tail findings (2026-09-24)

### `XBLOCK-001` — the recommender loads its scripts from public CDNs

**Where:** `recommender-xblock` 5.1.0 (an edx-platform requirement on `master`;
5.0.0 on `verawood`), `RecommenderXBlock.student_view`
(`src/recommender/recommender.py:995-997`).

**What happens:** the learner view adds jQuery UI from `ajax.googleapis.com`
and intro.js from `cdnjs.cloudflare.com` rather than from the platform's own
static files, and opens an intro tour on first view. An install that is
air-gapped, or whose Content Security Policy allows only its own origins,
cannot run the block for learners, and every install sends its learners to
two third parties.

**Filed (2026-10-16)** as [RecommenderXBlock#153](https://github.com/openedx/RecommenderXBlock/issues/153)
(tracked here as [#154](https://github.com/openedx/end-to-end-tests/issues/154)). Re-checked on `master`: `studio_view` loads the
same jQuery UI from the CDN (line 1031). The block's own scripts and templates
make no jQuery UI calls — the only third-party call is `introJs().start()` — so
jQuery UI 1.10.4's published XSS advisories (CVE-2016-7103,
CVE-2021-41182/41183/41184) are not reachable through the recommender itself;
the issue asks to drop jQuery UI and bundle a current intro.js.

**Coverage impact:** filed, no `fixme`. TC-00131 lists the module, adds it from
the Advanced tile and asserts its server-rendered markup in the Studio preview,
never in the learner's courseware, so the suite never depends on the CDNs.

### `COMMS-001` — the bulk e-mail editor's TinyMCE markup fails two ARIA rules

**Where:** `frontend-app-communications` (`master`), the bulk e-mail form's
message editor, which is TinyMCE.

**What happens:** axe reports two violations on the form, both inside the
editor:
- critical `aria-allowed-attr`: the status bar's element-path item is a
  `div[role="button"]` carrying `aria-level`;
- serious `aria-prohibited-attr`: the editable `body#tinymce` carries an
  `aria-label` ("Rich Text Area…") that its role does not permit.

**Coverage impact:** open, no `fixme`. TC-00540's scan of the form baselines
both rules there only (`COMMUNICATIONS_A11Y_BASELINE`); the send itself is
asserted through the mail.

### `INSTR-009` — deleting a special-exam allowance does nothing

**Where:** `frontend-app-instructor-dashboard` (`DeleteAllowanceModal.tsx`; the
same in v1.2.0, v2.0.0-alpha.5 and `master`) against the platform's v2
`DELETE …/special_exams/<exam>/allowance`.

**What happens:** the Delete confirmation sends the learner's numeric user id
(`user_ids: [10219]`). The server resolves each identifier as a username or
e-mail, finds none, and answers **200** with
`results: [{identifier: 10219, success: false, error: "User not found"}]`. The
MFE treats the 200 as done, and the allowance stays, both in the API's list and
in the table after a reload. Measured on local `main` (2026-09-24).

**Cause (2026-10-13):** split across two repos. The platform's own API spec
(`ExamAllowanceDeleteRequest.user_ids`) allows *"usernames, emails, or numeric
user IDs"*, but the view resolves each entry with
`get_user_by_username_or_email(str(...))`, so the MFE's numeric id is never
found; the MFE then ignores the 200's per-row `results` and closes as if done.

**Coverage impact:** filed as [openedx-platform#39228](https://github.com/openedx/openedx-platform/issues/39228) (server) and
[frontend-app-instructor-dashboard#258](https://github.com/openedx/frontend-app-instructor-dashboard/issues/258) (MFE), tracked here as [#135](https://github.com/openedx/end-to-end-tests/issues/135). TC-00541's add and
edit test passes; its delete test is a `test.fail` that lifts itself when either
fix lands.

### `XBLOCK-002` — on `verawood` the recommender's Studio editor forgets its settings

**Where:** `recommender-xblock` 5.0.0, pinned by `release/verawood.1`. Fixed in
5.1.0 (RecommenderXBlock#137, "render current config in studio template and
prevent auto-save crash"), which `master` pins.

**What happens:** the recommender's Studio editor is a static template that
always selects its defaults (five entries per page, and so on). An author's
"Set configurations" is posted (`set_client_configuration`, 200), but reopening
the editor shows the defaults again, so the change looks lost. This is the
sheet's note on TC-00132, "can't change settings". 5.1.0 renders the saved
configuration. Measured in CI (2026-09-24): `main` passes, `verawood` reopens on
`5`.

**Coverage impact:** fixed on `main`; already reported as
[RecommenderXBlock#135](https://github.com/openedx/RecommenderXBlock/issues/135)
(tracked here as [#125](https://github.com/openedx/end-to-end-tests/issues/125)). `release/verawood` still pins 5.0.0 as of
2026-10-13. TC-00132 is gated on the
`recommender-studio-settings` capability, declared for `main` only, so the
`verawood` gap is an undeclared capability. A `verawood.2` that picks up 5.1.0
can declare it.

## Epic 16 — Aspects findings (2026-09-29)

### `PLAT-011` — a numerical problem's preview renders an unlabelled image to assistive technology

**Where:** Studio's unit page, in the preview of a numerical-input problem
(capa's MathJax rendering), on `main` and `verawood`.

**What happens:** the problem preview contains a MathJax-rendered empty math
element, `<svg class="mjx-svg-math" role="img" data-semantic-type="empty" …>`,
with no title or label. axe (WCAG 2.2 AA) reports it as `svg-img-alt`
(serious): an `svg` with an image role must have alternative text. An empty
expression should be hidden from assistive technology (`aria-hidden`) or not
rendered at all.

Found in CI (run 37370447154, 2026-10-06) by the unit-page Analytics scan of
TC-00315 on both releases, on every attempt. Locally it did not show, most
likely because MathJax had not rendered by the time of the scan.

**Coverage impact:** open, no `fixme`. The in-context Analytics scans now cover
only their panel (`include` the sidebar), since the unit page's component
previews are not that case's surface. No other scan reaches a problem preview
yet; one that does will meet this rule.

### `ASPECTS-SEC-001` — any signed-in user could get a Superset guest token

**Where:** `platform-plugin-aspects` ≥ 0.7.0 (every Aspects release back to
Redwood): the LMS views that serve the Reports tab's dashboards
(`superset_instructor_dashboard`), a course's Superset guest token
(`superset_guest_token`) and Studio's in-context dashboard
(`superset_in_context_dashboard`).

**What happened:** each view's permission was
`IsStaffOrReadOnly | IsCourseStaffInstructor`. When the views became GETs (2024),
`IsStaffOrReadOnly` began admitting every authenticated user, so any signed-in
account, enrolled or not, could get a guest token for any course's dashboards,
including the Individual Learner dashboard's PII where it is on. Found while
building Epic 16, and reported privately through the Open edX security process.

**Status:** fixed and disclosed as
[GHSA-hm6j-7x8q-5hqw](https://github.com/openedx/platform-plugin-aspects/security/advisories/GHSA-hm6j-7x8q-5hqw)
(2026-10-02). The views now admit global staff and the course's staff only
(`IsAdminUser | IsCourseStaffInstructor`). Patched in `platform-plugin-aspects`
2.0.1 (tutor-contrib-aspects 5.1.0) and the tags `open-release/redwood.3.1`,
`open-release/sumac.3.1`, `release/teak.3.1`, `release/ulmo.1.1` and
`release/verawood.1.1`; the advisory links install instructions for Redwood
through Verawood. The same fix makes the Superset XBlock's JSON handler, which
could hand a learner a guest token too, refuse anyone but the course's staff.

**Coverage:** TC-00552 has a case that asks all three views as an enrolled
learner and as an account with no enrollment, and expects 403 from each. A
target on a vulnerable release fails it.

### `ASPECTS-001` — the Reports tab and the in-context Analytics controls can only be told apart by classes, labels or position

**Where:** `frontend-app-aspects` (the instructor dashboard's Reports tab, as
tutor-contrib-aspects 5.0.0 installs it) and `frontend-plugin-aspects` 3.0.1
(Studio's in-context Analytics page and card buttons).

**What happens:** the Reports tab has no structure that identifies its parts
(no landmark, list or labelled region), and its heading, link text and
dashboard names are translated. The in-context plugin
marks its sidebar (`sidebar`, `sidebar-title`, through the authoring sidebar it
plugs into), but not its element lists, its "Show more" toggle, its empty state
or the outline cards' Analytics button.

**Coverage impact:** open. The suite anchors on the Reports tab's own classes
(`aspects-wrapper`, `aspects-superset-link`) and on the dashboard uuids the
platform hands out, and in Studio on the sidebar's test ids plus Paragon's
button classes. The card button is the card header's one medium icon
button that is neither Rename nor the menu. Any restyle breaks these. Upstream ask (structural, not test ids): the
dashboard links as a list in a labelled region, the element lists as lists, the
"Show more" toggle with `aria-controls` pointing at the list it expands, and the
card button carrying an attribute naming what it opens (the `INSTR-001`
pattern).

### `ASPECTS-005` — Course Comparison's Run Metrics "More details" link files the organization under the Course Run filter

**Where:** the Course Comparison dashboard's Run Metrics tab (tutor-contrib-aspects
5.0.0 assets), in Superset 6.1.0.

**What happens:** each row's "More details" link opens the Course Dashboard with a
`native_filters` state that names `NATIVE_FILTER-w863AfFgi` twice: once carrying
the organization and once the course run. So the organization is filed under
the Course Run filter's id. The
area is the one `openedx/wg-build-test-release#607` fixed, and this looks like
a leftover of it. Measured on local `main` (2026-09-27).

**Coverage impact:** open, no `fixme`. TC-00559 asserts that the link leads to
the Course Dashboard with filter values naming the test's course and run, so it
would catch a regression in the link itself, not this malformation.

### `ASPECTS-006` — with Vector, a watched video never shows in Aspects' video charts

**Where:** `aspects-dbt` (as tutor-contrib-aspects 5.0.0 installs it), the
`fact_video_segments` model, built as a ClickHouse materialized view, and every
video chart downstream of it (`fact_video_engagement`, the Course Dashboard's
Videos tab, Course Comparison's video engagement).

**What happens:** `fact_video_segments_mv` pairs each `played` statement with
the next playback statement of the same learner and video, using window
functions over `openedx.video_playback_events`. A ClickHouse materialized view
runs on **each insert block**, and only sees that block's rows. Vector, the
default xAPI pipeline since Aspects v4, inserts into ClickHouse about once a
second. So a watch is counted only when its `played` statement and the `paused`
or `completed` that ends it land in the same insert. For any real watch longer
than a second or so, they essentially never do.

Measured on local `main` (2026-09-29, tutor-contrib-aspects 5.0.0, Vector),
twice, with a learner watching the suite's one-second HTML5 clip to the end.
Both times `initialized`, `played`, `completed` and `paused` reached
`openedx.video_playback_events` within 2 s.
- **First run:** the statements were split across inserts one second apart.
  Neither `fact_video_segments` nor `fact_video_engagement` gained a row for the
  course, and the Videos tab's charts stayed empty.
- **Second run:** they happened to share an insert, a segment row appeared, and
  the charts showed the watch.

Apart from these, the only course on that stack with segment rows is the demo
course, most likely from a bulk load.

**Coverage impact:** open. TC-00548 is written against the intended behaviour
(learners who viewed a video = 1, full views = 1, a watched segment). With a
one-second clip the outcome is a matter of timing, so a `test.fail` would pass
at random. It is a declaration-form `test.fixme` with a `knownGap` instead, to
lift once the marts pair statements across inserts. TC-00554's watched and
rewatched percentages depend on the same mart.

### `ASPECTS-A11Y-001` — Superset's dashboard pages fail serious axe rules

**Where:** Apache Superset 6.1.0, as `edunext/aspects-superset:5.0.0` serves
it, and 6.0.0, as `edunext/aspects-superset:4.0.0` does (Verawood's line).
Found on the Course Comparison dashboard, which Aspects' users reach from the
Reports tab's "View dashboards in Superset".

**What happens:** axe (WCAG 2.2 AA) reports serious rules:
- `html-has-lang`: the page's `<html>` carries no `lang`;
- `nested-interactive`: three chart-header controls nest one interactive
  element inside another;
- `dlitem` (6.0.0 only): two `<dt>`/`<dd>` elements outside a `<dl>`;
- `aria-prohibited-attr` (6.1.0, on some loads only): two nodes carry an ARIA
  attribute their role does not permit. Seen once on `main` in CI (run
  37370447154, TC-00549), passing on retry.

All are Superset's own markup, not Aspects' dashboards.

**Coverage impact:** open, no `fixme`. TC-00549's scan of the Superset page
baselines the rules (`SUPERSET_A11Y_BASELINE`, Superset-page scans only).
The Reports tab's own scan excludes the embed, so the Open edX surface keeps the
full gate.

### `ASPECTS-007` — a new course-level tag reaches Course Comparison only sometimes

**Where:** `aspects-dbt`'s `event_sink.dim_course_names` dictionary (as
tutor-contrib-aspects 5.0.0 installs it). Course Comparison's Course Info tag
list and its Tag filter read course tags from it, through
`reporting.dim_most_recent_course_tags`.

**What happens:** tagging a course makes platform-plugin-aspects dump the
course overview again, now with the tag. But the dump carries the same
`modified` as the previous one, because tagging does not change the course
overview. `dim_course_names` keeps, per course, the `course_overviews` row
whose `modified` is the latest (`max(modified)` joined back to the table). The
two rows tie, and the dictionary keeps either.

Measured on local `main` (2026-09-29): seven dumps of one new course, the last
with tags `[993]` and the same `modified` as the one before it. The dictionary
held `tags_str: []`, and six minutes on, the Tag filter still offered nothing.
On a second new course the tag showed within 10 s. Republishing the course
makes a newer `modified`, and the tag then shows reliably.

**Coverage impact:** open.
- TC-00556's filter case tags the course and then republishes it. That is a
  workaround, commented in the spec with this finding, so the Course Info tag
  list and the Tag filter are covered.
- A separate `fixme` holds the sheet's case as written: tag the course, and the
  tag shows without anything else.

### `ASPECTS-008` — "Clear all" leaves an Aspects dashboard unable to render

**Where:** the Aspects dashboards' native filters (tutor-contrib-aspects 5.0.0
assets), in Superset 6.1.0. Seen on the Individual Learner dashboard embedded in
the Reports tab.

**What happens:** each dashboard's Course Name filter is set to "Select first
filter value by default", which is how the dashboard scopes itself to the
course. The filter bar's "Clear all" empties that filter too. Superset then
shows "The following filters have the 'Select first filter value by default'
option checked and could not be loaded, which is preventing the dashboard from
rendering: Course Name", and the charts and tabs are gone until the page is
reloaded. The Individual Learner filters also cascade in a loop: Organization's
parent is Course Name, and Course Name's is Organization.

**Coverage impact:** open, no `fixme`. TC-00544 asks to clear the learner
filter, and the spec clears that one filter with its own control, which works.

### `ASPECTS-009` — on `main`, an outline card's Analytics button shows the whole course

**Where:** `frontend-plugin-aspects` 3.0.1 in `frontend-app-authoring` `master`
(checked at `b98d86b`, 2026-09-29).

**What happens:** the graded-subsection and unit cards' Analytics buttons call
the outline sidebar context's `setSelectedContainerState({currentId})` and open
the Analytics page. That page (`CourseOutlineAspectsPage`) decides what to show
from the context's `currentItemData`. `release/verawood`'s
`OutlineSidebarContext` still provides that field; `master`'s no longer does. So
on `main` the page always shows the course's view: the course's dashboard, no
subsection view, no unit list. Drilling into an element from the Analytics
page's own lists still works. Measured on local `main`: clicking a graded
subsection's button loads `superset_in_context_dashboard/<course key>` only,
with no request for the subsection.

**Coverage impact:** open, gated. TC-00314's check that the buttons are present
on the right cards is ungated. Its "a card opens that element's analytics" case
is tagged `@analytics-in-context-cards`, a capability declared where the plugin
and the authoring MFE agree (Verawood). So the regression shows as an
undeclared capability on `main` rather than as a permanently red case.

### `ASPECTS-010` — a problem answered soon after a publish shows with no name, for good

**Where:** `aspects-dbt`'s `dim_learner_last_response` model (as tutor-contrib-aspects
5.0.0 installs it), built as a ClickHouse materialized view, and the Course
Dashboard's "Problem Attempts and Results" table that reads it.

**What happens:** the view takes each problem's name from
`reporting.dim_course_blocks` **when a learner's response is inserted**. That
view is built on the `dim_course_block_names` dictionary, which refreshes at a
random point within 120 s. A response inserted before the refresh has picked up
the course's blocks gets an empty `display_name_with_location`, and a
materialized view never revisits a row. So the table shows that learner's
attempts on a problem with no name, however long you wait.

Measured on local `main` (2026-09-29): a course's blocks were dumped at
20:19:21–26, a learner answered its problem at 20:20:12, and the row was stored
with an empty name. The dictionary refreshed later, and the row stayed nameless.
The row's `problem_link` still carries the problem's URL, and its counts are
right.

**Coverage impact:** open, no `fixme`. TC-00547 finds its row by the problem's
usage key in `problem_link` rather than by its name, so it reads the counts
either way. Before that change, a run that answered inside the refresh window
failed, with "attempted at least one" at 1 and the problem's counts at 0.

### `ASPECTS-011` — on Superset 6.0.0, Course Comparison's video counts fail for course staff

**Where:** Apache Superset 6.0.0, as tutor-contrib-aspects 4.x (the Verawood
line) ships it, with Aspects' `watched_video_duration` dataset behind Course
Comparison's video-count charts.

**What happens:** for a user under row-level security (course staff), Superset
6.0.0 rewrites each filtered table into a subquery aliased with its
**qualified** name:
`` (SELECT * FROM reporting.dim_course_blocks WHERE course_key IN (…)) AS `reporting.dim_course_blocks` ``.
The dataset qualifies its columns with the bare table name
(`dim_course_blocks.org`), which no longer resolves. ClickHouse answers
`Code: 47 … Unknown expression or function identifier dim_course_blocks.org`,
and the chart shows an error. Superset 6.1.0 (tutor-contrib-aspects 5.0.0)
aliases the subquery under the table's own name, and with the same dataset SQL
and the same ClickHouse 25.8 the charts load.

Measured in CI: run 36720301819 (2026-09-30) had 34 such errors on `verawood`
and none on `main`. Run 36897236438 (2026-10-01) repeated it.

**Coverage impact:** open, gated. TC-00554's video-count case is tagged
`@analytics-staff-video-counts`, a capability declared where it works. Both CI
releases now run Superset 6.1 (tutor-contrib-aspects 6.x on `main`, 5.1+ on
`verawood`), so CI declares it everywhere; a target on the 4.x line leaves it
undeclared, and the case skips there rather than staying red.

### `BASE-006` — a site-language change from the shell's Account app can revert to the old language

**Where:** `@openedx/frontend-base`'s `updateSiteLanguage` (2.0.0-alpha), which
the Account app calls since it moved onto the shell on `main` (tutor-mfe
`5dbe9c0`), with the LMS's language middleware.

**What happens:** `updateSiteLanguage` sends two requests at once, both carrying
the old language cookie:
- `PATCH /api/user/v1/preferences/<user>` stores the new `pref-lang` and
  answers `Set-Cookie: openedx-language-preference=<new>`;
- `PATCH /lang_pref/update_language` sets the cookie to the new language in its
  view, but on the way out the LMS's language middleware re-sets it from the
  user's stored preference. If the first request has not committed yet, that is
  still the old language.

When the second response lands last, the browser keeps the old cookie, and the
next request carrying it copies it back into `pref-lang`. The learner chose a
language and stays on the old one. Measured in CI on `main` (run 37354172509,
2026-10-05): the preferences PATCH answered `…=ar`, `update_language` answered
`…=en` a moment later, and the preference read back `en`, on all three
attempts. Other runs pass, so it is a race.

**Coverage impact:** open. TC-00066's two Account Settings cases are held
(`fixme`) where the Account page renders in the frontend-base shell, through
`KNOWN_CHROME_DEFECTS` with the defect marked intermittent: an expected failure
would fail the run whenever the race goes the right way. The legacy Account app
(`verawood`) still runs them. A likely fix is to store the preference first and
switch the session after it.

### `BASE-007` — the shell header shows no primary links outside the learner dashboard

**Where:** `@openedx/frontend-base`'s shell header (2.0.0-alpha) with
`@openedx/frontend-app-learner-dashboard`'s header widgets, on every shell
page that is not the dashboard — the profile since it moved onto the shell on
`main` (tutor-mfe `ed13232`, merged 2026-10-06), the account page, the admin
console.

**What happens:** the shell's header has no primary links of its own: the
`primaryLinks` slot is filled by apps, and the learner dashboard contributes
"Courses", "Programs" and "Discover New" with `condition: { active:
[dashboardRole] }`, so they render only while the dashboard route is active
(`frontend-app-learner-dashboard` `3c2ccdc8`, "scope header slot widgets to
dashboard role"). The profile app contributes none. On the profile the header
is the logo, the notification bell, the account menu and the language menu;
the legacy `frontend-component-header` on the same page shows "Courses". The
shell's account menu has no Dashboard item either (`expectedUserMenu`), so the
logo (resolved to the dashboard role, `/learner-dashboard`) is the only header
route back to the dashboard. Measured in CI on `main` (run 37526119121,
2026-10-07): TC-00071 failed on all three attempts waiting for an
`a.nav-link` in the profile's header, the first run after tutor-mfe shipped
the Profile app in the site bundle.

**Coverage impact:** open, no `fixme`. TC-00071 ("Courses button in the top
menu is working") reads the header generation: the legacy header's first
primary link, the shell header's logo, each followed to the dashboard. The
shell branch also asserts the header offers no primary link, so the day
frontend-base or the dashboard app renders one site-wide the case fails and
this entry is revisited. The legacy profile (`verawood`) is unchanged.

### `ASPECTS-012` — a learner with two enrollment events is counted twice by the Performance Breakdown, and may keep the wrong status

**Where:** `aspects-dbt` (`v8.0.0`, as tutor-contrib-aspects 5.1 and 6.0
install it): `reporting.dim_most_recent_enrollment`, and the
`dim_student_status` view that Course Comparison's "Learner Performance
Breakdown" charts read through the `learner_performance_breakdown` dataset.

**What happens:**
- **Duplicate counting.** `dim_most_recent_enrollment` is a ReplacingMergeTree
  keyed on `(org, course_key, actor_id)`, and `dim_student_status` reads it
  without `FINAL`. Until ClickHouse merges the parts, a learner with more than one
  enrollment event (enroll then unenroll, unenroll then enroll again) has more
  than one row. The breakdown's metrics are `COUNT(actor_id)` (not distinct), so
  it counts that learner once per row, while Course Info and the enrollment
  counts, which read enrollment status another way, count them once.
- **The wrong status can win.** The table has no version column, so a merge
  keeps the last *inserted* row, not the latest by `emission_time`. Two events
  for one learner in one Vector insert (an unenroll and a re-enroll in the same
  second) leave either one as the learner's "most recent" status.

Measured on local `main` (2026-10-05): with the course author unenrolled and
re-enrolled through the instructor API in the same second, Course Info and the
enrollment counts read 1 while both Performance Breakdowns read 2, for the
whole three-minute wait. In CI (run 37000238764, `main`) the breakdowns read 4
enrollees and 2 active against 3 and 1 on the other four charts.

**Coverage impact:** open, no `fixme`. The suite's own fixture had triggered it,
by re-enrolling the course author so it would be counted (a workaround for the
author's Studio enrollment reaching Aspects at no fixed time); that is gone.
TC-00553 and TC-00545 now read their starting count once every chart agrees and
assert exactly one more after the learner enrolls, so no account they count has
two enrollment events.

## LTI 1.3 findings (2026-11-02 … 2026-11-19)

### `LTI-001` — course staff are launched with the platform-administrator role set

**Where:** `openedx/xblock-lti-consumer` from 11.1.0 (PR #645), still on 11.5.1
(`main`): `LtiConsumerXBlock._get_lti_1p3_user_role` (`lti_xblock.py:901-902`).

**What happens:** a user who holds only the course Staff role, and is not global
staff, launches an LTI 1.3 tool with the global-staff role set:
`system/person#Administrator`; `institution/person#Administrator`, `#Staff`,
`#Faculty` and `#Instructor`; `membership#Administrator` and `#Instructor`. The
role code treats the XBlock user service's `user_is_staff` as global staff,
but the LMS sets it from course access (`block_render.py`,
`has_access(user, 'staff', course_id)`), so the course mapping
(`staff` → `membership#Instructor`) is never reached. The roles claim goes to a
third-party tool, and tools commonly grant tool-wide administration on
`system/person#Administrator`. The roster service (NRPS) reports the same user
as `membership#Instructor`.

**Coverage impact:** `tests/lms/lti/launch.spec.ts` asserts the course mapping
in two tests under TC-00653. The one that checks course staff are
an instructor and not a learner passes. The one that checks they are not sent
the administrator roles is a `test.fail` with the issue; it will pass
unexpectedly once the fix ships, which is the signal to drop the marker.

### `LTI-002` — a tool cannot delete an AGS line item

**Where:** `openedx/xblock-lti-consumer` since the line-item service was added
(PR #92, 2020), still on 11.5.1 (`main`):
`LtiAgsPermissions.get_permission_scopes`
(`lti_1p3/extensions/rest_framework/permissions.py:74`).

**What happens:** the permission allows the `lineitem` scope for the actions
`create`, `update`, `partial_update` and `delete`, but a DRF viewset calls its
DELETE action `destroy`. No scope is ever allowed for it, so every
`DELETE …/lti-ags/<id>` answers 403, whatever the token holds, and the line item
stays listed. Creating, listing and scoring line items work.

**Coverage impact:** TC-00656's step 4 cannot pass. `tests/lms/lti/ags.spec.ts`
covers creating a line item and grading to it in a passing test, and the delete
in a separate `test.fail` with the issue.

### `LTI-003` — a stored LTI 1.3 configuration with the default redirect URIs cannot launch

**Where:** `open-craft/openedx-ltistore` 1.1.4 with `openedx/xblock-lti-consumer`
11.5.1 (`main`, 2026-11-19).

**What happens:** LTI Store keeps "LTI 1.3 Redirect URIs" in a `TextField`
whose default is an empty list, so the admin form starts it as `[]` and saves
the text `"[]"`. Its filter pipeline hands configurations over with
`model_to_dict`, so xblock-lti-consumer receives that text, not a list.
`choose_lti_1p3_redirect_uris` falls back to the launch and deep-linking URLs
only when the value is empty, and `"[]"` is not, so the consumer's redirect
URIs are the string `"[]"`. Every launch then fails its preflight check
(`assert redirect_uri in self.redirect_uris`, "The preflight response is not
valid"), so a learner never reaches the tool. The field's own help text says an
empty value falls back to the launch URL. A configuration that lists its URIs
works, but only because `in` on the stored text is a substring test.

**Status:** already reported as
[openedx-ltistore#57](https://github.com/open-craft/openedx-ltistore/issues/57) (open since 2026-08-14, same cause and
workaround). The maintainers' last comment (2026-08-24) suspects
xblock-lti-consumer; no fix is linked.

**Coverage impact:** TC-00661 passes with the launch URL listed as the redirect
URI. The same case with the form's default is a `test.fail` citing #57.

### `ORA-001` - the staff grader's link to the ORA has no accessible name

**Where:** `frontend-app-ora-grading`, the submissions list
(`src/containers/ListView/ListViewBreadcrumb.jsx`), on `main` and `verawood`
(CI, 2026-12-04). The frontend-base conversion
(frontend-app-ora-grading#497) renders the same markup.

**What happens:** beside the ORA's name, the link that opens the ORA in the
LMS holds only a Paragon `Launch` icon:
`<a class="pgn__hyperlink default-link standalone-link align-middle" target="_self" href="…/courses/<course key>/jump_to/<ORA usage key>">`.
axe reports `link-name` (serious, WCAG 2.4.4 / 4.1.2) on that one node. A
screen reader announces it only as "link".

**Suggested fix:** an `aria-label` on the `Hyperlink`, or visually hidden text
next to the icon.

**Coverage impact:** open, not filed, no `fixme`. The `ora-grading-list` scan
(`tests/lms/ora-grading/submissions.spec.ts`) is scoped to `main`, so it never
reaches the shell's brand links, but `link-name` is in the global
`A11Y_BASELINE` for `BASE-001`, which tolerates this node too. When
`BASE-001`'s entries come out of the baseline, `link-name` has to be baselined
on this scan alone.

## CI split — sharded runs and profiles (2026-09-24/25, suite-side)

Splitting CI into shards, each against its own fresh Tutor install, and adding
an `extended` profile (`.ci/profiles.json`) surfaced one platform race and three
suite-side defects. The platform race is `PLAT-010`, whose cause is now
measured (see its entry). The three suite-side defects are recorded here so they
are not mistaken for platform ones.

- **A spec relied on a site-wide switch an earlier test had flipped (TC-00530).**
  The instructor dashboard's Certificates report tab renders only while
  platform certificate generation is on. The issued-certificates case never
  turned it on; in one long run an earlier certificate test always had. In a
  fresh shard it failed on every attempt. It now turns the switch on itself
  (`platformCertificates`). Rule since: never depend on state another test left
  behind; each shard is a clean installation.
- **A same-tab link was read before the router had moved (TC-00524, `main`).**
  On `main` the gradebook and the instructor dashboard are one frontend-base app,
  so "View Gradebook" is a client-side route change with no document load. The
  page object waited for `domcontentloaded`, which had already fired, and read
  the old URL. It now waits for the URL to change (`grading.page.ts`).
- **The intro-video reader had never run (TC-00013).** The demo course has no
  intro video, so the case always skipped. Once the extended profile seeded one,
  the reader failed at once: it resolved the player's scheme-relative `src`
  (`//www.youtube.com/embed/<id>`, from `CourseDetails.recompose_video_tag`)
  against `https:`, which is not a valid base URL. It now resolves against the
  page.

Also measured, and not a defect: a stock Tutor install has codejail configured
but no sandbox that can start, so a Python-graded problem (TC-00203) answers with
no grade. Scoring one needs a working sandbox, which the extended profile gets
from `tutor-contrib-codejail` on `verawood`. That plugin stops at the Tutor 22
line, so `main` has no build of it yet.

## Pages & Resources findings (Redux-removal coverage, 2026-12-03)

### `PLAT-012` — only one course-level LTI configuration can be saved per installation

**Where:** Studio's Live configuration API (`POST /api/course_live/course/<key>/`)
and course apps API (`PATCH /api/course_apps/v1/apps/<key>` with `live`), and an
LTI discussion provider's configuration; Tutor `main` (2026-12-03).

**What happens:** a course-level LTI configuration (Live, an LTI discussion
provider) has no block, so its `LtiConfiguration.location` is stored as an empty
string, and the installed `lti_consumer` has a unique index on that column. The
first such configuration saved on an installation succeeds; every later one
answers 500 with `IntegrityError (1062, "Duplicate entry '' for key
'lti_consumer_lticonfiguration.lti_consumer_lticonfiguration_location_…_uniq'")`.
In the authoring MFE that reads as "We couldn't apply your changes" in the Live
dialog, whatever the author entered.

**Expected:** each course can save its own Live (or LTI discussion)
configuration; a configuration with no block stores no location (`NULL`), which
a unique index allows any number of.

**Coverage impact:** filed as [xblock-lti-consumer#765](https://github.com/openedx/xblock-lti-consumer/issues/765). The Live save case is a `fixme` with this
id. The discussion provider-change case asks for, and cancels, the confirmation
but never confirms, since the save would hit the same index.

### `AUTH-008` — the Live dialog shows an empty form when its configuration cannot be read

**Where:** Pages & Resources → Live (`…/pages-and-resources/live/settings`),
authoring MFE `master` (2026-12-03).

**What happens:** when `GET /api/course_live/course/<key>/` fails with a server
error, the dialog ignores the failure and renders the provider boxes and an
empty form. Saving it would write empty values over the course's configuration.
(A 403 does the same.)

**Expected:** the connection-error alert in place of the form, as the other
app dialogs do.

**Coverage impact:** open, fixed by frontend-app-authoring#3400 (the Redux
removal passes the read's error state to the dialog). `test.fail` in
`live-settings.spec.ts`, which intercepts that one read under ADR-0003; it
passes unexpectedly once the fix is in, which is the signal to drop the marker.

### `FILES-005` - the Files page with a full page of files answers a click late

**Where:** the authoring MFE's Files page (`…/assets`) on a course with 55
files, CI `main` and `verawood` (2026-12-03 and 2026-12-04).

**What happens:** the page lists 50 files at a time. Once the table shows, a
click on the card view toggle is not answered for about 14 s on a CI runner
(13.8 s in a passing run, over 15 s in five later attempts on both releases),
and for about 2.5 s on a local stack. With 2 files the same click is
immediate. Whether the wait is the list's first render or the switch to cards
was not measured.

**Coverage impact:** open, not filed, no `fixme`. `FilesPage.setView` gives the
click the navigation timeout instead of the action one, so "lists every file
past the first 50" (`files-consistency.spec.ts`) passes.

## Sheet disputes (2026-11-08)

Cases whose test asserts the platform's behaviour against the BTR sheet's
wording because the platform is believed right — marked `disputed(...)`, so the
results sheet shows a `disputed:` note on the passing row (CONVENTIONS.md, "When
the sheet and the platform disagree"). Each line is what the sheet row should say;
the release team carries it to the sheet.

| Case | Test | Sheet should say |
| ---- | ---- | ---------------- |
| TC-00632 | `tests/rbac/studio-authz/course-lifecycle.spec.ts` | See `RBAC-016`: drop "all team members are copied", or request the feature. |
| TC-00440 / 00441 / 00443 | `tests/rbac/console/error-views.spec.ts` | See `RBAC-004`: an error toast with Retry over an empty table, not a Server Error view. |
| TC-00573 | `tests/rbac/library/library-roles.spec.ts` | See `RBAC-010` (by design): a Library User is shown drafts — drop "draft items are not visible", or request the feature. |
| TC-00571 | `tests/rbac/library/library-roles.spec.ts` | See `RBAC-012` (product call open): a Library Author can publish the library — if the role model stands. |
| TC-00619 | `tests/rbac/studio-authz/team-sync.spec.ts` | See `RBAC-003` (by design): a legacy-added Beta Tester is listed under the role key `course_beta_tester`; hidden legacy roles have no display name in the console. |
| TC-00453 | `tests/rbac/console/assign-role.spec.ts` | The wizard checks every identifier on leaving step one, before anything is written: a mixed batch is refused there with the typed text kept — no partial apply, no summary toast. |
| TC-00423 | `tests/studio/library/public-read.spec.ts` | Without the manage-team right the reuse switch is shown read-only (disabled), not hidden — the sheet's own tester note ("not hide but is blocked"); this makes TC-00423 and TC-00424 one scenario. |
| TC-00660 | `tests/lms/lti/pii.spec.ts` | The data-sharing notice shows next to the launch button (new-window and modal launches only), not in the consent prompt; the prompt itself names the fields being sent. |

## Sheet notes (2026-11-09)

What the release team may want to carry to the BTR sheet that is neither a
defect nor a dispute: rows to fix, cases the suite covers only in part, and
cases it does not cover at all.

**Rows to fix**

| Case | Note |
| ---- | ---- |
| TC-00311, TC-00278 | Role is AUTHOR, but the cases are learner discussion journeys: change the role to LEARNER. |
| TC-00487 | Status "Not started", yet the case is automated (`tests/studio/sidebar/outline-info.spec.ts`). |
| TC-00440 / 00441 / 00443 / 00450 / 00451 / 00456 | Status is blank. |
| TC-00506 | Its own deprecate column says there is no separate video page for it: mark the row deprecated. The suite's check that the files and videos terms are accepted separately carries no case id. |
| TC-00250 | Legacy libraries are deprecated and `main` no longer ships the create form, so the case runs on `verawood` only: retarget it at creating a v2 library, or deprecate it. |
| TC-00156 | Describes the same grading settings page as TC-00284 and TC-00288, whose tests carry it: consider merging the rows. |
| TC-00168, 00169, 00170 | "Drag-and-drop" is driven as a keyboard drag on each card's own handle: confirm that counts, or say a pointer drag is meant. |
| TC-00003 | Also carried by the sign-out test, as the sheet has no sign-out case: add one. |

**Partially covered** and **not covered (manual only)**

Moved to the "Cases needing a manual check" table in
[`coverage_gaps.md`](coverage_gaps.md#cases-needing-a-manual-check), one row per
case. That table is what the BTR sheet's manual-check column is built from, so
it is the only copy.
