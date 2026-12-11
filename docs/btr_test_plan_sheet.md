# Showing e2e results in a BTR test-plan sheet

The BTR working group tests a release from a Google Sheet, one row per case
(`TC-00001`, ...). This is how that sheet is set up to show, beside each case,
what the e2e suite found on its last run: whether the case passed, whether a
person still has to check it, why, and whether the case has been reworded since
the specs were written against it.

It records everything done to bring the Willow test sheet's development copy to
its current state, in the order it was done, so the same steps can be repeated
on the release's real sheet and on the next release's.

## How the pieces fit

```
this repo, per run of `main`              results sheet (ours)          test-plan sheet (the BTR WG's)
─────────────────────────────             ─────────────────────         ──────────────────────────────
btr-run.json ──┐
coverage_gaps ─┼─► publish-btr-sheet ──►  Export tab, A:H  ──────────►  `_e2e` tab  (one IMPORTRANGE)
test-plan lock ┘                                                            │ lookup by Test ID
                                                                            ▼
                                                                        E2E columns in the tests tab
                                                                            │ bound Apps Script
                                                                            ▼
                                                                        Pass/Fail, Status, colours
```

- **The suite never writes to the test-plan sheet.** The publisher writes only
  to the results sheet, with a service account that has no access to the
  test-plan sheet. The test-plan sheet _pulls_: one `IMPORTRANGE`, then lookups
  by test id, so a tester sorting or adding rows cannot misplace a result.
- **Everything that changes the test-plan sheet is listed on this page**, and is
  done by a person with edit rights, or by the Apps Script that person installs.
