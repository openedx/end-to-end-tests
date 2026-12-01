/**
 * BTR test-plan sheet: E2E helpers. A bound Apps Script: paste it into the
 * test-plan sheet under Extensions → Apps Script. docs/btr_test_plan_sheet.md
 * has the whole setup, of which this is one step. Set SHEET_NAME below to the
 * release's tab.
 *
 * It only ever touches the sheet it is bound to, and there only what is
 * listed here. Nothing in the e2e suite's own code writes to a test-plan
 * sheet.
 *
 * 1. markE2EPasses: writes the e2e verdict into "Pass/Fail" and "Status" on
 *    every row whose "E2E Manual Check" is "no": "Passed" / "Completed" where
 *    "E2E Result" is "verified", "Failed" / "Completed" where it is "failed".
 *    A row that asks for a manual check is never written: it is not complete
 *    until a tester has looked. Nor is a row someone has started ("Pass/Fail"
 *    filled, or "Status" other than empty or "Not started").
 *    Each "Pass/Fail" cell it fills gets a note naming the value written.
 *    When a later run changes the verdict, the cells follow it (a pass becomes
 *    a fail, or both are emptied once the case asks for a manual check), but
 *    only while they still read what the script wrote: a verdict a tester
 *    changed is kept.
 *    adoptE2EPasses, run once, gives that note to the passes an earlier
 *    version of this script wrote without one, or with its older wording.
 * 2. applyE2EColours: colours the "E2E Result" cell: "failed" for a failed
 *    case; for a verified one, "complete" when "Pass/Fail" is "Passed" and
 *    "note" when it is anything else. Other results are left as they are.
 * 3. installE2EDriftCheck: marks the cases reworded since the e2e specs were
 *    written. The results sheet's Export tab carries, per case, a hash of the
 *    row as the suite locked it ("E2E Plan Hash", column F). E2E_PLAN_HASH
 *    computes the same hash over the row as it reads now, into "E2E Live
 *    Hash"; where the two differ, the row's id, title, setup notes and
 *    description cells are coloured.
 *
 * Columns are found by their header text in row 3, not by letter, so the
 * script survives a column being inserted or moved.
 *
 * normalizeCell_ and caseHash_ must stay the same as normalizeCell and
 * hashCase in scripts/btr-sheet/drift.mts. tests/reporting/plan-sheet-script.spec.ts
 * runs this file against them, so change both in one commit.
 */

const SHEET_NAME = 'WILLOW TESTS';
const HEADER_ROW = 3;

const HEADERS = {
  result: 'E2E Result',
  manual: 'E2E Manual Check',
  passFail: 'Pass/Fail',
  status: 'Status',
};

/**
 * Columns of the drift check, looked up apart from HEADERS so the two actions
 * above keep working on a sheet without them. The test-plan columns are found
 * by how their header starts, as the suite's own reader finds them.
 */
const DRIFT_HEADERS = {
  planHash: 'E2E Plan Hash',
  liveHash: 'E2E Live Hash',
};
const PLAN_HEADER_PREFIXES = {
  id: 'test id',
  title: 'test title',
  setup: 'test setup notes',
  description: 'test description',
};

/** The value the Pass/Fail dropdown and the Dashboard use for a pass. */
const PASS_VALUE = 'Passed';

/** The value the Pass/Fail dropdown and the Dashboard use for a failure. */
const FAIL_VALUE = 'Failed';

/** The "Pass/Fail" value written for each "E2E Result" that is a verdict. */
const VERDICTS = { verified: PASS_VALUE, failed: FAIL_VALUE };

/** The value the Status dropdown and the Dashboard use for a finished case. */
const COMPLETED_VALUE = 'Completed';

/**
 * The note on a "Pass/Fail" cell this script filled ends with the value it
 * wrote. It is how the script knows the verdict is its own to change, and
 * that nobody has changed it since; deleting the note hands the row to the
 * testers.
 */
const AUTO_NOTE =
  'Set by the e2e run, and changed or emptied when a later run says otherwise. ' +
  'Delete this note to keep the value. Wrote: ';

/**
 * The note an earlier version wrote. It named no value, and that version only
 * ever wrote passes; adoptE2EPasses replaces it with the note above.
 */
const LEGACY_AUTO_NOTE =
  'Set by the e2e run. Emptied again if a later run no longer verifies this case. ' +
  'Delete this note to keep the value.';

function autoNote_(value) {
  return AUTO_NOTE + value;
}

