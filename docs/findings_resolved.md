# Resolved findings

Findings from [`findings.md`](findings.md) that are no longer open: fixed
upstream, resolved as by design or as a test-plan correction, superseded, or not
reproduced. Each keeps the ID it was given, because test annotations, capability
gates and code comments still quote it, and its write-up is kept as it was
measured so the reasoning can be audited later.

"No longer open" describes the finding, not the suite. Several of these still
shape a test: a fix on `main` that an older named release does not carry stays
gated or runs as an expected failure there, and a fix that has merged but has
not been re-measured here still has its `test.fail` or `fixme`. The status
column says which.

A finding moves here, index row and write-up together, when its status changes.
If one turns out to be open after all, move it back.

| ID          | Repo / target                                            | Status                                                                         |
| ----------- | -------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `PLAT-003`  | `openedx/edx-platform` / `frontend-app-learning` (video) | **superseded** — HTML5 videos are drivable (issue #41); `fixme` lifted, only YouTube-only videos remain out of reach |
| `DEMO-002`  | `openedx/openedx-demo-course`                            | **resolved — not a content defect** (2026-10-13); suite-side: import an answer key |
| `RBAC-003`  | `openedx/frontend-app-admin-console`                     | **resolved — by design** (2026-11-10): hidden legacy roles show their role key; [frontend-app-admin-console#259](https://github.com/openedx/frontend-app-admin-console/issues/259) closed (tracked here as [#138](https://github.com/openedx/end-to-end-tests/issues/138)); TC-00619's role test is `disputed` on `main`, an expected failure on `verawood` (empty cell) |
| `RBAC-004`  | `openedx/frontend-app-admin-console`                     | **resolved — by design** (2026-10-13), test plan: [wg-build-test-release#619](https://github.com/openedx/wg-build-test-release/issues/619) (tracked here as [#137](https://github.com/openedx/end-to-end-tests/issues/137)); TC-00440/00441/00443 asserted against what it does render |
| `RBAC-007`  | `openedx/openedx-authz` + console                        | **filed** - [openedx-authz#526](https://github.com/openedx/openedx-authz/issues/526) (tracked here as [#126](https://github.com/openedx/end-to-end-tests/issues/126)) — **resolved on `main`** (openedx-authz#543, ≥ 2.0.0); `verawood` (1.23.0) still allows it. TC-00567's API test is gated `rbac-self-revoke-guard` |
| `RBAC-009`  | `openedx/frontend-app-admin-console`                     | **resolved — does not reproduce on `main`** (2026-10-13); a11y residue split out as `RBAC-018`; TC-00569's scroll case rewritten for the new layout (2026-11-23) |
| `RBAC-010`  | BTR test plan (TC-00573 draft clause)                    | **resolved** — by design: `view_library` serves drafts to every role; [wg#618](https://github.com/openedx/wg-build-test-release/issues/618) (tracked here as [#120](https://github.com/openedx/end-to-end-tests/issues/120)), `disputed` sibling on TC-00573 |
| `RBAC-014`  | `openedx/frontend-app-admin-console`                     | **fixed on `main`** (2026-11-24) - [frontend-app-admin-console#258](https://github.com/openedx/frontend-app-admin-console/issues/258) closed (tracked here as [#136](https://github.com/openedx/end-to-end-tests/issues/136)); still present on `verawood`, where TC-00620's console removal runs as an expected failure and TC-00577's skips (`rbac-console-next`) |
| `RBAC-016`  | BTR test plan (TC-00632 expectation)                     | **resolved** — by design: re-runs never copied the team; [wg#617](https://github.com/openedx/wg-build-test-release/issues/617) (tracked here as [#119](https://github.com/openedx/end-to-end-tests/issues/119)), TC-00632 marked `disputed` |
| `RBAC-017`  | `openedx/frontend-app-admin-console` (`verawood`)        | **filed** — [wg#609](https://github.com/openedx/wg-build-test-release/issues/609), fixed on `main`; gates `rbac-console-next` |
| `TUTOR-001` | `overhangio/tutor` (+ any plugin setting the old key)    | **fixed upstream** (2026-09-25) — [tutor#1477](https://github.com/overhangio/tutor/pull/1477) merged; a plugin still setting only the `FEATURES` key is still ignored; no `fixme` — handled by the `catalog-search` capability |
| `PLAT-005`  | `openedx/edx-search` (`delete_course` → search index)  | **resolved on `main`** — [edx-search#283](https://github.com/openedx/edx-search/pull/283) in 5.0.3 (tracked here as [#117](https://github.com/openedx/end-to-end-tests/issues/117)); `verawood` still pins 5.0.0; no `fixme` — operator-side command |
| `STUDIO-005` | `openedx/edx-platform` (`/api/enrollment/v1/course` read staleness) | **resolved** — by design: a 60 s cache (`ENROLLMENT_COURSE_DETAILS_CACHE_TIMEOUT`); suite reads Studio `course_details` instead; TC-00298/TC-00299 pass |
| `STUDIO-006` | `openedx/frontend-app-course-authoring` (certificates page empty without a cert-bearing mode) | **resolved — does not reproduce** (2026-10-13): the page explains the missing mode; suite still adds an `honor` mode for the form; TC-00275/276/279 pass |
| `LIB-002`   | `openedx/frontend-app-course-authoring` (course "Review Content Updates" tab) | **resolved — by design** (2026-10-13): async link creation, not a defect; TC-00348 uses a fresh course + reload-poll, TC-00346 uses the unlagged unit-page path |
| `INSTR-004` | `openedx/edx-platform` (course-home dates API omits a graded subsection) | **resolved** — by design: assignment dates are gated on the `course_experience.relative_dates` flag (default off); date extensions are asserted through `progress`
| `EXAM-001`  | `openedx/frontend-lib-special-exams` 5.0.0 (CommonJS build bundles a second React Query; learning MFE crashes on `main`) | **fixed** in 5.0.1 (2026-10-16) - [frontend-lib-special-exams#178](https://github.com/openedx/frontend-lib-special-exams/issues/178) (tracked here as [#148](https://github.com/openedx/end-to-end-tests/issues/148)); was a `main`-only regression from 2026-10-15, no `fixme`
| `NOTES-001` | `openedx/edx-platform` / `openedx/xblocks-contrib` (HTML blocks not annotatable) | **fixed on `master`** (2026-12-03) - [openedx-platform#39223](https://github.com/openedx/openedx-platform/issues/39223) closed by [#38748](https://github.com/openedx/openedx-platform/pull/38748) (tracked here as [#123](https://github.com/openedx/end-to-end-tests/issues/123)); TC-00038's take-a-note test is an expected failure only where `notes-html-annotatable` is undeclared (`verawood`)
| `CERT-002`  | `openedx/edx-platform` (certificate web view 500 without a marketing site; regression on `master`) | **fixed on `master`** (2026-10-20) - [openedx-platform#39222](https://github.com/openedx/openedx-platform/issues/39222) closed, fix [#39247](https://github.com/openedx/openedx-platform/pull/39247) merged (tracked here as [#122](https://github.com/openedx/end-to-end-tests/issues/122)); TC-00033's render test gated on `certificate-web-view`, declared for `main` again (2026-12-09)
| `INSTR-008` | `openedx/edx-platform` (TC-00522, wg-build-test-release#608)  | **not reproduced** — case committed green on both targets
| `LIB-006`   | `openedx/frontend-app-authoring` (TC-00422, wg-build-test-release#604) | **not reproduced** — case committed green on both targets
| `AUTH-003`  | `openedx/frontend-app-authoring` (TC-00491/00496, wg-build-test-release#587/#578) | **not reproduced** — all three cases committed green on both targets
| `TAG-001`   | `openedx/edx-platform` (author tagging its own course)        | **resolved** — no defect; the earlier 403 was a pre-migration course
| `FILES-001` | `openedx/frontend-app-authoring` (TC-00137, frontend-app-authoring#3096) | **not reproduced** — case committed green on both targets
| `XBLOCK-002` | `openedx/RecommenderXBlock` 5.0.0 (`verawood`): the Studio editor shows defaults, not the saved settings | **resolved on `main`** — duplicate of [RecommenderXBlock#135](https://github.com/openedx/RecommenderXBlock/issues/135), fixed in 5.1.0 (tracked here as [#125](https://github.com/openedx/end-to-end-tests/issues/125)); `verawood` still pins 5.0.0; TC-00132 gated on `recommender-studio-settings`, declared for `main` only
| `ASPECTS-SEC-001` | `openedx/platform-plugin-aspects` (any signed-in user could get a Superset guest token) | **fixed** — [GHSA-hm6j-7x8q-5hqw](https://github.com/openedx/platform-plugin-aspects/security/advisories/GHSA-hm6j-7x8q-5hqw); TC-00552 asserts a learner is refused
| `ASPECTS-006` | `openedx/aspects-dbt` (video marts as insert-time materialized views) | **fix merged** (2026-10-14) — [aspects-dbt#177](https://github.com/openedx/aspects-dbt/pull/177); `fixme` on TC-00548 (the outcome is timing-dependent) stays until a stack running the fix is measured
| `LEARN-004` | `overhangio/tutor-mfe` (no in-context discussions sidebar while Learning was a frontend app and Discussions a legacy MFE) | **fixed on Tutor `main`** (2026-12-09) — [tutor-mfe#387](https://github.com/overhangio/tutor-mfe/pull/387) merged; `test.fail` lifted, TC-00029 and TC-00053 pass |
| `AUTH-008`  | `openedx/frontend-app-authoring` (Live dialog renders an empty form when its configuration read fails) | **fixed on `master`** (2026-12-09) - [frontend-app-authoring#3400](https://github.com/openedx/frontend-app-authoring/pull/3400) merged; the error case in `tests/studio/pages-resources/live-settings.spec.ts` is gated on `live-settings-load-error`, declared for `main` only
| `BASE-001`  | `openedx/frontend-base` (shell header/footer logo links unnamed) | **fixed in `frontend-base`** (2026-12-23) - [frontend-base#314](https://github.com/openedx/frontend-base/issues/314) closed by [#388](https://github.com/openedx/frontend-base/pull/388), in 2.0.0-alpha.26 (tracked here as [#31](https://github.com/openedx/end-to-end-tests/issues/31)); `test.fail` lifted in `discovery.spec.ts` and both rules out of the global baseline; `verawood`'s instructor dashboard ships the 1.0.1 shell without the fix, so they are baselined on the instructor dashboard scans only |
| `BASE-006`  | `openedx/frontend-base` (`updateSiteLanguage` races its own two requests) | **fixed in `frontend-base`** (2026-12-14) - [frontend-base#367](https://github.com/openedx/frontend-base/pull/367) merged, in 2.0.0-alpha.24; filed as [frontend-base#368](https://github.com/openedx/frontend-base/issues/368) — the preference is stored before the session is switched; the runtime `fixme` on TC-00066 is lifted, and the language-menu cases assert the switch on every signed-in path |
| `BASE-008`  | `openedx/frontend-base` (language menu names carry no `lang`) | **fixed in `frontend-base`** (2026-12-14) - [frontend-base#367](https://github.com/openedx/frontend-base/pull/367) merged, in 2.0.0-alpha.24 — each name and the toggle label carry their language's code; TC-00066's language-menu cases read and pick languages by it |

---

## Write-ups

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

### `TUTOR-001` — every `FEATURES[...]` toggle Tutor sets is silently ignored

**Status:** fixed upstream by
[tutor#1477](https://github.com/overhangio/tutor/pull/1477), *"fix: set Open edX
feature toggles as flat Django settings"*, merged 2026-09-25. Nothing to file;
kept here because it explains two separate symptoms this suite hit, and because
a plugin that still sets only the `FEATURES` key is still ignored.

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

### `FILES-001` — sort/filter under a search: not reproduced on this target

**Where:** the Studio Files DataTable, `main` (Tutor, 2026-09-16).

**What happens:** the BTR sheet marks TC-00137 (sort/filter with no search term)
as a UI failure (frontend-app-authoring#3096). On this target the case **passes**
— sorting by name and filtering by type both compose correctly with no search —
so TC-00137 is committed green, not `fixme`d. Revisit if a PR target regresses.

### `TAG-001` — resolved: an author can tag a course it created this run

Confirmed in 0b: the earlier `403` on `object_tags` was a pre-migration course,
not a permission model. A course the worker author creates in the run carries
`course_admin`, so the author's own `PUT object_tags` succeeds (the basis for the
`tagging-bootstrap` author case). No open issue.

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

**Status (2026-12-08):** fixed on `master` —
[openedx-platform#38748](https://github.com/openedx/openedx-platform/pull/38748)
merged 2026-12-03 and closed the issue. CI's `main` runs from 2026-12-07 show
the block wrapped and the annotator's add button offered. The test still failed
there for a reason of its own: its synthetic `mouseup` carried no coordinates,
so the annotator placed the button outside the unit frame and the click never
reached it. `takeNote` now gives the event a point inside the paragraph, and
the marker is conditional on the `notes-html-annotatable` capability, declared
for `main` only (2026-12-09).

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

**Status (2026-12-08):** fixed on `master`. The issue was closed 2026-10-16;
the first fix was reverted the same day
([#39245](https://github.com/openedx/openedx-platform/pull/39245)) and
re-landed as [#39247](https://github.com/openedx/openedx-platform/pull/39247),
merged 2026-10-20. The scheduled `main` run of 2026-12-07 tested a platform
commit that carries it, so `certificate-web-view` is declared for `main` again
(2026-12-09) and TC-00033's render test runs there.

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

**Status (2026-12-08):** the fix,
[aspects-dbt#177](https://github.com/openedx/aspects-dbt/pull/177) ("Video
segment pairing fix"), merged 2026-10-14. Not yet re-measured here: the `fixme`
stays until a stack whose aspects-dbt carries it is measured.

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
([tutor-mfe#387](https://github.com/overhangio/tutor-mfe/pull/387), at the
time a draft that waited on
[frontend-app-discussions#890](https://github.com/openedx/frontend-app-discussions/pull/890)).

**Resolution (2026-12-10):** fixed on Tutor `main`.
[tutor-mfe#387](https://github.com/overhangio/tutor-mfe/pull/387) ("ship the
Discussions app as a frontend app") merged on 2026-12-09, and the nightly
images built on 2026-12-10 carry it. On those images TC-00053 and TC-00029
passed on all three attempts while still marked as expected failures (CI run
48401892266, attempt 2), which is what failed the run. The marker and its
helper (`discussionsSidebarDefect`) are removed; both cases run unmarked on
`main` and `verawood`.

**Coverage impact (as measured while open):** not filed. Measured in CI on `main` (runs
46720856827 and 46744672739, 2026-12-01): TC-00053 ("opening one sidebar
closes the other") and TC-00029 ("a learner posts, responds, edits and deletes
from the unit sidebar") fail on all three attempts waiting for
`.sidebar-trigger-btn`. Both were marked expected failures where the unit page
rendered in the shell (`discussionsSidebarDefect` in `src/steps/discussions.ts`,
keyed to the rendered header, not to a release), so they still passed on
`verawood` and passed unexpectedly on `main` the day the sidebar came back.

### `AUTH-008` — the Live dialog shows an empty form when its configuration cannot be read

**Where:** Pages & Resources → Live (`…/pages-and-resources/live/settings`),
authoring MFE `master` (2026-12-03).

**What happens:** when `GET /api/course_live/course/<key>/` fails with a server
error, the dialog ignores the failure and renders the provider boxes and an
empty form. Saving it would write empty values over the course's configuration.
(A 403 does the same.)

**Expected:** the connection-error alert in place of the form, as the other
app dialogs do.

**Coverage impact:** the error case in `live-settings.spec.ts`, which
intercepts that one read under ADR-0003, is gated on the
`live-settings-load-error` capability, declared for `main` only, so `verawood`
skips it.

**Status (2026-12-09):** fixed on `master`.
[frontend-app-authoring#3400](https://github.com/openedx/frontend-app-authoring/pull/3400)
(the Redux removal passes the read's error state to the dialog) merged
2026-12-09. The case passed against that branch on a local stack the same day.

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

**Resolution:** fixed in `frontend-base` 2.0.0-alpha.26 (2026-12-23),
[frontend-base#388](https://github.com/openedx/frontend-base/pull/388): the
logo's `alt` defaults to the site's name, which also names the link. Every
frontend app in Tutor `main`'s MFE image is built into one site with one copy of
the shell, so they all got it at once. The scheduled run of 2026-12-21 (alpha.24)
reported `image-alt` on 70 nodes over nine apps; the runs of 2026-12-25 and
2026-12-28 (alpha.26) report it nowhere.

**Still on `verawood`.** Its instructor dashboard is the one MFE it serves in the
shell by default, on `frontend-base` 1.0.1 (tutor-mfe 22.1.2), which has no `alt`:
two nodes per rule on each of the ten instructor dashboard scans (CI, 2026-12-28).
`ulmo` and older ship no `frontend-base` app.

**Coverage impact:** `test.fail` is lifted from the shell scan in
`discovery.spec.ts`, which stays as the regression test, and `image-alt` and
`link-name` are out of the global `A11Y_BASELINE`. They are in
`INSTRUCTOR_A11Y_BASELINE` for `verawood`, and come out once the oldest supported
release ships the fixed shell. Taking `link-name` out of the global baseline
exposed two defects it had hidden: `ORA-001` and `LIB-007`.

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

**Coverage impact:** while it was open, TC-00066's two Account Settings cases
were held (`fixme`) where the Account page rendered in the frontend-base shell,
through `KNOWN_CHROME_DEFECTS` with the defect marked intermittent: an expected
failure would have failed the run whenever the race went the right way. The
legacy Account app (`verawood`) kept running them.

**Not only Account Settings:** the header and footer language menus call the
same `updateSiteLanguage`, so every signed-in switch in the shell raced. Measured
locally on `main` (2026-12-11): with the two requests sent at once, the
language-menu cases' signed-in paths reverted to the old language on about half
of 24 attempts.

**Resolution:** fixed in `frontend-base` 2.0.0-alpha.24 (2026-12-14), [frontend-base#367](https://github.com/openedx/frontend-base/pull/367). `updateSiteLanguage` now
stores the preference first and switches the session after it, so the session
request carries the new cookie the preference's response set. The same 24
attempts all pass. The runtime `fixme` is lifted from TC-00066's Account
Settings cases, and the `account-language` chrome scenario removed with it.

### `BASE-008` — the language menu's names carry no language

**Where:** `@openedx/frontend-base`'s `LanguageMenu`, `LanguageMenuCollapsible`
and `LanguageMenuItem` (2.0.0-alpha), in the shell's header and footer.

**What happens:** each item is the language's name in that language
("Español latinoamericano", "العربية"), but nothing marks which language the
name is in, so a screen reader reads every name in the page's language (WCAG
3.1.2, Language of Parts). The suite had no way to tell the items apart either
without matching their text: the old footer step picked "the first item other
than the active one" and learned its code from the request it caused.

**Resolution:** fixed in `frontend-base` 2.0.0-alpha.24 (2026-12-14), [frontend-base#367](https://github.com/openedx/frontend-base/pull/367). Each item, and the
toggle's label, carries its language's code in `lang`. `LanguageMenuBlock`
reads what the menu offers and shows as current from it, and picks a language
by it.
