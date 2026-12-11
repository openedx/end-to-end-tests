import type { Locator, Response } from '@playwright/test';

import { STUDIO_EDITOR_SELECTORS, TIMEOUTS } from '../../../config';
import { StudioBlockEditor } from './block-editor';

/**
 * The problem editor the MFE opens after the "Problem" add-component tile: a
 * type picker, then the visual editor — a question, a list of answers each
 * with a "correct" control, and Save.
 *
 * Answers are addressed by the key the editor gives them (`A`, `B`, `C`, …),
 * which is also what the saved OLX orders them by. The question and, for the
 * choice types, each answer are TinyMCE fields; the numerical and text types
 * take their answers in plain inputs.
 *
 * Beyond the answers: each answer's feedback, the Hints card, the settings
 * cards (scoring, show answer, reset, time between attempts — most behind
 * "Show advanced settings") and the switch to the advanced (OLX) editor. The
 * title, Cancel and its prompt come from {@link StudioBlockEditor}.
 */
export class StudioProblemEditor extends StudioBlockEditor {
  private readonly s = STUDIO_EDITOR_SELECTORS;

  /** The answer rows of the open editor. */
  get answers(): Locator {
    return this.page.locator(this.s.problemAnswerRow);
  }

  /**
   * Picks a problem type in the picker (by its OLX response tag) and opens its
   * editor, waiting for the question field and the answers to render.
   */
  async chooseType(type: string): Promise<void> {
    await this.page.locator(this.s.problemTypeOption(type)).click();
    await this.page.locator(this.s.problemTypeSelect).click();
    await this.page.locator(this.s.problemQuestionFrame).waitFor();
    await this.answers.first().waitFor();
  }

  /** Writes the question. */
  async setQuestion(text: string): Promise<void> {
    await this.typeInto(this.s.problemQuestionFrame, text);
  }

  /** The visual editor's question field (absent while the advanced editor shows). */
  get questionField(): Locator {
    return this.page.locator(this.s.problemQuestionFrame);
  }

  /** The question field's editable body, for reading back what the editor holds. */
  get question(): Locator {
    return this.frameBody(this.s.problemQuestionFrame);
  }

  /** A rich (single/multi-select) answer's editable body, by its key. */
  answerBody(key: string): Locator {
    return this.frameBody(this.s.problemAnswerFrame(key));
  }

  /**
   * Writes an answer by its key. `rich` answers (single and multi-select) are
   * TinyMCE fields; `plain` ones (dropdown, numerical, text input) plain fields.
   */
  async setAnswer(key: string, text: string, field: 'rich' | 'plain'): Promise<void> {
    if (field === 'rich') await this.typeInto(this.s.problemAnswerFrame(key), text);
    else await this.page.locator(this.s.problemAnswerInput(key)).fill(text);
  }

  /** Marks an answer as correct (the radio or checkbox beside it). */
  async markCorrect(key: string): Promise<void> {
    await this.page.locator(this.s.problemAnswerCorrect(key)).check();
  }

  /** Deletes an answer row by its key; the rows after it move up a letter. */
  async deleteAnswer(key: string): Promise<void> {
    const before = await this.answers.count();
    await this.page.locator(this.bs.answerDelete(key)).click();
    await this.answers.nth(before - 1).waitFor({ state: 'detached' });
  }

  /** Saves the editor, returning the `POST /xblock/<problem>` carrying the OLX. */
  async save(): Promise<Response> {
    return this.saveWrite(() => this.page.locator(this.s.saveButton).click());
  }

  // --- feedback and hints ----------------------------------------------------

  /** Opens an answer's feedback (its "Toggle feedback") unless it is already open. */
  async openFeedback(key: string): Promise<void> {
    const toggle = this.page.locator(this.bs.answerFeedbackToggle(key));
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
    await this.page.locator(this.bs.selectedFeedbackFrame(key)).waitFor();
  }

  /** An answer's "is selected" feedback field (open it first with {@link openFeedback}). */
  feedbackBody(key: string): Locator {
    return this.frameBody(this.bs.selectedFeedbackFrame(key));
  }

  /** Writes an answer's "is selected" feedback, opening it first. */
  async setFeedback(key: string, text: string): Promise<void> {
    await this.openFeedback(key);
    await this.typeInFrame(this.bs.selectedFeedbackFrame(key), text);
  }

  /** The Hints card's hint fields, in order. */
  get hints(): Locator {
    return this.page.locator(this.bs.hintFrame);
  }

  /** A hint's editable body, by its position. */
  hintBody(index: number): Locator {
    return this.hints.nth(index).contentFrame().locator('body');
  }

  /**
   * Adds a hint ("Add hint") and writes it. Right after the editor opens it may
   * still load the block once more, which resets the hints list and drops a hint
   * added in that moment (measured in the library editor), so the hint is
   * checked to be there with its text, and added again once if it was dropped.
   */
  async addHint(text: string): Promise<void> {
    const before = await this.hints.count();
    for (let attempt = 0; attempt < 2; attempt += 1) {
      await this.page.locator(this.bs.addHint).click();
      const body = this.hints.nth(before).contentFrame().locator('body');
      const typed = await body
        .click({ timeout: TIMEOUTS.optionalOverlay })
        .then(async () => {
          await this.page.keyboard.type(text);
          await body.filter({ hasText: text }).waitFor({ timeout: TIMEOUTS.optionalOverlay });
          return true;
        })
        .catch(() => false);
      if (typed && (await this.hints.count()) === before + 1) return;
    }
    throw new Error(`The hint "${text}" could not be added: the editor kept dropping it.`);
  }

