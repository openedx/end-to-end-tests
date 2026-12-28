# `src/reporting/` — BTR test-case IDs & coverage

**Single responsibility:** turn what Playwright already knows about a run into
the suite's local report files — BTR coverage, the accessibility backlog, and
per-test / per-step timings.

Contains:

- `test-id.ts` — the `test_id` annotation convention. `testId('TC-00003')` builds
  a validated annotation for a test's options; IDs are `TC-` + digits and are
  never inferred from the title. `testIdsFromAnnotations` reads them back.
- `coverage.ts` — pure aggregation (`summarizeCoverage`): annotated vs.
  unannotated counts, the outcome per BTR case ID, and the titles of
  still-unannotated tests. No Playwright types, so it is unit-tested directly.

  A case is usually covered by **several** tests, and often by passing coverage
  plus a `test.fail` or `test.fixme` holding the part blocked on an upstream
  defect, so each case carries three things rather than one status:

  | Field     | Meaning                                                                                                                                      |
  | --------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
  | `status`  | worst status across the case's tests (unchanged; a single-value summary)                                                                     |
  | `counts`  | how many of the case's tests ended in each status                                                                                            |
  | `verdict` | `verified` (all passed) / `partial` (some passed, some did not run) / `unverified` (nothing ran) / `failed` (something ran and did not pass) |

  `verdict` is the field to read: `status` alone reports a case as _skipped_ when
  one `fixme` sibling exists, which hides coverage that does exist. `verdicts`
  totals them for the run's headline.

- `coverage-reporter.ts` — the always-on Playwright reporter that adapts run
  events onto `summarizeCoverage` and writes `test-results/btr-coverage.json`.
  Two normalisations happen here: a retried test counts **once**, by its final
  attempt (`finalAttempts`); and a `test.fail()` expected failure counts as
  `skipped` (a known gap, like a `fixme`) while an _unexpected pass_ counts as
  `failed`, so a stale marker shows up in the report as well as in the run.
- `known-gap.ts` — the `known_gap` annotation. `knownGap('why')` records the
  reason a declarative `test.fixme` is held back, so the run report (and the
  results sheet) can say why instead of "fixme (no reason recorded)".
- `disputed.ts` — the `sheet_dispute` annotation. `disputed('why')` marks a
  passing test that asserts the platform's behaviour where the BTR case says
  otherwise and the platform is believed right (the case is out of date, or
  names a design never shipped). The run report's note then reads
  `disputed: <why>[ — <issue>]` instead of staying empty, so the case's green
  row is not read as "the sheet's words were verified". A defect the sheet is
  right about is a `test.fail`, not a dispute.
- `btr-run.ts` — pure aggregation (`summarizeRun`) for the **run detail**
  report: one row per BTR case with the specs and projects that drive it, every
  test's final status, summed duration and attempt count, and a one-line note
  (skip reason, fixme/known gap + issue link, `test.fail` reading, first line of
  the error, failing a11y rules, or a passing test's sheet dispute — see
  `noteFor`). Plus run metadata: start,
  duration, Playwright's overall status, the filter used, and in CI the run
  link, workflow, ref, commit and Open edX release (`ciMetaFromEnv`).
- `btr-run-reporter.ts` — the always-on reporter that adapts run events onto
  `summarizeRun` and writes `test-results/btr-run.json`. Same normalisations as
  the coverage reporter (`normalizeStatus`, last attempt wins); reads
  `GITHUB_*`, `OPENEDX_RELEASE`, `BTR_TEST_REF`, `DOMAINS`, `LMS_BASE_URL` from
  the environment and the checked-out commit from `git rev-parse HEAD`.
- `a11y.ts` — pure aggregation (`summarizeA11yViolations`) that rolls per-scan
  violations up per rule (worst impact first; de-duplicated across retries).
- `a11y-reporter.ts` — the always-on reporter that reads each test's
  `a11y-violations-*` attachments (from `checkA11y`) and writes the consolidated
  `test-results/a11y-violations.json` — the working list of accessibility
  violations, tagged failing / baselined / below-threshold with the pages they
  appear on.
