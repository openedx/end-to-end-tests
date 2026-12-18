# The E2E columns in the BTR test sheet: a guide for testers

The release test sheet shows, beside each test case, what an automated
end-to-end test suite found for it, and fills in some rows on its own. This
page explains what the columns mean, which rows are filled in for you, and how
to keep or override a value.

In short:

- Filter `E2E Manual Check` to `yes`. Those are the cases that need a person.
- Read `E2E Notes` before you test. It often says exactly which part to check.
- Change any `Pass/Fail` or `Status` you disagree with. Your change is kept.
- If you tested a case and agree with what was filled in, delete the note on
  its `Pass/Fail` cell so the value stays.

## Where the results come from

The suite in this repository drives a real browser through Open edX the way a
tester would. It runs every Monday and Friday at 09:00 UTC.

**It runs against an automated install of the `main` branch, not against the
release sandbox you test on.** A case that is `verified` passed on `main` in
that run. Cell `B2` of the tests tab names the run and its date, for example
`e2e on main · run 47786495505 · 2026-12-07 · eb9f8f7`.

After a run, the sheet takes up to an hour to show the new results. The rows
that are filled in for you follow within the next six hours.

## The four E2E columns

| Column             | What it tells you                                               |
| ------------------ | --------------------------------------------------------------- |
| `E2E Result`       | What the automated tests found for the case                     |
| `E2E Manual Check` | `yes` if a person still needs to test it, `no` if not           |
| `E2E Notes`        | Why: what was not checked, or which defect was found            |
| `E2E Test Run`     | A link to the run the result came from                          |

These columns are formulas. Please do not type into them: a value typed into
one cell blanks the whole column until it is deleted again.

## What each result means

| `E2E Result` | Meaning                                                                    |
| ------------ | -------------------------------------------------------------------------- |
| `verified`   | Every automated test for the case passed                                   |
| `partial`    | Some tests passed; others could not run on this install or are held back   |
| `unverified` | Nothing could be checked automatically, or there is no automated test      |
| `failed`     | A test failed, or the case is held for a known product defect              |

A `failed` result is not always news. Most are defects that are already
reported, and `E2E Notes` names the defect. The known ones are listed in
[`findings.md`](findings.md).

## When a manual check is needed

`E2E Manual Check` is `no` only when all three of these are true:

1. The result settles the case. It is `verified`, or it is `failed` because
   the run watched a known defect fail.
2. The automated tests cover everything the case asks for.
3. The tests do not disagree with how the case is worded.

In every other situation it is `yes`, and `E2E Notes` says why. The common
reasons:

| `E2E Notes` starts with            | What it means for you                                                        |
| ---------------------------------- | ---------------------------------------------------------------------------- |
| `manual check (partial)`           | The tests cover part of the case. The note says which part is left.          |
| `manual check (wording)`           | The case expects specific text on screen, which the tests do not read.       |
| `manual check (visual)`            | The case asks for a judgement by eye.                                        |
| `manual check (email)`             | The case expects an e-mail that no test reads.                               |
| `manual check (no test)`           | Nothing automated exists for the case.                                       |
| `manual check (gap)`               | The tests pass but leave out an area nobody has automated yet. The note says which. |
| `disputed`                         | The product behaves differently from the case's wording, apparently on purpose. Check whether the case should be reworded. |
| `not run in CI: needs …`           | The automated install lacks a feature the case needs.                        |
| `fixme`                            | The test is held back and did not run.                                       |
| `failed`                           | A test failed for a reason nobody has explained yet. It may be a real regression or a fault in the test. |
| `UNEXPECTED PASS`                  | A test that was expected to fail on a known defect passed: the defect looks fixed. Worth confirming on the sandbox. |

The list behind the `manual check (…)` notes is kept by hand in
[`coverage_gaps.md`](coverage_gaps.md).

## What is filled in for you

Where `E2E Manual Check` is `no` and nobody has started the row, the sheet
fills in two cells:

| `E2E Result` | `Pass/Fail` | `Status`    |
| ------------ | ----------- | ----------- |
| `verified`   | `Passed`    | `Completed` |
| `failed`     | `Failed`    | `Completed` |