  // --- settings cards --------------------------------------------------------

  /**
   * Shows every settings card with its controls: "Show advanced settings" (if it
   * is still offered), then each card that is still collapsed. A collapsed card
   * renders only its summary, so its controls exist only once it is open.
   */
  async openAllSettings(): Promise<void> {
    // The settings column can render after the rest of the editor: without this
    // wait there is nothing to open yet, and the cards come up collapsed after.
    await this.page.locator(this.bs.settingsCard).first().waitFor();
    const advanced = this.page.locator(this.bs.showAdvancedSettings);
    if (await advanced.isVisible()) {
      await advanced.click();
      await advanced.waitFor({ state: 'detached' });
    }
    // Opening a card re-renders the column, so take the first collapsed one each time.
    const collapsed = this.page.locator(this.bs.settingsCardCollapsed);
    for (let guard = 0; guard < 12 && (await collapsed.count()) > 0; guard += 1) {
      await collapsed.first().click();
    }
  }

  /** Scoring: "Points" (weight). */
  get weightInput(): Locator {
    return this.page.locator(this.bs.scoringNumberInput).first();
  }

  /** Scoring: "Attempts" (disabled while "Unlimited attempts" is ticked). */
  get attemptsInput(): Locator {
    return this.page.locator(this.bs.scoringNumberInput).nth(1);
  }

  /** Show Answer: its select; the value is the `showanswer` key. */
  get showAnswerSelect(): Locator {
    return this.page.locator(this.bs.showAnswerSelect);
  }

  /** Reset: the "True" button (solid `btn-primary` when chosen). */
  get resetTrueButton(): Locator {
    return this.page.locator(this.bs.resetButton).nth(1);
  }

  /** Time between attempts: "Seconds". */
  get timerInput(): Locator {
    return this.page.locator(this.bs.timerInput);
  }

  /** Sets the weight ("Points"). */
  async setWeight(weight: number): Promise<void> {
    await this.weightInput.fill(String(weight));
  }

  /**
   * Sets a number of attempts, unticking "Unlimited attempts" first. The editor
   * takes the number when the field loses focus.
   */
  async setAttempts(attempts: number): Promise<void> {
    const unlimited = this.page.locator(this.bs.scoringUnlimited);
    if (await unlimited.isChecked()) await unlimited.uncheck();
    await this.attemptsInput.fill(String(attempts));
    await this.attemptsInput.blur();
  }

  /** Chooses when the answer shows, by its `showanswer` key (`always`, `attempted`, …). */
  async setShowAnswer(value: string): Promise<void> {
    await this.showAnswerSelect.selectOption(value);
  }

  /** Shows the Reset button to learners ("True"). */
  async setResetTrue(): Promise<void> {
    await this.resetTrueButton.click();
  }

  /** Sets the seconds between attempts. */
  async setTimer(seconds: number): Promise<void> {
    await this.timerInput.fill(String(seconds));
  }

  // --- advanced editor ---------------------------------------------------------

  /**
   * Switches to the advanced (OLX) editor: "Show advanced settings", "Switch to
   * advanced editor", then its confirmation. Returns once the code editor shows.
   */
  async switchToAdvancedEditor(): Promise<void> {
    const advanced = this.page.locator(this.bs.showAdvancedSettings);
    if (await advanced.isVisible()) await advanced.click();
    await this.page.locator(this.bs.switchToAdvanced).first().click();
    await this.page.locator(this.bs.switchConfirm).click();
    await this.codeEditor('xml').waitFor();
  }

  /** Replaces the advanced editor's whole OLX. */
  async replaceOlx(olx: string): Promise<void> {
    await this.replaceCode('xml', olx);
  }

  // --- saving without a correct answer -----------------------------------------

  /** The "No answer specified" warning a save raises. */
  get noAnswerWarning(): Locator {
    return this.page.locator(this.bs.noAnswerWarning);
  }

  /** Clicks Save expecting the "No answer specified" warning instead of a write. */
  async saveExpectingWarning(): Promise<void> {
    await this.page.locator(this.s.saveButton).click();
    await this.noAnswerWarning.waitFor();
  }

  /** Answers the warning with "Cancel": back to the editor, nothing saved. */
  async dismissWarning(): Promise<void> {
    await this.page.locator(this.bs.noAnswerWarningCancel).click();
    await this.noAnswerWarning.waitFor({ state: 'hidden' });
  }

  /** Answers the warning with "Ok", which saves anyway; returns the write. */
  async saveAnyway(): Promise<Response> {
    return this.saveWrite(() => this.page.locator(this.bs.noAnswerWarningOk).click());
  }

  private async typeInto(frameSelector: string, text: string): Promise<void> {
    const body = this.page.frameLocator(frameSelector).locator('body');
    await body.click();
    await this.page.keyboard.type(text);
  }
}
