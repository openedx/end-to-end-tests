# Developer guide

The short version of how to write a test here that passes review and keeps
passing on every target. It synthesizes [README.md](README.md),
[ARCHITECTURE.md](ARCHITECTURE.md), [CONVENTIONS.md](CONVENTIONS.md), and the
agent skill under [`skills/openedx-e2e/`](skills/openedx-e2e/SKILL.md). Those are
authoritative; this document tells you what matters and where to read more.

The one idea everything follows from: **the suite is deployment-agnostic.** Any
provider points it at their installation through configuration alone
([ADR-0002](docs/decisions/0002-core-principles.rst)). If a change would only work
on one install, one language, or one release, it is the wrong change.

## Before you start

```sh
nvm use && npm install && npm run install:browsers
cp .env.example .env            # point at a dev/test install; never a shared production one
npx playwright test --project=unit   # no target or browser needed
```

- Every variable is documented in `.env.example`. Real env vars beat `.env`.
- All origins share one scheme and one registrable parent domain. No `localhost`,
  no IPs. Details: [README › Configuration](README.md#configuration).
- Course-completion specs need `COURSE_KEY` pointing at an imported demo course;
  unset means they skip, wrong means startup fails.
- Repeated local runs hit platform rate limits: registration (`60/7d`),
  password reset (`1/m` per IP), login (`30/5m` per account). Raise them on any
  target you run against often. [README › Account creation](README.md#account-creation--email-activation).
- Ask the install what it has before declaring `CAPABILITIES`; a declared
  capability the target lacks fails its specs by design.

Run selectively while developing:

```sh
npx playwright test tests/lms/auth/login.spec.ts -g "valid credentials" --headed
npm run test:ui                 # best for stepping through locators
npm run check                   # typecheck + lint + format:check, before every push
```

More: [`skills/openedx-e2e/references/running-tests.md`](skills/openedx-e2e/references/running-tests.md).

## Where code goes

Layers have a strict dependency direction. Never import sideways or downward.

| Layer    | Path                                   | Does                                                                | Never                              |
| -------- | -------------------------------------- | ------------------------------------------------------------------- | ---------------------------------- |
| config   | `src/config/`, `src/config/selectors/` | Validated env; one selector module per surface                      | reads `process.env` elsewhere      |
| api      | `src/api/`                             | Typed clients and data factories; throws `ApiError`                 | knows about pages                  |
| pages    | `src/pages/<domain>/<surface>.page.ts` | Locators and single-surface actions; waits for the change it caused | asserts                            |
| steps    | `src/steps/`                           | Multi-page flows; reports blockers instead of throwing              | asserts                            |
| fixtures | `src/fixtures/index.ts`                | Composition root; owns every `skip`                                 | business logic                     |
| tests    | `tests/<domain>/<feature>.spec.ts`     | One Feature per file; owns pass/fail                                | conditionals, selectors, env reads |

Domain decides the folder (`lms/auth`, `lms/course-home`, `studio/outline`).
Everything else, tier, capability, MFE, is a tag. Page objects are one per
surface the platform renders, so several specs share one page object.
Full table and diagram: [ARCHITECTURE.md](ARCHITECTURE.md#layered-architecture).

## Adding a spec

Build outward and stop at the first layer that already exists. Most new coverage
is a fixture tweak plus a spec.

1. **Anchors** in `src/config/selectors/<surface>.ts`, `as const`. Every anchor
   gets a comment naming the localized string it stands in for and any release
   caveat.
2. **State** in `src/api/<resource>.ts`. This is what the spec asserts on.
3. **Behaviour** in the page object. Constructor builds locators from the selector
   module; actions wait for a response or URL change, never a fixed time.
4. **Flows** in `src/steps/` only when a journey crosses page objects. Where a
   feature is one of two routes to the same place, the step takes whichever
   route the target offers so journey specs stay ungated (ex: `locateCourseInCatalog`
   which searches for a course when search is enabled, or paginates to find it
   otherwise).
5. **Fixture** with a doc comment. Skips live here: "not configured" skips,
   "misconfigured" fails.
6. **Spec.** Tags, `testId(...)` annotation, `checkA11y` on every surface visited.

```ts
import { isEnrolled } from '../../../src/api';
import { expect, test } from '../../../src/fixtures';
import { testId } from '../../../src/reporting';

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

Worked example with commentary:
[`skills/openedx-e2e/references/writing-tests.md`](skills/openedx-e2e/references/writing-tests.md).
Recipe in full: [CONVENTIONS › Adding a Feature spec](CONVENTIONS.md#adding-a-feature-spec).

## The rules reviewers will hold you to

1. **Never match the platform's localized text.** No `getByText`, `getByLabel`,
   `getByRole(…, { name: '<literal>' })`, `toContainText('<literal>')`, `hasText`,
   `:has-text()`. Priority: stable attribute or role without a name, then
   structural CSS, then a test ID the app already ships. Never ask upstream for a
   new test ID; ask for a structural fix that disambiguates the element.
   Data the test itself typed is fine. Enforced by
   `tests/conventions/no-displayed-text.spec.ts`. If nothing non-localized exists,
   read the state from the API instead.
2. **The UI drives the action; the API decides the outcome.** UI assertions only
   where the rendering is the thing under test, and then structural.
3. **No fixed sleeps.** No `waitForTimeout`, no `force`. Budgets come from
   `src/config/timeouts.ts`; add a named, justified constant if none fits.
4. **Never compare a UI reading with a separately fetched value.** Platform
   state is recomputed asynchronously. Take both readings in one `expect.poll`.
5. **`count()` does not retry.** Use `toHaveCount` or `expect.poll` in specs. In
   a page object, branch on `count()` only after waiting for the container.
6. **Tags are one string each.** `tag: ['@regression', '@authenticated']`. A
   space-joined string is a single tag and silently defeats the capability gate.
7. **Parallel-safe by construction.** Unique-per-run data, own identity per test,
   no shared mutable state, setup through public APIs or documented seeding.
8. **Config through `getConfig()` or the `config` fixture.** Plugins under
   `plugins/` are the one exception and validate their own `PLUGIN_*` vars.
9. **Never commit `.env` or `.auth/`.**
10. **`npm run check` passes.** Strict `tsc` is the real type gate; Playwright
    only transpiles. Prefer `unknown` plus narrowing over `any`.

## Tags and projects

| Tag                      | Effect                                                                                                                                                             |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@smoke` / `@regression` | Stability tier; anonymous projects of the same name                                                                                                                |
| `@unit`                  | No browser or target; `unit` project                                                                                                                               |
| `@authenticated`         | `lms-learner` project with the captured learner session. Mutating course state? Take `courseLearner`.                                                              |
| `@author`                | `studio-author` project, one author per worker. Paired with `@studio` and the MFE tag (`@mfe-authoring`; `@mfe-instructor-dashboard` for `tests/lms/instructor/`). |
| `@<capability>`          | Must exist in `src/config/capabilities.ts`. The `capabilityGate` fixture skips it where undeclared.                                                                |
| `@mfe-*`                 | Filter only, except `@mfe-authn`, which is also a capability                                                                                                       |

A capability gates coverage that is _about_ the optional feature, not every spec
that passes through it. A gated spec must assert the feature's surface is
present, so a wrongly declared capability fails rather than passing vacuously.
Add `annotation: testId('TC-0000X')` for any BTR Release Test Plan case; the
reporters write `test-results/btr-coverage.json` and `test-results/btr-run.json`,
and CI can publish the latter to the per-release BTR results sheets
(`src/reporting/README.md`).
Details: [CONVENTIONS › Tags](CONVENTIONS.md#tags).

## Accounts and sessions

- Get a learner through `provisionLearnerAccount(request, config)` or the
  `courseLearner` fixture. `ACCOUNT_BACKEND` decides how activation clears, so
  specs never assume one path. [`src/accounts/README.md`](src/accounts/README.md).
- One sign-in covers the LMS and every MFE via the shared parent domain. Studio
  keeps its own session behind a silent OAuth handshake. Never disable web
  security to make cross-origin auth work.
  [ARCHITECTURE › Authentication](ARCHITECTURE.md#authentication-and-multi-origin-sessions).

### Studio specs

Studio sessions are fragile by platform design: `PREVENT_CONCURRENT_LOGINS` ends a
user's other LMS sessions on every login, sessions live in an LRU Redis cache,
legacy views accept only the session cookie while DRF views accept the JWT, and
login is limited to 30 per account per 5 minutes by default. The fixtures encode
the survival strategy, so the rules for a spec are short:

- Depend on `studioAuthorSession` for browser work. There is no course-deletion
  API, so pick the existing course that fits and never create one you do not
  have to:

  | Fixture           | Scope  | Use for                                                                   |
  | ----------------- | ------ | ------------------------------------------------------------------------- |
  | `authoredCourse`  | worker | Settings specs that move the schedule and enrollment window around        |
  | `contentCourse`   | worker | Authoring round trips; build your own `ownSection`, never touch another's |
  | `futureCourse`    | worker | Not-yet-started course, with `futureCourseLearner`                        |
  | `authoringCourse` | test   | Fresh, empty course for specs that build the outline through the UI       |
  | `lifecycleCourse` | test   | Only when course creation itself is the subject                           |

- **Same user in browser and API in one test: `page.request`, never `request`.**
  Pattern: `tests/studio/home/course-lifecycle.spec.ts`.
- **Different user: different context.** Learners via `roundTripLearner` (or
  `roundTripLearners` for two), which hold their own browser and request
  contexts. The admin via `adminPage` or `adminApi`, which hold the cross-worker
  admin lock. Never sign a second user in on the author's `page`, and never sign
  in as a shared account outside `withAdminSession`.
- LMS session-auth views (cohorts, instructor dashboard) reject JWT-only
  contexts with a 405. Open a fresh `loginSession` on a throwaway request
  context after the browser work, and dispose it in `finally`. Pattern:
  `tests/studio/outline/sidebar.spec.ts`, client in `src/api/cohorts.ts`.
- Legacy CMS writes (`/course/`, `/xblock/`) go through `studioWrite`, so a dead
  session is a typed `StudioSessionExpiredError` rather than a followed redirect.
  A per-test write on `request` with no browser session in the test calls
  `establishAuthorWriteSession` first.
- Detect a dead session by the operation, never by probing `/api/user/v1/me`.
  It is JWT-authed and answers 200 on a dead session.
- No unconditional sign-ins. Every recovery spends one login on a clean context
  and persists the state.

Platform facts, failure signatures, and the approaches already tried and
reverted: [`studio-auth.md`](skills/openedx-e2e/references/studio-auth.md).

## Known upstream defects

Write against the intended behaviour and mark the test so the report stays
honest. `test.fail()` for a defect you expect fixed; the body runs and an
unexpected pass fails the run, which is the signal to drop the marker.
`test.fixme()` in declaration form for a body that cannot run yet, so no fixture
provisions an account for nothing. Add an `issue(...)` annotation beside the
`testId`, and a `knownGap('why')` annotation so the BTR results sheet can say why
the case is held back. Never soften the assertion or reach for `force`.
[CONVENTIONS › Known upstream defects](CONVENTIONS.md#known-upstream-defects).

## Refreshing the coverage-gaps table

[`docs/coverage_gaps.md`](docs/coverage_gaps.md) ends with a table, "Cases
needing a manual check", that the BTR results publisher reads: a case listed
there is marked as needing a person even when its tests pass. Nothing
regenerates it, so it is only as current as its last review.

The `coverage` job of the `Daily housekeeping` workflow reviews part of it
every day and opens an issue (label `coverage-gaps`) when a row should change.
It reads again the cases that, since the commit in the "Reviewed against:"
line, gained or lost their tests, have a row and a changed spec, or were
reworded in the plan. It does **not** read the cases that had tests and no row
at the last review, however much their specs changed since. Claude Code
proposes the rows, so read each one against the tests before accepting it:
removing a row lets the sheet write the case up as `Passed`. To accept, apply
`coverage_gaps.patch` from the run's `coverage-gaps` artifact (`git apply`),
drop what you disagree with, and commit; the patch also moves the "Reviewed
against:" commit. `npm run gaps:review -- plan --release willow` shows the
same worklist locally.

Update it in the same PR when you:

- add or extend a spec so that a `partial`, `gap` or `no test` row no longer
  applies: delete the row (or narrow its text);
- tag a test with a case whose sheet row asks for more than the test checks
  (specific wording, an e-mail, a judgement by eye, steps the test skips): add
  a row.

Review the whole table when the BTR sheet gets a new version: read each new or
reworded case against the tests that carry its id, then update the "Reviewed
against:" line with the sheet version and the commit. Do not list cases the run
already reports (`test.fixme`, `test.fail`, `disputed`, capability skips).

Keep one row per case, sorted by Test ID, with a `Reason` from the legend above
the table. `npx playwright test --project=unit tests/reporting/coverage-gaps.spec.ts`
checks the shape.

## When the BTR test plan sheet changes

The specs carry a case's id; the case's wording lives in a sheet that changes
without this repository hearing of it. `.ci/btr-test-plan/<release>.json` is
the version the suite was written against: per case, the title, setup notes
and description (normalized) with a hash of them and the id, plus one hash
over the whole sheet. The `btr-drift` job of the `Daily housekeeping` workflow
compares it with the live sheet every day and keeps one issue open per release while they differ,
listing each reworded, added, removed or renumbered case beside the specs that
carry its id. The check only reads the sheet's CSV export, without
credentials. The same hashes let the sheet itself colour a reworded case; see
[`docs/btr_test_plan_sheet.md`](docs/btr_test_plan_sheet.md).

```sh
npm run btr:drift -- --release willow              # report: test-results/btr-drift/
npm run btr:drift -- --release willow --update --only TC-00012,TC-00340
npm run btr:drift -- --release willow --update --only without-id   # rows with no id yet
npm run btr:drift -- --release willow --update     # accept the whole sheet
```

Updating the lock file says "the specs for these cases were read against the
new wording", so do it in the PR that changes those specs (or that found
nothing to change), a few cases at a time with `--only` if the drift is large.
A new case needs a spec or a row in the coverage-gaps table above. A column
the check cannot find, or a sheet that lost most of its cases, fails the
workflow instead of being reported as drift. To lock a new release's sheet:
`--release <name> --update --sheet <url with gid=>`, then add the release to
the workflow's matrix. `--sheet` locks the whole sheet, so it does not combine
with `--only`.

The lock file holds the sheet's text as it is, typos and stray line breaks
included: never edit it by hand, since a corrected word would read as drift on
the next check. A correction belongs in the sheet, and then arrives here as a
reworded case. The one thing changed on the way in is an e-mail address that
could be a person's, which is stored (and hashed) as `<email>`; addresses at
`example.com`, `.org` and `.net` are kept.

## When an upstream issue moves

[`docs/findings.md`](docs/findings.md) links each filed finding to its upstream
issue and fix PR, and says in prose where they stand. The `findings` job of
the `Daily housekeeping` workflow asks GitHub for the state of every linked
issue and pull request each day and keeps one issue open (label
`findings-status`) while any of them is not in the state the log accounts for.

A link is expected to be open. `.ci/findings-upstream.json` lists the
exceptions the log already describes: a duplicate that was closed, a merged PR
cited as the cause, a fix that is merged but not yet in a release the suite
runs on. So a new finding with an open issue needs no change there, and a
closed issue or merged PR is reported once, until the log has dealt with it:

```sh
GH_TOKEN=$(gh auth token) npm run findings:status              # report: test-results/findings-status/
GH_TOKEN=$(gh auth token) npm run findings:status -- --update --only PLAT-006,LIB-001
GH_TOKEN=$(gh auth token) npm run findings:status -- --update  # accept every link as it is
```

When the issue reports a finding, check whether the fix has reached the
releases the suite runs on, then update the index row (and move the finding to
[`docs/findings_resolved.md`](docs/findings_resolved.md) and drop its
`test.fail()`, `fixme`, baseline entry or workaround if it is no longer open).
Run `--update` in the same PR: it says "the log describes these links as they
are now". The token needs no permission; it only lifts GitHub's anonymous rate
limit, which is lower than the number of links.

## Accessibility

`await checkA11y(page, { label: '<surface>' })` on every surface a spec visits.
WCAG 2.2 AA, failing on critical and serious. Pre-existing debt is baselined in
`src/a11y/baseline.ts` and still reported. New screens should pass without
adding to it. Every run writes `test-results/a11y-violations.json`.

## Supporting several releases

Every PR runs against Tutor `main` and the last named release. One suite, no
branch per release, no version switches in code. Absorb a platform change with
the cheapest mechanism that fits:

1. Markup moved, both forms stable: widen the selector and comment which release
   has which.
2. Feature exists only from some release on: add a capability, tag the coverage,
   declare it per release in `.ci/openedx-releases.json` and `.env.example`.
3. Two implementations of one surface: two capabilities in
   `MUTUALLY_EXCLUSIVE_CAPABILITIES`; keep both sides' coverage.
4. Two routes to the same place: put the choice in a step, leave the journey ungated.
5. API shape changed: absorb both shapes in the `src/api/` client.

Never drop coverage older releases still need to make `main` pass. When a change
plausibly affects an older release, dispatch `run_tests_tutor.yml` with that
release rather than assuming.
[`skills/openedx-e2e/references/releases.md`](skills/openedx-e2e/references/releases.md).

## When a test fails

Classify first. A `ConfigError` at startup or every spec failing is the target,
not the test. A 403 `forbidden-request` or "previous request is in progress" is
a rate limit. A gated spec failing on a missing surface is a wrong `CAPABILITIES`
declaration. A locator timeout means the markup moved and the fix belongs in the
selector module. A Studio write that 302s while DRF writes pass is a session
problem and belongs in the rules above. A step reporting blockers is a property
of the target's content, not a failure to fix by weakening an assertion.

```sh
npm run report                                # trace, screenshot, video, a11y detail
npx playwright test <spec> -g "<title>" --retries=1 --trace=on
```

Look at the real page before guessing markup, then translate the finding into
the right layer. Full playbook, including live probes and reading CI artifacts:
[`debugging.md`](skills/openedx-e2e/references/debugging.md) and
[`ci-artifacts.md`](skills/openedx-e2e/references/ci-artifacts.md).

## Definition of done

- `npm run check` and `npx playwright test --project=unit` pass.
- The affected specs pass against a real target, and you say which releases you
  could and could not verify.
- Every new anchor has a comment naming the string it stands in for.
- Every new surface has a `checkA11y` call and no new baseline entries.
- No new file reads `process.env`, matches localized text, sleeps, or signs in
  unconditionally.