"Nobody has started" means `Pass/Fail` is empty and `Status` is empty or
`Not started`.

A row is never filled in when:

- it asks for a manual check, or
- `Pass/Fail` already has a value, or
- `Status` is `In progress`, `Blocked` or `Completed`.

`Assigned To` is not looked at. A row you have put your name on but not
started is filled in like any other. Set `Status` to `In progress` when you
claim a row if you want it left for you.

## How the sheet knows a value is its own

Each `Pass/Fail` cell the sheet fills in gets a note (hover over the cell to
read it). The note is the marker. A row counts as filled in automatically
only while all three of these hold:

1. The note is still on the `Pass/Fail` cell.
2. `Pass/Fail` still reads what the note says was written.
3. `Status` still reads `Completed`.

While they hold, the row follows the automated runs:

- If a later run changes the verdict, `Pass/Fail` changes with it.
- If a later run starts asking for a manual check, both cells are emptied.

As soon as one of the three stops holding, the note is removed and the row is
never changed automatically again.

## Keeping or changing a value

| You want to                                       | Do this                                              | What happens                                           |
| ------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------ |
| Overrule an automatic `Passed` or `Failed`        | Change `Pass/Fail`                                   | Your value is kept, whatever later runs say            |
| Confirm an automatic value after testing yourself | Delete the note on the `Pass/Fail` cell              | The value is kept, whatever later runs say             |
| Take over a row that was filled in                | Set `Status` to `In progress`                        | Both cells are left to you                             |
| Stop a row being filled in at all                 | Set `Status` to `In progress` before it is filled    | The row is never filled in                             |
| Record your own result on an empty row            | Fill in `Pass/Fail`                                  | The row is never touched                               |

Two things that do **not** work the way you might expect:

- **Agreeing without changing anything is not recorded.** If you test a case,
  agree with the automatic `Passed`, and leave the row as it is, the row still
  follows the automated runs. A later run can turn it to `Failed` or empty it.
  Delete the note to make the value yours.
- **Clearing the cells does not hold a row open.** If you empty both
  `Pass/Fail` and `Status` on a filled-in row, it looks unstarted again and is
  filled in again within a few hours. Set `Status` to `In progress` instead.

One rare case: the update that fills rows in takes a few seconds. An edit made
to the same cell in those seconds can be overwritten. If a value you just
typed is gone, type it again.

## The colours

The colours are chosen to stay distinct under the common forms of colour
blindness.

| Where                                       | Colour      | Meaning                                                    |
| ------------------------------------------- | ----------- | ---------------------------------------------------------- |
| `E2E Result`                                | Blue        | `verified`, and `Pass/Fail` reads `Passed`. Done.          |
| `E2E Result`                                | Yellow      | `verified` in e2e, but `Pass/Fail` is not `Passed`: a person still has to look |
| `E2E Result`                                | Red-orange  | `failed`                                                   |
| Test id, title, setup notes and description | Orange      | The case was reworded after the automated tests were written against it, so the result may not match the new wording |

`partial` and `unverified` have no colour. The orange marking appears only on
sheets where that check has been switched on.

## What to keep in mind

- **`verified` means "passed on `main` in the automated install"**, not
  "passed on the sandbox". For a case that matters to the release, a quick
  look on the sandbox is still worth it.
- **Results change twice a week.** A run that did not finish, or that ran only
  part of the suite, does not replace the results: the previous ones stay,
  with their date in `B2`.
- **The manual-check list is kept by hand.** It can lag behind a new test or a
  reworded case. If a note is wrong, or a case marked `no` clearly needs a
  person, say so (below).

## Something looks wrong

- If the E2E columns are empty or show `#REF!`, someone has probably typed
  into one of them. Look for a stray value in the column and delete it.
- If a result or a note is wrong for a case, open an issue in
  [openedx/end-to-end-tests](https://github.com/openedx/end-to-end-tests/issues)
  with the test id and what you saw on the sandbox.
- How the sheet is wired up is described in
  [`btr_test_plan_sheet.md`](btr_test_plan_sheet.md).