/** The value the note says the script wrote, or '' for any other note. */
function autoValue_(note) {
  return note.indexOf(AUTO_NOTE) === 0 ? note.slice(AUTO_NOTE.length) : '';
}

/** Columns that show a tester worked on the row; optional, by header text. */
const TESTER_HEADERS = ['Date Tested', 'Comments for Passed Tests'];

/** Status values that mean nobody has picked the case up yet. */
const UNSTARTED_STATUSES = ['', 'Not started'];

/**
 * Okabe-Ito colours, chosen to stay distinct under the common forms of colour
 * blindness: they differ in lightness as well as hue, and neither is red or
 * green. Both keep black text readable (contrast above 9:1).
 */
const COMPLETE_COLOUR = '#56B4E9'; // sky blue
const NOTE_COLOUR = '#F0E442'; // yellow
const DRIFT_COLOUR = '#E69F00'; // orange
const FAILED_COLOUR = '#D55E00'; // vermillion

/** Adds an "E2E" menu so the actions can be run by hand. */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('E2E')
    .addItem('Sync Pass/Fail with the e2e run', 'markE2EPasses')
    .addItem('Adopt earlier e2e passes (run once)', 'adoptE2EPasses')
    .addItem('Apply E2E colours', 'applyE2EColours')
    .addItem('Sync Pass/Fail every 6 hours (run once)', 'installE2ETrigger')
    .addItem('Install the reworded-case check', 'installE2EDriftCheck')
    .addToUi();
}

function testSheet_() {
  const sheet = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME);
  if (!sheet) {
    throw new Error('No tab named "' + SHEET_NAME + '".');
  }
  return sheet;
}

/** 1-based column numbers of the columns this script uses, by header text. */
function columns_(sheet) {
  const headers = sheet
    .getRange(HEADER_ROW, 1, 1, sheet.getLastColumn())
    .getDisplayValues()[0]
    .map(function (header) {
      return header.split('\n')[0].trim();
    });
  const columns = {};
  Object.keys(HEADERS).forEach(function (key) {
    const index = headers.indexOf(HEADERS[key]);
    if (index < 0) {
      throw new Error('No "' + HEADERS[key] + '" column in row ' + HEADER_ROW + '.');
    }
    columns[key] = index + 1;
  });
  return columns;
}

/** 1 → A, 26 → Z, 27 → AA. */
function columnLetter_(column) {
  let letter = '';
  let n = column;
  while (n > 0) {
    const remainder = (n - 1) % 26;
    letter = String.fromCharCode(65 + remainder) + letter;
    n = Math.floor((n - 1) / 26);
  }
  return letter;
}

/** The header row's texts, first line only, as columns_ reads them. */
function headerTexts_(sheet) {
  return sheet
    .getRange(HEADER_ROW, 1, 1, sheet.getLastColumn())
    .getDisplayValues()[0]
    .map(function (header) {
      return header.split('\n')[0].trim();
    });
}

/**
 * Keeps "Pass/Fail" and "Status" in step with the e2e run.
 *
 * A row that asks for no manual check gets the run's verdict: "Passed" for
 * "verified", "Failed" for "failed", with "Status" "Completed" and a note on
 * the "Pass/Fail" cell. It is written when nobody has started on the row, and
 * rewritten when the cell still reads what the note says the script wrote.
 * Where the run has no verdict any more (a manual check is asked for, or the
 * result is partial or unverified), those cells are emptied. A cell a tester
 * has changed since only loses the note: the row is theirs.
 *
 * Only those rows' cells are written, cell by cell, so a tester typing
 * elsewhere in the columns at the same moment is never overwritten. Returns
 * the number of rows changed.
 */