- `redact.ts` / `redact-reporter.ts` — mask credentials in failures. Playwright
  prints a failed API request's headers and redirect URLs in its error, session
  cookies and OAuth codes included. This reporter is **first** in the list and
  masks the error, and the failure's `error-context.md`, before any other
  reporter reads them. Not covered: traces (`--trace off` records none), text a
  test prints itself, and a run whose `--reporter` replaces the list.
- `timing.ts` — pure shaping (`flattenSteps`, `testRowsToCsv`, `stepRowsToCsv`)
  of per-attempt test and step timings into flat CSV rows. No Playwright types,
  so it is unit-tested directly.
- `timing-reporter.ts` — the always-on reporter that writes two CSV files made
  for import into a spreadsheet or database:

  | File                             | One row per                                                                                                                                                          |
  | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `test-results/timings-tests.csv` | test **attempt** (retries kept, told apart by `retry`): project, file, title, BTR `test_ids`, tags, status, expected status, worker, start time, duration, CI shard. |
  | `test-results/timings-steps.csv` | recorded **step** at any depth: category (`pw:api`, `expect`, `hook`, `fixture`, `test.step`), ancestry `path`, failed flag, start time, duration, CI shard.         |

  Every row carries `run_started_at` (ISO, UTC) and `base_url`, so files from
  many runs append into one table and compare across time and targets. Nothing
  is measured here — Playwright records all of it for the HTML report; the
  reporter only reshapes it. The step file is verbose by default (every
  `pw:api` call); pass `stepCategories: ['test.step', 'hook']` in
  `playwright.config.ts` for a coarser file.

## Policy

All reporters write **local files only**. Uploading them is a CI-only
concern. In CI each job running the suite (the shared `run-suite` composite
action, one job per shard) also writes a Playwright **blob report**, and the
`report-suite` action combines the blobs with `playwright merge-reports
--config merge.config.ts`. That replays every shard's results through the same
reporters (`reporters.ts`, shared by `playwright.config.ts` and
`merge.config.ts`), so the merged `btr-coverage.json`, `btr-run.json`,
`a11y-violations.json` and `timings-*.csv` have the shape a one-job run writes.
`report-suite` uploads them as a `suite-reports-*` build artifact alongside the
HTML report. The timing rows carry a `shard` column (the shard's
`RUN_ID_SUFFIX`, e.g. `d2`, taken from the config `metadata` that each shard's
projects keep through the merge), since worker indexes repeat across shards; a
merged `timings-tests.csv` has one set of `setup` rows per shard, since each
shard signs in its own roles.

**Several CI profiles in one merge.** A release's merge can hold the same test
from more than one profile (`.ci/profiles.json`). For example, the test is
skipped in `default` for a capability that only `extended` declares. Each
profile's blob gives the test its own id, so the coverage and run-detail
summaries collapse by title (`project › spec › test`) with `acrossProfiles`:

- A profile that ran the test beats one that skipped it.
- Among the profiles that ran it, the worst result wins, and the note names that
  profile if their results differ.
- A test skipped everywhere keeps its first skip.

The reported profile's attempts and time are the ones counted. Every
`btr-run.json` test row records the `profile` and `shard` it came from, from the
config `metadata` (`CI_PROFILE`, `RUN_ID_SUFFIX`; `project.ts`). Both are
optional, so reports written before profiles existed still publish. The HTML
report keeps one entry per profile. The a11y summary already de-duplicates
identical occurrences.

Publishing `btr-run.json` to the **BTR results sheets** (below) is a separate,
opt-in CI step. It runs only from `schedule` and `workflow_dispatch` runs, never
from PR/push runs (the `ci.yml` calls of `run_tests_tutor.yml`), and locally only
against a throwaway sheet. Automated results never go into the manually
maintained BTR sheet: they live in their own per-release spreadsheets that the
BTR sheet can reference.

Infrastructure projects (`setup`, `unit`) are excluded from coverage so the
numbers reflect the user-facing scenarios the BTR plan tracks. Note this relies
on the suite's own tests (`tests/conventions`, `tests/accounts`, …) being tagged
`@unit` so they land in the `unit` project; an untagged infrastructure test would
count as unannotated coverage.

