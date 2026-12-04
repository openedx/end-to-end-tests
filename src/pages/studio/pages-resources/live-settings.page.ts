import type { Locator, Page, Response } from '@playwright/test';

import { STUDIO_PAGES_RESOURCES_SELECTORS, TIMEOUTS, type AppConfig } from '../../../config';
import { COURSE_LIVE_CONFIG_PATH } from '../../../api';
import { authoringCourseBaseUrl } from '../authoring-base';
import { waitForWrite } from '../wait-for-write';

const S = STUDIO_PAGES_RESOURCES_SELECTORS;

/** The LTI fields of the Live dialog. */
export type LiveField = 'consumerKey' | 'consumerSecret' | 'launchUrl' | 'launchEmail';

/**
 * "Configure Live" in Pages & Resources (`…/pages-and-resources/live/settings`):
 * the enable switch, the provider boxes and the provider's LTI fields. Actions
 * wait for the dialog state or the write they cause; the spec judges the
 * outcome against `course_apps` and the Live configuration API.
 */
export class LiveSettingsPage {
  private base?: string;
  readonly dialog: Locator;
  readonly enableToggle: Locator;
  readonly providerBoxes: Locator;
  readonly selectedProvider: Locator;
  readonly requestPiiNotice: Locator;
  readonly connectionError: Locator;
  readonly gridEnabledBadges: Locator;

  constructor(
    private readonly page: Page,
    private readonly config: AppConfig,
  ) {
    this.enableToggle = page.locator(S.enableToggle('live'));
    this.dialog = page.locator('[role="dialog"]');
    this.providerBoxes = page.locator(S.liveProviderBoxes);
    this.selectedProvider = page.locator(S.liveSelectedProviderBox);
    this.requestPiiNotice = page.locator(S.liveRequestPiiNotice);
    this.connectionError = page.locator(S.connectionErrorAlert);
    this.gridEnabledBadges = page.locator(S.gridEnabledBadge);
  }

  private async courseBase(courseKey: string): Promise<string> {
    this.base ??= await authoringCourseBaseUrl(this.page, this.config, courseKey);
    return this.base;
  }

  /** Opens the Pages & Resources grid and waits for its cards. */
  async gotoGrid(courseKey: string): Promise<void> {
    const base = await this.courseBase(courseKey);
    await this.page.goto(`${base}/pages-and-resources`);
    await this.page
      .locator(`${S.page} .pgn__card`)
      .first()
      .waitFor({ timeout: TIMEOUTS.navigation });
  }

  /**
   * Opens the dialog by its route and waits for it to settle: the provider
   * boxes (a loaded form) or the connection-error alert.
   */
  async goto(courseKey: string): Promise<void> {
    const base = await this.courseBase(courseKey);
    await this.page.goto(`${base}/pages-and-resources/live/settings`);
    await this.selectedProvider
      .or(this.connectionError)
      .first()
      .waitFor({ timeout: TIMEOUTS.navigation });
  }

  /** One LTI field of the open dialog. */
  field(name: LiveField): Locator {
    return this.page.locator(S.liveField(name));
  }

  /** The box of one provider (`zoom`, `big_blue_button`). */
  providerBox(providerId: string): Locator {
    return this.page.locator(S.liveProviderBox(providerId));
  }

  /** Picks a provider, waiting for its box to read selected. */
  async selectProvider(providerId: string): Promise<void> {
    const box = this.providerBox(providerId);
    if (!(await box.evaluate((el) => el.classList.contains('pgn__selectable_box-active')))) {
      await box.click();
    }
    await box.and(this.selectedProvider).waitFor();
  }

  /** Fills the LTI fields given. */
  async fillFields(values: Partial<Record<LiveField, string>>): Promise<void> {
    for (const [name, value] of Object.entries(values) as [LiveField, string][]) {
      await this.field(name).fill(value);
    }
  }

  /** Switches Live on or off in the dialog (no write until Save). */
  async setEnabled(enabled: boolean): Promise<void> {
    await this.enableToggle.setChecked(enabled);
  }

  /**
   * Presses Save and waits for the Live configuration write, then for the
   * dialog to close. Returns the write. (When the switch was moved, the dialog
   * switches the app through `course_apps` first, and writes the configuration
   * only if that succeeds.)
   */
  async save(): Promise<Response> {
    const response = await waitForWrite(
      this.page,
      {
        method: 'POST',
        urlIncludes: COURSE_LIVE_CONFIG_PATH,
        timeout: TIMEOUTS.studioSettingsSave,
      },
      () => this.page.locator(S.modalSaveButton).click(),
    );
    await this.enableToggle.waitFor({ state: 'detached' });
    return response;
  }
}