function markE2EPasses() {
  const sheet = testSheet_();
  const columns = columns_(sheet);
  const firstRow = HEADER_ROW + 1;
  const rowCount = sheet.getLastRow() - HEADER_ROW;
  if (rowCount < 1) {
    return 0;
  }
  const read = function (column) {
    return sheet.getRange(firstRow, column, rowCount, 1).getDisplayValues();
  };
  const result = read(columns.result);
  const manual = read(columns.manual);
  const passFail = read(columns.passFail);
  const status = read(columns.status);
  const notes = sheet.getRange(firstRow, columns.passFail, rowCount, 1).getNotes();
  const passFailLetter = columnLetter_(columns.passFail);
  const statusLetter = columnLetter_(columns.status);

  // The import is still loading or has lost access: every result is empty or
  // an error. Taking verdicts back on that evidence would wipe the column.
  const loaded = result.some(function (row) {
    return ['verified', 'partial', 'unverified', 'failed'].indexOf(row[0].trim()) >= 0;
  });
  if (!loaded) {
    Logger.log('No e2e results in "' + HEADERS.result + '"; nothing changed.');
    return 0;
  }

  // Cells to write, by the "Pass/Fail" value they get.
  const write = {};
  write[PASS_VALUE] = { passFail: [], status: [] };
  write[FAIL_VALUE] = { passFail: [], status: [] };
  const clearPassFail = [];
  const clearStatus = [];
  const dropNote = [];
  for (let i = 0; i < rowCount; i++) {
    const row = firstRow + i;
    // What the run says the row should read; '' when it gives no verdict.
    const wanted = manual[i][0].trim() === 'no' ? VERDICTS[result[i][0].trim()] || '' : '';
    const pass = passFail[i][0].trim();
    const state = status[i][0].trim();
    const wrote = autoValue_(notes[i][0]);
    if (wrote !== '') {
      if (pass !== wrote || state !== COMPLETED_VALUE) {
        // A tester changed the verdict or the status: the row is theirs now.
        dropNote.push(passFailLetter + row);
      } else if (wanted === '') {
        clearPassFail.push(passFailLetter + row);
        clearStatus.push(statusLetter + row);
      } else if (wanted !== wrote) {
        write[wanted].passFail.push(passFailLetter + row);
      }
    } else if (wanted !== '' && pass === '' && UNSTARTED_STATUSES.indexOf(state) >= 0) {
      write[wanted].passFail.push(passFailLetter + row);
      write[wanted].status.push(statusLetter + row);
    }
  }
  Object.keys(write).forEach(function (value) {
    if (write[value].passFail.length > 0) {
      sheet.getRangeList(write[value].passFail).setValue(value).setNote(autoNote_(value));
    }
    if (write[value].status.length > 0) {
      sheet.getRangeList(write[value].status).setValue(COMPLETED_VALUE);
    }
  });
  if (clearPassFail.length > 0) {
    sheet.getRangeList(clearPassFail).clearContent().clearNote();
    sheet.getRangeList(clearStatus).clearContent();
  }
  if (dropNote.length > 0) {
    sheet.getRangeList(dropNote).clearNote();
  }
  Logger.log(
    'Set ' +
      write[PASS_VALUE].passFail.length +
      ' case(s) to ' +
      PASS_VALUE +
      ' and ' +
      write[FAIL_VALUE].passFail.length +
      ' to ' +
      FAIL_VALUE +
      '; emptied ' +
      clearPassFail.length +
      ' the run gives no verdict for; handed ' +
      dropNote.length +
      ' to the testers.',
  );
  return (
    write[PASS_VALUE].passFail.length + write[FAIL_VALUE].passFail.length + clearPassFail.length
  );
}

/**
 * Run once on a sheet an earlier version of this script filled: puts the
 * script's note on every "Pass/Fail" cell that reads "Passed" with "Status"
 * "Completed", has no note or the earlier version's note, and shows no sign
 * of a tester ("Date Tested" and "Comments for Passed Tests" empty, where the
 * sheet has those columns). markE2EPasses can then change those passes.
 * Whatever the e2e result is now: a case that has failed since is adopted
 * too, and corrected by the next markE2EPasses.
 */
function adoptE2EPasses() {
  const sheet = testSheet_();
  const columns = columns_(sheet);
  const firstRow = HEADER_ROW + 1;
  const rowCount = sheet.getLastRow() - HEADER_ROW;
  if (rowCount < 1) {
    return 0;
  }
  const read = function (column) {
    return sheet.getRange(firstRow, column, rowCount, 1).getDisplayValues();
  };
  const passFail = read(columns.passFail);
  const status = read(columns.status);
  const notes = sheet.getRange(firstRow, columns.passFail, rowCount, 1).getNotes();
  const headers = headerTexts_(sheet);
  const tester = TESTER_HEADERS.map(function (header) {
    return headers.indexOf(header);
  })
    .filter(function (index) {
      return index >= 0;
    })
    .map(function (index) {
      return read(index + 1);
    });
  const passFailLetter = columnLetter_(columns.passFail);

  const adopt = [];
  for (let i = 0; i < rowCount; i++) {
    const touched = tester.some(function (column) {
      return column[i][0].trim() !== '';
    });
    if (
      passFail[i][0].trim() === PASS_VALUE &&
      status[i][0].trim() === COMPLETED_VALUE &&
      (notes[i][0] === '' || notes[i][0].trim() === LEGACY_AUTO_NOTE) &&
      !touched
    ) {
      adopt.push(passFailLetter + (firstRow + i));
    }
  }
  if (adopt.length > 0) {
    sheet.getRangeList(adopt).setNote(autoNote_(PASS_VALUE));
  }
  Logger.log('Adopted ' + adopt.length + ' earlier e2e pass(es).');
  return adopt.length;
}