## Publishing to the BTR results sheets

`scripts/publish-btr-sheet.mts` (with `scripts/btr-sheet/`) reads
`test-results/btr-run.json` and writes it to a Google Sheet through the Sheets
v4 REST API, authenticating as a **service account** (RS256 JWT signed with
`node:crypto`; no SDK, no new dependencies). It runs natively on Node 24.

**One spreadsheet per Open edX release.** Each sheet has:

| Tab              | Content                                                                                                                                                                                                                                                               |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Latest`         | The most recent unfiltered, default-branch run: a header block (run link, workflow, release, target, ref, commit, start, duration, totals, overall result, filter) then one row per BTR case — ID, verdict, spec(s), test(s), notes, duration (s), attempts, project. |
| `Runs`           | Append-only index, one row per published run, linking to its tab. The source for trends.                                                                                                                                                                              |
| `<timestamp>`    | A copy of the run's content, named `2026-09-15 09h14 UTC` (plus ` · <environment>` for external targets). Kept forever.                                                                                                                                               |
| `_meta` (hidden) | Schema version, the release the sheet was bootstrapped for, when, and by which publisher version.                                                                                                                                                                     |

The first publish **bootstraps** an empty sheet (creates the tabs, freezes the
headers, titles an untitled spreadsheet `Open edX e2e BTR results — <release>`,
removes the empty default `Sheet1`). Every later publish checks `_meta.release`
and refuses to write a run for another release.

**Configuration** (repository, fork, or provider deployment — all the same):

| Where         | Name                      | Value                                                                                                                                                         |
| ------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Secret        | `BTR_SHEET_CREDENTIALS`   | The service account's JSON key, verbatim. Repository-wide, or on an Environment. Unset = warn and skip the publish.                                           |
| Variable      | `BTR_SHEET_URL_<RELEASE>` | The sheet URL for that release, name upper-cased (`BTR_SHEET_URL_VERAWOOD`). Unset = no publish. An Environment-scoped variable overrides the repository one. |
| Sheet sharing | —                         | Each sheet shared with the key's `client_email` as **Editor**.                                                                                                |

The publisher reads the key from the environment only: `BTR_SHEET_CREDENTIALS`,
or a path to the key file in `BTR_SHEET_CREDENTIALS_FILE` for local runs.
Neither the `run-suite` action nor the workflows take a credential input, and
with neither variable set the publisher prints a `::warning::`, writes nothing
to the spreadsheet and exits 0 — the suite's own result stands, and the publish
can be redone from the artifact once the secret exists.

**Which runs publish.** `run_tests_tutor.yml` on `schedule`/`workflow_dispatch`
(the release is the workflow's own); `run_tests_external.yml` when the
`openedx_release` input is set. Both accept a `btr_sheet_url` input as a manual
override. Filtered runs (`domains`/`features`/`exclude_features`) and runs of a
`test_ref` other than the default branch still get a run tab and a `Runs` row
but do **not** overwrite `Latest`. Nor does an incomplete sharded run: when a
Tutor shard dies before its suite runs, it uploads no blob report, and the
merge job, finding fewer blobs than the matrix has shards, publishes the
shards that did run to their own tab, leaves `Latest` alone and fails. The
workflow's job summary links the new tab.

**`Export`, for a BTR test-plan sheet.** A publish that replaces `Latest` also
rewrites `Export`: one row per case in A:F (`BTR Test ID`, `E2E Result`,
`E2E Manual Check`, `E2E Notes`, `E2E Test Run URL`, `E2E Plan Hash`) and the
run it came from in G:H. A test-plan sheet pulls it in with one
`=IMPORTRANGE("<this sheet's URL>", "Export!A:H")` on a hidden tab and looks
each row up by test id, so the publisher never writes to the plan sheet. The
column order is a contract with those formulas: append, never reorder. The
plan sheet's side (the import, the lookup formulas and the Apps Script in
`scripts/btr-sheet/apps-script/`) is set up as
[`docs/btr_test_plan_sheet.md`](../../docs/btr_test_plan_sheet.md) describes.

- **E2E Result** is the run's verdict (`verified` / `partial` / `unverified` /
  `failed`), with one difference from `Latest`: a case held for a known
  product defect reads `failed`, and its note names the defect. The run counts
  those as held back so the build stays green, which a tester would read as
  "nothing wrong found". Held for a defect means a `test.fail()` that duly
  failed, or a `test.fixme()` whose reason leads with a finding id
  (`knownGap('PLAT-008: …')`). An `issue(...)` link does not decide it. A fixme
  for something the suite lacks stays `partial` / `unverified`: start its
  reason with "Suite gap" if it has to lead with a finding. A case that failed
  only because a `test.fail()` unexpectedly passed reads `unverified`, with the
  stale-marker note.
- **E2E Manual Check** is `no` when the result settles the case, no test of it
  disputes the sheet, and the case is not listed in the "Cases needing a manual
  check" table of [`docs/coverage_gaps.md`](../../docs/coverage_gaps.md), which
  the publisher reads from the checkout (`--coverage-gaps`). Otherwise it is
  `yes`. Two results settle a case: `verified`, and `failed` where the run
  watched a known defect fail (a `test.fail()` that duly failed) and nothing
  failed unexpectedly. A `partial` or `unverified` case is never settled; nor is
  an unexplained failure, which may be the suite's own, or a defect held by a
  `test.fixme()`, which never ran and so cannot say when the defect is fixed,
  even beside a defect the run did watch fail. A
  plan sheet can take a `no` row's result as the case's verdict (passed or
  failed) without a tester; a settled row listed in the table still asks for
  one. A disputed test says so in its note whether it passed or failed. A missing or malformed table is a
  `::warning::`, not a failure.
- **E2E Notes** leads with that table's reason (`manual check (wording): …`),
  then the run's notes, shortened: a capability skip reads
  `not run in CI: needs <capability>`.
- A case the table lists as `no test` gets a row (`unverified`) so the plan
  sheet can say why; a case in neither has no row and takes the lookup's
  default.
- **E2E Plan Hash** is the hash of the case's test-plan row as the tested
  commit locked it in `.ci/btr-test-plan/<plan>.json`: the wording these specs
  were written against (see DEVELOPER.md, "When the BTR test plan sheet
  changes"). `<plan>` is the release's `testPlan` in
  `.ci/openedx-releases.json`, or the release's name; `--test-plan` overrides
  the path. A plan sheet that computes the same hash over its own row can mark
  the rows reworded since the specs were written. The hash is the first 16 hex
  characters of the SHA-256 of `JSON.stringify([id, title, setup, description])`
  over the normalized cells (`normalizeCell` in `scripts/btr-sheet/drift.mts`).
  The column is empty when the release has no lock file, with a `::notice::`.

**Tab order.** `Latest`, `Runs`, the hidden `_meta` and `Export` come first, then the run
tabs newest first, then any tab a person added. Every publish puts the tabs
back in that order, so a sheet from before this rule (run tabs oldest first) is
reordered by its next publish, and re-publishing an old run files its tab by
date rather than at the front. A run tab is recognised by its title starting
with the UTC stamp (`2026-09-15 09h14 UTC`); no tab is ever deleted. The `Runs`
index stays oldest first.

**Re-publishing from an artifact** (a failed publish, or a sheet rebuilt later):
download `btr-run.json` from the run's `suite-reports-*` artifact, then

```sh
BTR_SHEET_CREDENTIALS_FILE=/path/to/key.json npm run btr:publish -- \
  --release verawood --sheet 'https://docs.google.com/spreadsheets/d/<id>/edit' \
  --from ./btr-run.json [--update-latest false] [--environment staging]
```

The same command is how to develop against a throwaway sheet; a local run shows
`Run: local` in the header so it is unmistakable in `Runs`.

## Usage

```ts
import { testId } from '../../../src/reporting';

test(
  'signs in with valid credentials',
  { tag: '@smoke', annotation: testId('TC-00003') },
  async ({ page }) => {
    /* ... */
  },
);
```
