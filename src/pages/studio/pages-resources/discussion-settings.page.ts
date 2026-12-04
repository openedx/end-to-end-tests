import type { Locator, Page, Response } from '@playwright/test';

import { STUDIO_PAGES_RESOURCES_SELECTORS, TIMEOUTS, type AppConfig } from '../../../config';
import { DISCUSSIONS_CONFIG_PATH } from '../../../api';
import { authoringCourseBaseUrl } from '../authoring-base';
import { waitForWrite } from '../wait-for-write';

const S = STUDIO_PAGES_RESOURCES_SELECTORS;

/** The route step 2 of the dialog sits on, naming the provider being configured. */
const CONFIGURE_ROUTE = /\/pages-and-resources\/discussion\/configure\/([^/?#]+)/;

/**
 * "Configure discussions" in Pages & Resources: the Discussion app's two-step
 * dialog — pick a provider, then edit its settings. Reached by its own route,
 * since the grid's cards carry no app id. Actions wait for the route, form or
 * write they cause; the spec judges the outcome against the discussion
 * configuration API (`src/api/discussion-settings.ts`).
 */
export class DiscussionSettingsPage {
  private base?: string;
  readonly dialog: Locator;
  readonly providerCards: Locator;
  readonly selectedProvider: Locator;
  readonly openedxForm: Locator;
  readonly ltiForm: Locator;
  readonly anonymousToPeers: Locator;
  readonly blackouts: Locator;
  readonly settingsStepWithError: Locator;
  readonly providerChangeDialog: Locator;

  constructor(
    private readonly page: Page,
    private readonly config: AppConfig,
  ) {
    this.dialog = page.locator(S.discussionDialog);
    this.providerCards = page.locator(S.discussionProviderCard);
    this.selectedProvider = page.locator(S.discussionSelectedProvider);
    this.openedxForm = page.locator(S.discussionOpenedxForm);
    this.ltiForm = page.locator(S.discussionLtiForm);
    this.anonymousToPeers = page.locator(S.discussionAnonymousToPeersSwitch);
    this.blackouts = page.locator(S.discussionBlackoutCard);
    this.settingsStepWithError = page.locator(S.discussionStepWithError);
    this.providerChangeDialog = page.locator(S.providerChangeDialog);
  }

  private async courseBase(courseKey: string): Promise<string> {
    this.base ??= await authoringCourseBaseUrl(this.page, this.config, courseKey);
    return this.base;
  }

  /** Opens the dialog on its provider list, waiting until a provider shows selected. */
  async goto(courseKey: string): Promise<void> {
    const base = await this.courseBase(courseKey);
    await this.page.goto(`${base}/pages-and-resources/discussion`);
    await this.selectedProvider.waitFor({ timeout: TIMEOUTS.navigation });
  }

  /** The provider id step 2's route names, or undefined while on step 1. */
  configuredProvider(): string | undefined {
    const match = CONFIGURE_ROUTE.exec(new URL(this.page.url()).pathname);
    return match?.[1] === undefined ? undefined : decodeURIComponent(match[1]);
  }

  /** The position of the selected provider card among the cards (-1 if none). */
  async selectedProviderIndex(): Promise<number> {
    return this.providerCards.evaluateAll((cards) =>
      cards.findIndex((card) => card.getAttribute('aria-checked') === 'true'),
    );
  }

  /** Clicks the provider card at `index` and waits for it to read selected. */
  async selectProviderAt(index: number): Promise<void> {
    const card = this.providerCards.nth(index);
    await card.click();
    await card.and(this.page.locator('[aria-checked="true"]')).waitFor();
  }

  /**
   * Presses Next and waits for step 2: its route and a provider's settings form.
   * Returns the provider id the route names.
   */
  async next(): Promise<string> {
    await this.page.locator(S.discussionPrimaryButton).click();
    await this.page.waitForURL((url) => CONFIGURE_ROUTE.test(url.pathname));
    await this.openedxForm.or(this.ltiForm).first().waitFor({ timeout: TIMEOUTS.navigation });
    return this.configuredProvider() ?? '';
  }

  /** Presses Back on step 2 and waits for the provider list to show a selection again. */
  async back(): Promise<void> {
    await this.page.locator(S.discussionBackButton).click();
    await this.page.waitForURL((url) => !CONFIGURE_ROUTE.test(url.pathname));
    await this.selectedProvider.waitFor();
  }

  /** Turns "Allow anonymous discussion posts to peers" on or off. */
  async setAnonymousToPeers(on: boolean): Promise<void> {
    await this.anonymousToPeers.setChecked(on);
  }

  /** A topic's card, by topic id. */
  topic(topicId: string): Locator {
    return this.page.locator(S.discussionTopicCard(topicId));
  }

  /** A topic's name field, opening its card first when it is collapsed. */
  async topicNameField(topicId: string): Promise<Locator> {
    const card = this.topic(topicId);
    const field = card.locator(S.discussionTopicNameInput);
    if (!(await field.isVisible())) {
      await card.locator(S.collapsibleTrigger).first().click();
    }
    await field.waitFor();
    return field;
  }

  /** Replaces a topic's name and leaves the field, which validates it. */
  async renameTopic(topicId: string, name: string): Promise<void> {
    const field = await this.topicNameField(topicId);
    await field.fill(name);
    await field.blur();
  }

  /** A posting-restriction button (`disabled`, `enabled`, `scheduled`). */
  restrictionButton(value: 'disabled' | 'enabled' | 'scheduled'): Locator {
    return this.page.locator(S.discussionRestrictionButton(value));
  }

  /** A blackout period's date field, opening its card first when it is collapsed. */
  async blackoutDateField(index: number, field: 'startDate' | 'endDate'): Promise<Locator> {
    const input = this.page.locator(S.discussionBlackoutDate(index, field));
    if (!(await input.isVisible())) {
      await this.blackouts.nth(index).locator(S.collapsibleTrigger).first().click();
    }
    await input.waitFor();
    return input;
  }

  /** Sets a blackout period's date (`YYYY-MM-DD`) and leaves the field. */
  async setBlackoutDate(
    index: number,
    field: 'startDate' | 'endDate',
    date: string,
  ): Promise<void> {
    const input = await this.blackoutDateField(index, field);
    await input.fill(date);
    await input.blur();
  }

  /** An LTI provider's settings field (global staff, personal-data sharing allowed). */
  ltiField(name: 'consumerKey' | 'consumerSecret' | 'launchUrl'): Locator {
    return this.page.locator(S.discussionLtiField(name));
  }

  /**
   * Presses Save on step 2 and waits for the settings write it sends, then for
   * the dialog to close (it returns to the Pages & Resources grid on success).
   */
  async save(): Promise<Response> {
    const response = await waitForWrite(
      this.page,
      {
        method: 'POST',
        urlIncludes: DISCUSSIONS_CONFIG_PATH,
        timeout: TIMEOUTS.studioSettingsSave,
      },
      () => this.page.locator(S.discussionPrimaryButton).click(),
    );
    await this.dialog.waitFor({ state: 'hidden' });
    return response;
  }

  /**
   * Presses Save on step 2 without waiting for a write: for a provider change,
   * where Save first asks for confirmation. Waits for that confirmation.
   */
  async requestProviderChange(): Promise<void> {
    await this.page.locator(S.discussionPrimaryButton).click();
    await this.providerChangeDialog.waitFor();
  }

  /** Dismisses the provider-change confirmation with Cancel. */
  async cancelProviderChange(): Promise<void> {
    await this.page.locator(S.providerChangeCancel).click();
    await this.providerChangeDialog.waitFor({ state: 'hidden' });
  }
}