/**
 * Installs the three colour rules on the "E2E Result" column, ahead of any other
 * rule there. Running it again replaces its own rules and leaves the rest.
 */
function applyE2EColours() {
  const sheet = testSheet_();
  const columns = columns_(sheet);
  const firstRow = HEADER_ROW + 1;
  const range = sheet.getRange(firstRow, columns.result, sheet.getMaxRows() - HEADER_ROW, 1);
  const result = '$' + columnLetter_(columns.result) + firstRow;
  const passFail = '$' + columnLetter_(columns.passFail) + firstRow;

  // Written as a product so the formula has no argument separator, which
  // differs between spreadsheet locales (`,` or `;`).
  const verified = '(' + result + '="verified")';
  const completeFormula = '=' + verified + '*(' + passFail + '="' + PASS_VALUE + '")';
  const noteFormula = '=' + verified + '*(' + passFail + '<>"' + PASS_VALUE + '")';
  const failedFormula = '=(' + result + '="failed")';

  const rule = function (formula, colour) {
    return SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied(formula)
      .setBackground(colour)
      .setRanges([range])
      .build();
  };
  const others = sheet.getConditionalFormatRules().filter(function (existing) {
    const condition = existing.getBooleanCondition();
    const values = condition ? condition.getCriteriaValues() : [];
    const formula = values.length > 0 ? String(values[0]) : '';
    return formula !== completeFormula && formula !== noteFormula && formula !== failedFormula;
  });
  sheet.setConditionalFormatRules(
    [
      rule(failedFormula, FAILED_COLOUR),
      rule(completeFormula, COMPLETE_COLOUR),
      rule(noteFormula, NOTE_COLOUR),
    ].concat(others),
  );
}

/**
 * Run once: syncs "Pass/Fail" every 6 hours, which picks up each new e2e run
 * after the import refreshes. Running it again does not add a second trigger.
 */
function installE2ETrigger() {
  const exists = ScriptApp.getProjectTriggers().some(function (trigger) {
    return trigger.getHandlerFunction() === 'markE2EPasses';
  });
  if (!exists) {
    ScriptApp.newTrigger('markE2EPasses').timeBased().everyHours(6).create();
  }
}

/* ------------------------------------------------------- reworded-case check */

/**
 * The form of a cell that is hashed. Must stay the same as `normalizeCell` in
 * the suite's scripts/btr-sheet/drift.mts, or every row reads as reworded.
 */