- `Export`'s columns are described in
  [`src/reporting/README.md`](../src/reporting/README.md#publishing-to-the-btr-results-sheets).
  Their order is a contract with the formulas below.

## What a wired sheet has

Checked on the Willow development copy on 2026-12-10. Column letters are that
sheet's; the Apps Script and the drift check find columns by header text.

| Where                    | What                                                                                  | Set up in |
| ------------------------ | ------------------------------------------------------------------------------------- | --------- |
| Tab `_e2e`               | `A1`: the `IMPORTRANGE` of the results sheet's `Export!A:H`                           | step 2    |
| Tests tab, column B      | `E2E Result`: `verified` / `partial` / `unverified` / `failed`                        | steps 1, 3 |
| Tests tab, columns W:Y   | `E2E Manual Check` (`yes` / `no`), `E2E Notes`, `E2E Test Run` (link to the run)      | step 3    |
| Tests tab, `B2`          | Which run the results are from: `e2e on main · run 47786495505 · 2026-12-07 · eb9f8f7` | step 3    |
| Tests tab, freeze        | Extended by one column, so the result stays in view with the id and title             | step 1    |
| Column B, colours        | Three conditional-format rules, installed by the script                               | step 5    |
| `Pass/Fail` and `Status` | Filled by the script where the run gives a verdict and no manual check is needed, each with a note | step 5 |
| Trigger                  | The script syncs `Pass/Fail` every 6 hours                                            | step 5    |

On that date the copy showed 555 cases: 508 verified, 7 partial, 19
unverified, 21 failed; 145 asking for a manual check; and 410 `Passed` /
`Completed` written by the script.

Not on the development copy yet: the reworded-case check (step 6). It needs a
publish from a commit that has the test-plan lock file.

## Before you start

- **The results sheet has an `Export` tab.** It appears with the first
  complete, unfiltered default-branch run that publishes to the sheet (see
  "BTR results sheets" in the [README](../README.md#btr-results-sheets)).
- **You can edit the protected parts of the tests tab.** On the Willow sheet,
  anyone with the link can fill in the tester columns, but inserting a column
  and editing the header row are limited to the people its protection names.
  Step 1 has to be done signed in as one of them.
- **Work on a copy first** (File → Make a copy), and wire the copy to a copy of
  the results sheet if the real one is not publishing yet. Moving the copy over
  to the real results sheet later is one URL (step 7).
- **Formula separators.** The formulas below use `,` between arguments. A sheet
  whose locale writes decimals with a comma (the Willow sheet's does) wants `;`
  instead: `VLOOKUP(A4:A1000; '_e2e'!A:E; 2; 0)`. The `;` inside `{"header"; ...}`
  stays as it is in both.

## 1. Insert the `E2E Result` column

The result goes in a new column B, beside the test id, so it is visible
without scrolling. This is the only step that moves existing columns, so it is
done first and checked before anything else.

1. Download the sheet as `.xlsx` (the baseline), and note the `Dashboard`
   tab's numbers.
2. Insert one column to the right of A. Put `E2E Result` in `B3` for now.
3. Check that nothing else moved:
   - Every `Dashboard` number is unchanged.
   - No `#REF!`, `#N/A`, `#VALUE!` or `#NAME?` on any tab (Edit → Find and
     replace, search all sheets).
   - The row 1 and 2 completion figure and progress bar still show.
   - The `Date Tested` date picker still opens on a double-click.
   - Set one row to `Completed` / `Passed`, confirm the Dashboard counts move,
     then undo. The Dashboard reads those columns, and they are empty on a
     fresh sheet, so "unchanged" alone proves little.
4. Extend the column freeze by one, so it still ends where it did.

Sheets moves plain cell references, dropdowns, conditional formats, protected
ranges and filters with their columns. It does not rewrite a column named as
text (`INDIRECT("N4:N")`, `QUERY(..., "select Col14")`, a fixed `VLOOKUP`
index) or a script that addresses columns by number. Nothing on the Willow
sheet needed changing. If a sheet has one of these and it cannot be changed,
put `E2E Result` at the end with the other columns instead; the formulas and
the script work either way.

## 2. Import the results

1. Add a tab named `_e2e`.
2. In `_e2e!A1`:

   ```
   =IMPORTRANGE("<the results sheet's URL>", "Export!A:H")
   ```

3. Click the cell's **Allow access** prompt. It appears once per sheet copy,
   and any editor of the test-plan sheet can accept it, because the results
   sheet is readable by anyone with the link.

`A:F` is the table, one row per case; `G:H` is the run it came from. Importing
`A:H` therefore already includes `E2E Plan Hash` (column F) for step 6. The tab
can be hidden once it shows data.

## 3. Add the lookup columns

Each column is one formula in the header row that writes its own header and
fills the column below it. Put them in the tests tab, in `B3` and in the first
three free columns to the right of the last one (`W3`, `X3` and `Y3` on the
Willow sheet):

```
B3  ={"E2E Result"; IF(A4:A1000="", "", IFNA(VLOOKUP(A4:A1000, '_e2e'!A:E, 2, 0), "unverified"))}
W3  ={"E2E Manual Check"; IF(A4:A1000="", "", IFNA(VLOOKUP(A4:A1000, '_e2e'!A:E, 3, 0), "yes"))}
X3  ={"E2E Notes"; IF(A4:A1000="", "", IFNA(VLOOKUP(A4:A1000, '_e2e'!A:E, 4, 0), "no automated test"))}
Y3  ={"E2E Test Run"; IF(A4:A1000="", "", HYPERLINK(IFNA(VLOOKUP(A4:A1000, '_e2e'!A:E, 5, 0), '_e2e'!$H$3), "run " & '_e2e'!$H$2))}
```

Then:

1. In `B2`, `='_e2e'!H7`, so testers see which run the results are from and
   that they come from `main`.
2. Remove the data validation the new columns inherited from their neighbour
   (on the Willow sheet, `W:Y` took the `Retested?` dropdown).
3. Protect column B and the three trailing columns (Data → Protect sheets and
   ranges; "show a warning" is enough). A value typed into any data cell of
   one of these columns blanks the whole column, with `#REF!` in its header,
   until it is deleted.
4. Optional: a saved filter view "Needs manual testing", on
   `E2E Manual Check` = `yes`.

A case the run has no row for reads `unverified` / `yes` / `no automated
test`, which is the safe default for a case added to the sheet after the specs
were written.

## 4. Check the columns against `Export`

- Every case row has a result: the count of non-empty `E2E Result` cells
  equals the count of test ids.
- The counts of each `E2E Result` and of `E2E Manual Check` = `yes` match the
  `Export` tab's.
- Sort the tab by another column: each result stays with its id.
- `B2` names the same run as the results sheet's `Latest` tab.

## 5. Install the Apps Script

The script is
[`scripts/btr-sheet/apps-script/test-plan-e2e.gs`](../scripts/btr-sheet/apps-script/test-plan-e2e.gs).

1. In the test-plan sheet: Extensions → Apps Script. Replace the editor's
   contents with the file's, and set `SHEET_NAME` at the top to the tests tab's
   name (`WILLOW TESTS`). Save.
2. Reload the sheet. An **E2E** menu appears. The first action you run asks you
   to authorise the script for this spreadsheet.
3. Run, in this order:

   | Menu item                                 | What it does                                                                     | How often |
   | ----------------------------------------- | -------------------------------------------------------------------------------- | --------- |
   | Apply E2E colours                         | Installs the colour rules on `E2E Result`, ahead of any rule already there       | once; again after a script update |
   | Sync Pass/Fail with the e2e run           | Writes the run's verdicts (below)                                                | once by hand, to see the result |
   | Sync Pass/Fail every 6 hours (run once)   | Adds the time trigger that repeats the sync                                      | once      |
   | Adopt earlier e2e passes (run once)       | Only for a sheet an earlier version of the script filled (see "Updating the script") | once, if it applies |

### What the sync writes

For a row whose `E2E Manual Check` is `no`:

| `E2E Result` | `Pass/Fail` | `Status`    |
| ------------ | ----------- | ----------- |
| `verified`   | `Passed`    | `Completed` |
| `failed`     | `Failed`    | `Completed` |

- **Only rows nobody has started**: `Pass/Fail` empty, and `Status` empty or
  `Not started`.
- **Never a row that asks for a manual check.** It is not complete until a
  person has looked.
- **Each `Pass/Fail` cell it fills gets a note** naming the value written. The
  note is how the script knows the verdict is its own.
- **It follows later runs.** If a run changes the verdict, the cells change
  with it, and they are emptied when the case starts asking for a manual check.
  This happens only while the cells still read what the script wrote.
- **A tester's change wins.** Once someone changes `Pass/Fail` or `Status`, or
  deletes the note, the script leaves the row alone and removes its note.
- **A broken import changes nothing.** While `E2E Result` shows no results at
  all (still loading, or access lost), the sync does nothing rather than empty
  the column.

### The colours

Okabe-Ito colours, which stay distinct under the common forms of colour
blindness and keep black text readable.

| Cell                                    | Colour               | Meaning                                              |
| --------------------------------------- | -------------------- | ---------------------------------------------------- |
| `E2E Result` = `failed`                 | vermillion `#D55E00` | The suite found a defect, or holds the case for one  |
| `verified`, and `Pass/Fail` is `Passed` | sky blue `#56B4E9`   | Done                                                 |
| `verified`, and `Pass/Fail` is not `Passed` | yellow `#F0E442` | Passed in e2e; a person still has to look            |
| id, title, setup notes, description     | orange `#E69F00`     | Reworded since the specs were written (step 6)       |

## 6. Mark the cases reworded since the specs were written

`Export` column F, `E2E Plan Hash`, is each case's hash in the test-plan lock
file of the commit the run tested (see "When the BTR test plan sheet changes"
in [DEVELOPER.md](../DEVELOPER.md)). The script computes the same hash over
the row as it reads now. Where the two differ, the specs were written against
other wording than the sheet has today.

1. Wait for a publish that fills column F: `_e2e!F2` holds a 16-character
   hash, not an empty cell.
2. Add two columns to the right of the others, with these in the header row:

   ```
   Z3   ={"E2E Plan Hash"; IF(A4:A1000="", "", IFNA(VLOOKUP(A4:A1000, '_e2e'!A:F, 6, 0), ""))}
   AA3  E2E Live Hash
   ```

   `E2E Live Hash` is plain text; leave the cells under it empty.
3. Run E2E → **Install the reworded-case check**. It puts one formula under
   `E2E Live Hash`, `=E2E_PLAN_HASH(A3:H)` over the test-plan columns, which
   fills the column and recalculates when any of those cells changes. It also
   adds the orange rule.
4. Check: every row with a plan hash shows the same value under
   `E2E Live Hash`, and nothing is orange. Change one word of a description:
   the row's four cells turn orange. Undo.
5. Both columns can be hidden.

A case is marked only when the suite has a hash for it. A case with no spec
has no `Export` row and is never marked. The `Daily housekeeping` workflow
reports the same differences as an issue in this repository; the colours are
for the people working in the sheet.

The two hashes agree only if the script cleans a cell up exactly as the suite
does. `tests/reporting/plan-sheet-script.spec.ts` runs the script file against
the suite's code on every case in the lock file, so a change to either side
that forgets the other fails the build.

## 7. Moving to the real sheets

- **Development copy to the real results sheet**: change the URL in `_e2e!A1`
  and click **Allow access** again.
- **The release's real test-plan sheet**: repeat steps 1 to 6 there. Before
  step 1, check that the test id is still in column A and ask the BTR working
  group whether anything outside the sheet reads its columns by position
  (another sheet's import, a script of theirs, an `.xlsx` consumer).
- **After the release branch is cut**: `main` drifts away from the release.
  Give the release its own entry in `.ci/openedx-releases.json`, its own
  results sheet and `BTR_SHEET_URL_<RELEASE>` variable, then point `_e2e!A1` at
  that sheet.
- **The next release's sheet**: lock its test plan
  (`npm run btr:drift -- --release <name> --update --sheet <url>`), then follow
  this page with the new tab name in `SHEET_NAME`.

## Updating the script

Paste the new file over the old one in the Apps Script editor and reload the
sheet. Then:

- Run **Apply E2E colours** again if the colour rules changed.
- If the sheet was filled by a version that wrote passes without a note, or
  with the note "Set by the e2e run. Emptied again if a later run no longer
  verifies this case.", run **Adopt earlier e2e passes** once. It gives those
  passes the current note, so the sync can change them when a later run says
  otherwise. Without it they are treated as a tester's and never touched. A
  pass with a date tested, a comment, or any other note is left alone.

## What to keep in mind

- **`verified` means "passes on `main` in CI"**, on a nightly Tutor install. It
  does not mean "passes on the release sandbox" the testers use. `B2` says
  which run and commit the results are from.
- **Results change twice a week** with the scheduled run, and the import lags
  the publish by up to an hour. An incomplete or filtered run does not replace
  `Export`, so the previous results stay, with their date.
- **An `.xlsx` download freezes the values**, which makes it a usable snapshot.
- **`E2E Manual Check` is only as current as
  [`coverage_gaps.md`](coverage_gaps.md)**, the hand-maintained table behind
  it: a case with passing tests reads `no` unless that table lists it. The
  `Daily housekeeping` workflow proposes changes to the table when a listed
  case's tests change; see "Refreshing the coverage-gaps table" in
  [DEVELOPER.md](../DEVELOPER.md).