function normalizeCell_(value) {
  return String(value === null || value === undefined ? '' : value)
    .replace(/[A-Za-z0-9._%+-]+@((?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,})/g, function (address, domain) {
      // Addresses that could be a person's are hashed as "<email>"; documentation ones are kept.
      return /(?:^|\.)example\.(?:com|org|net)$/i.test(domain) ? address : '<email>';
    })
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u00A0\u2007\u202F]/g, ' ')
    .replace(/[\u200B\uFEFF]/g, '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .split('\n')
    .map(function (line) {
      return line.replace(/[ \t]+/g, ' ').trim();
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** `hashCase` of drift.mts: 16 hex characters of the SHA-256 of the id and the three cells. */
function caseHash_(id, title, setup, description) {
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    JSON.stringify([id, title, setup, description]),
    Utilities.Charset.UTF_8,
  );
  return bytes
    .slice(0, 8)
    .map(function (byte) {
      return ((byte + 256) % 256).toString(16).padStart(2, '0');
    })
    .join('');
}

/**
 * The hash of every case in a block of the test plan, as the e2e suite
 * computes it. Give it one range that starts on the header row and spans the
 * Test ID, Test Title, Test Setup Notes and Test Description columns; it
 * returns one hash per row below the header (empty for a row with no test
 * id), so the formula goes in the first case's row.
 *
 * One range rather than four keeps the formula free of an argument separator,
 * which differs between spreadsheet locales, and makes one call of it.
 *
 * @param {A3:G} block The header row and every case row, across those columns.
 * @return The hash of each case, one per row.
 * @customfunction
 */
function E2E_PLAN_HASH(block) {
  if (!Array.isArray(block) || block.length === 0) {
    throw new Error('Give E2E_PLAN_HASH a range that starts on the header row.');
  }
  const headers = block[0].map(function (header) {
    return normalizeCell_(header).toLowerCase();
  });
  const column = {};
  Object.keys(PLAN_HEADER_PREFIXES).forEach(function (key) {
    const index = headers.findIndex(function (header) {
      return header.indexOf(PLAN_HEADER_PREFIXES[key]) === 0;
    });
    if (index < 0) {
      throw new Error('No column whose header starts with "' + PLAN_HEADER_PREFIXES[key] + '".');
    }
    column[key] = index;
  });
  return block.slice(1).map(function (row) {
    const id = normalizeCell_(row[column.id]);
    if (id === '') {
      return [''];
    }
    return [
      caseHash_(
        id,
        normalizeCell_(row[column.title]),
        normalizeCell_(row[column.setup]),
        normalizeCell_(row[column.description]),
      ),
    ];
  });
}

/** 1-based column numbers of the test-plan columns and the two hash columns. */
function driftColumns_(sheet) {
  const headers = sheet
    .getRange(HEADER_ROW, 1, 1, sheet.getLastColumn())
    .getDisplayValues()[0]
    .map(function (header) {
      return normalizeCell_(header).toLowerCase();
    });
  const find = function (wanted, exact) {
    const index = headers.findIndex(function (header) {
      return exact ? header.split('\n')[0].trim() === wanted : header.indexOf(wanted) === 0;
    });
    if (index < 0) {
      throw new Error('No "' + wanted + '" column in row ' + HEADER_ROW + '.');
    }
    return index + 1;
  };
  const columns = {};
  Object.keys(PLAN_HEADER_PREFIXES).forEach(function (key) {
    columns[key] = find(PLAN_HEADER_PREFIXES[key], false);
  });
  Object.keys(DRIFT_HEADERS).forEach(function (key) {
    columns[key] = find(DRIFT_HEADERS[key].toLowerCase(), true);
  });
  return columns;
}

/**
 * Run once, after adding two columns to row 3: "E2E Plan Hash" (looked up
 * from column F of the imported Export, like the other E2E columns) and an
 * empty "E2E Live Hash", both to the right of the test-plan columns. Puts the E2E_PLAN_HASH formula at the top of
 * "E2E Live Hash" and installs the colour rule. Running it again replaces its
 * own formula and rule and leaves everything else.
 *
 * A case is marked when the suite has a hash for it and the row's own hash
 * differs: its wording changed after the specs were written against it. A
 * case the suite has no hash for (no spec, no Export row) is never marked.
 */
function installE2EDriftCheck() {
  const sheet = testSheet_();
  const columns = driftColumns_(sheet);
  const firstRow = HEADER_ROW + 1;
  const plan = [columns.id, columns.title, columns.setup, columns.description];
  const from = Math.min.apply(null, plan);
  const to = Math.max.apply(null, plan);
  if (columns.liveHash >= from && columns.liveHash <= to) {
    throw new Error(
      '"' + DRIFT_HEADERS.liveHash + '" sits between the test-plan columns; move it past them.',
    );
  }

  // The formula spills down the column, so the cells below it must be empty.
  const rowCount = sheet.getMaxRows() - HEADER_ROW;
  sheet.getRange(firstRow, columns.liveHash, rowCount, 1).clearContent();
  sheet
    .getRange(firstRow, columns.liveHash)
    .setFormula(
      '=E2E_PLAN_HASH(' + columnLetter_(from) + HEADER_ROW + ':' + columnLetter_(to) + ')',
    );

  const planHash = '$' + columnLetter_(columns.planHash) + firstRow;
  const liveHash = '$' + columnLetter_(columns.liveHash) + firstRow;
  // A product, for the same reason as in applyE2EColours.
  const formula = '=(' + planHash + '<>"")*(' + planHash + '<>' + liveHash + ')';
  const ranges = plan.map(function (column) {
    return sheet.getRange(firstRow, column, rowCount, 1);
  });
  const others = sheet.getConditionalFormatRules().filter(function (existing) {
    const condition = existing.getBooleanCondition();
    const values = condition ? condition.getCriteriaValues() : [];
    return (values.length > 0 ? String(values[0]) : '') !== formula;
  });
  sheet.setConditionalFormatRules(
    [
      SpreadsheetApp.newConditionalFormatRule()
        .whenFormulaSatisfied(formula)
        .setBackground(DRIFT_COLOUR)
        .setRanges(ranges)
        .build(),
    ].concat(others),
  );
}
