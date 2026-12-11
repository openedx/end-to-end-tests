import { errors, type Locator, type Page, type Request } from '@playwright/test';

import {
  LIBRARY_SELECTORS,
  STUDIO_HOME_SELECTORS,
  TIMEOUTS,
  type AppConfig,
} from '../../../config';
import { studioOrigin } from '../../../api';
import { waitForWrite } from '../wait-for-write';

/**
 * Studio Home (`frontend-app-course-authoring`): the course list, its controls,
 * the "New course" form and the course-creator request panel. Locators and
 * single-surface actions only — specs own the assertions.
 *
 * Reached at the Studio `/home/` route, which redirects to the MFE. The MFE's
 * mount path differs by release (`/authoring` on main, `/course-authoring` on
 * redwood), so nothing here builds an MFE URL: the page follows the platform's
 * redirect and waits for the header to render.
 */
export class StudioHomePage {
  readonly header: Locator;
  readonly newCourseButton: Locator;
  readonly createCourseForm: Locator;
  readonly courseNameInput: Locator;
  readonly orgDropdownToggle: Locator;
  readonly orgInput: Locator;
  readonly courseNumberInput: Locator;
  readonly courseRunInput: Locator;
  readonly createButton: Locator;
  readonly cancelButton: Locator;
  readonly searchInput: Locator;
  readonly paginationInfo: Locator;
  readonly courseCards: Locator;
  readonly creatorStatusPanel: Locator;
  readonly requestCreatorAccessButton: Locator;

  constructor(
    private readonly page: Page,
    private readonly config: AppConfig,
  ) {
    const s = STUDIO_HOME_SELECTORS;
    this.header = page.locator(s.header);
    // "New course" is the first action button; on some releases "New library" is
    // a second, structurally identical button (see the selector's comment).
    this.newCourseButton = page.locator(s.newCourseButton).first();
    this.createCourseForm = page.locator(s.createCourseForm);
    this.courseNameInput = page.locator(s.courseNameInput);
    this.orgDropdownToggle = page.locator(s.orgDropdownToggle);
    this.orgInput = page.locator(s.orgInput);
    this.courseNumberInput = page.locator(s.courseNumberInput);
    this.courseRunInput = page.locator(s.courseRunInput);
    this.createButton = page.locator(s.createButton);
    this.cancelButton = page.locator(s.cancelButton);
    this.searchInput = page.locator(s.searchInput);
    this.paginationInfo = page.locator(s.paginationInfo);
    this.courseCards = page.locator(s.courseCard).filter({ has: page.locator(s.courseCardLink) });
    this.creatorStatusPanel = page.locator(s.creatorStatusPanel);
    this.requestCreatorAccessButton = page.locator(s.requestCreatorAccessButton);
  }

  /** The Studio URL a user types; the platform redirects it to the MFE. */
  get url(): string {
    return `${studioOrigin(this.config)}/home/`;
  }

  async goto(): Promise<void> {
    await this.page.goto(this.url);
    await this.header.waitFor();
  }

  /**
   * {@link goto}, then waits for the course list to settle. Studio Home loads its
   * course list more than once as it mounts (measured on `main`: two loads per
   * mount, doubled by a development build's strict mode), and an answer that
   * lands late replaces whatever list a test asked for after it. For a spec
   * that drives the list itself (paging) and needs it to stay the one it asked
   * for.
   */
  async gotoSettled(): Promise<void> {
    await this.settleCourseList(() => this.goto());
  }

  /**
   * Runs `action`, then waits for the course list to stop reloading: every
   * list request it saw has answered and no new one starts for a second.
   * Scoped to the list's own requests (unlike `networkidle`), so anything else
   * Studio Home may poll cannot hold it open.
   */
  private async settleCourseList(action: () => Promise<unknown>): Promise<void> {
    const isList = (r: Request) => r.url().includes('/home/courses');
    const pending = new Set<Request>();
    const track = (r: Request) => {
      if (isList(r)) pending.add(r);
    };
    this.page.on('request', track);
    try {
      await action();
      const deadline = Date.now() + TIMEOUTS.navigation;
      while (Date.now() < deadline) {
        for (const request of [...pending]) {
          await request.response();
          pending.delete(request);
        }
        const next = await this.page
          .waitForRequest(isList, { timeout: 1_000 })
          .catch((error: unknown) => {
            if (!(error instanceof errors.TimeoutError)) throw error;
            return undefined;
          });
        if (next === undefined && pending.size === 0) return;
      }
      throw new Error('Studio Home kept reloading its course list.');
    } finally {
      this.page.off('request', track);
    }
  }

  /** The list card for one course, anchored by the key in its name link. */
  courseCard(courseKey: string): Locator {
    return this.courseCards.filter({
      has: this.page.locator(`a[href*="/course/${courseKey}"]`),
    });
  }

  /** The course-name link on a course's card. */
  courseCardLink(courseKey: string): Locator {
    return this.courseCard(courseKey).locator(STUDIO_HOME_SELECTORS.courseCardLink);
  }

  // --- Content libraries -------------------------------------------------------

  /** The "New library" action (a link on `main`, a button on `verawood`); absent without creator status. */
  get newLibraryLink(): Locator {
    return this.page.locator(LIBRARY_SELECTORS.homeNewLibraryLink).first();
  }

  /** Opens the Libraries (v2) tab. */
  async openLibrariesTab(): Promise<void> {
    await this.page.locator(LIBRARY_SELECTORS.homeLibrariesTab).click();
  }

  /**
   * Searches the Libraries tab's list (its own search field, in the open tab)
   * and waits for the v2 library list request it triggers.
   */
  async searchLibraries(term: string): Promise<void> {
    await waitForWrite(
      this.page,
      {
        predicate: (r) =>
          r.url().includes('/api/libraries/v2/') &&
          new URL(r.url()).searchParams.get('text_search') === term,
      },
      () => this.page.locator(STUDIO_HOME_SELECTORS.librariesSearchInput).fill(term),
    );
  }

  /** A v2 library's title link on the Libraries tab, by key. */
  libraryCardLink(libraryKey: string): Locator {
    return this.page.locator(LIBRARY_SELECTORS.homeLibraryCardLink(libraryKey));
  }

  /** "New library" — the MFE navigates to the create form. */
  async newLibrary(): Promise<void> {
    await this.newLibraryLink.click();
    await this.page.waitForURL((u) => u.pathname.endsWith('/library/create'));
  }

  /**
   * Opens the Legacy Libraries tab, then "New library" — which, from that tab,
   * leads to the legacy create form (`verawood`) — and waits for the form's route.
   */
  async newLegacyLibrary(): Promise<void> {
    await this.page.locator(LIBRARY_SELECTORS.homeLegacyLibrariesTab).click();
    await this.page.waitForURL((u) => u.pathname.endsWith('/libraries-v1'));
    await this.newLibraryLink.click();
    await this.page.waitForURL((u) => u.pathname.endsWith('/libraries-v1/create'));
  }

  /** Reveals the "Create a new course" form. */
  async openNewCourseForm(): Promise<void> {
    await this.newCourseButton.click();
    await this.createCourseForm.waitFor();
  }

  /**
   * Fills the org field, whichever control the MFE rendered for this session:
   * the allowed-orgs dropdown (new organizations disallowed) or the free-text
   * field with suggestions (allowed). A brand-new org only works with the latter;
   * with the dropdown the org must be one of its entries.
   */
  async chooseOrganization(org: string): Promise<void> {
    if (await this.orgInput.count()) {
      await this.orgInput.fill(org);
      // Typing into the field opens its suggestion list; pick the exact match if
      // the org exists, otherwise the typed value stands as a new org.
      const exact = this.page.locator(`${STUDIO_HOME_SELECTORS.orgSuggestion}[value="${org}"]`);
      if (await exact.count()) {
        await exact.click();
      }
      return;
    }
    await this.orgDropdownToggle.click();
    await this.page
      .locator(STUDIO_HOME_SELECTORS.orgDropdownItem)
      .filter({ hasText: new RegExp(`^${org}$`) })
      .click();
  }

  /** Fills every field of the open form; does not submit. */
  async fillNewCourseForm(course: {
    displayName: string;
    org: string;
    number: string;
    run: string;
  }): Promise<void> {
    await this.courseNameInput.fill(course.displayName);
    await this.chooseOrganization(course.org);
    await this.courseNumberInput.fill(course.number);
    await this.courseRunInput.fill(course.run);
  }

  /**
   * Submits the form and returns Studio's answer to the `POST /course/` it
   * causes, so the caller can judge the outcome before the MFE navigates away.
   */
  async submitNewCourseForm(): Promise<{ status: number; body: string }> {
    const response = await waitForWrite(
      this.page,
      { method: 'POST', predicate: (r) => new URL(r.url()).pathname === '/course/' },
      () => this.createButton.click(),
    );
    return { status: response.status(), body: await response.text() };
  }

  /** A create / re-run form control flagged invalid, by its `name`. */
  invalidField(name: 'displayName' | 'org' | 'number' | 'run'): Locator {
    return this.page.locator(STUDIO_HOME_SELECTORS.courseFormInvalidField(name));
  }

  /** The validation message under a create / re-run form field, by the field's `name`. */
  fieldError(name: 'displayName' | 'org' | 'number' | 'run'): Locator {
    return this.page.locator(STUDIO_HOME_SELECTORS.courseFormFieldError(name));
  }

  /** The create / re-run form's error banner (Studio's refusal, or the total-length rule). */
  get formErrorBanner(): Locator {
    return this.page.locator(STUDIO_HOME_SELECTORS.courseFormErrorBanner);
  }

  /**
   * Opens a course's re-run page from its card menu ("Re-run course", global
   * staff only) — an in-app route — and waits for the form.
   */
  async openRerunForm(courseKey: string): Promise<void> {
    // A list load that lands after the menu opened redraws the cards and takes
    // the open menu with it, so the menu is opened again when that happens.
    const link = this.page.locator(STUDIO_HOME_SELECTORS.cardRerunLink);
    for (let attempt = 0; ; attempt += 1) {
      await this.openCardMenu(courseKey);
      const clicked = await link
        .click({ timeout: TIMEOUTS.optionalOverlay })
        .then(() => true)
        .catch(() => false);
      if (clicked) break;
      if (attempt === 2) throw new Error(`The re-run link of ${courseKey} kept disappearing.`);
    }
    await this.page.waitForURL((u) => u.pathname.includes(`/course_rerun/${courseKey}`));
    await this.rerunField('run').waitFor();
  }

  /** A field of the re-run form, by its `name`. */
  rerunField(name: 'displayName' | 'org' | 'number' | 'run'): Locator {
    return this.page.locator(STUDIO_HOME_SELECTORS.rerunField(name));
  }

  /** The re-run form's org dropdown toggle (shown where the session may not create organizations). */
  get rerunOrgDropdownToggle(): Locator {
    return this.page.locator(STUDIO_HOME_SELECTORS.rerunOrgDropdownToggle);
  }

  /**
   * The re-run form's "Cancel": the MFE goes back to Studio Home without a page
   * load. Settled like {@link gotoSettled}: a list load that lands late redraws
   * the cards, and with them a card menu a test opened meanwhile.
   */
  async cancelRerun(): Promise<void> {
    await this.settleCourseList(async () => {
      await this.page.locator(STUDIO_HOME_SELECTORS.rerunCancelButton).click();
      await this.page.waitForURL((u) => u.pathname.endsWith('/home'));
      await this.header.waitFor();
    });
  }

  /** Opens the course-creator panel if it is collapsed (it starts collapsed). */
  async expandCreatorStatusPanel(): Promise<void> {
    const toggle = this.page.locator(STUDIO_HOME_SELECTORS.creatorStatusPanelToggle);
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') {
      await toggle.click();
    }
    await this.requestCreatorAccessButton.waitFor();
  }

  /**
   * Clicks "Request the ability to create courses" and waits for Studio to
   * acknowledge the request it posts.
   */
  async requestCreatorAccess(): Promise<{ status: number }> {
    const response = await waitForWrite(
      this.page,
      { method: 'POST', urlIncludes: '/request_course_creator' },
      () => this.requestCreatorAccessButton.click(),
    );
    return { status: response.status() };
  }

  /**
   * Searches the course list and waits for the list request it triggers.
   * Returns that request's query (the page, search, order and filter it asked
   * the platform for).
   */
  async search(term: string): Promise<URLSearchParams> {
    const response = await waitForWrite(
      this.page,
      {
        predicate: (r) =>
          r.url().includes('/home/courses') && r.url().includes(encodeURIComponent(term)),
      },
      () => this.searchInput.fill(term),
    );
    return new URL(response.url()).searchParams;
  }

  /**
   * Clicks the pagination's "Next" and waits for the list request it triggers;
   * returns that request's query.
   */
  async nextPage(): Promise<URLSearchParams> {
    // The request the click sends, not merely the next list response: Studio
    // Home loads its list more than once as it mounts, and a late answer to one
    // of those loads must not be taken for this one.
    const [request] = await Promise.all([
      this.page.waitForRequest((r) => r.url().includes('/home/courses')),
      this.page.locator(STUDIO_HOME_SELECTORS.coursesPaginationNext).click(),
    ]);
    await request.response();
    return new URL(request.url()).searchParams;
  }

  /** The highlighted page button of the course list's pagination; its label is the page number. */
  get activePageButton(): Locator {
    return this.page.locator(STUDIO_HOME_SELECTORS.coursesPaginationActive);
  }

  /** The course keys of the rendered cards, in display order. */
  async renderedCourseKeys(): Promise<string[]> {
    const hrefs = await this.courseCards
      .locator(STUDIO_HOME_SELECTORS.courseCardLink)
      .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
    return hrefs.map((href) => href.match(/course-v1:[^/?#]+/)?.[0] ?? '').filter(Boolean);
  }

  /**
   * Sorts the list through the order menu and waits for the reloaded page;
   * returns the list request's query.
   */
  async sortBy(kind: 'az' | 'za' | 'newest' | 'oldest'): Promise<URLSearchParams> {
    await this.page.locator(STUDIO_HOME_SELECTORS.courseOrderMenu).click();
    const response = await waitForWrite(this.page, { urlIncludes: '/home/courses' }, () =>
      this.page.locator(STUDIO_HOME_SELECTORS.courseOrderItem(kind)).click(),
    );
    return new URL(response.url()).searchParams;
  }

  /**
   * Filters the list through the type menu and waits for the reloaded page;
   * returns the list request's query.
   */
  async filterBy(kind: 'all' | 'active' | 'archived'): Promise<URLSearchParams> {
    await this.page.locator(STUDIO_HOME_SELECTORS.courseTypeMenu).click();
    const response = await waitForWrite(this.page, { urlIncludes: '/home/courses' }, () =>
      this.page.locator(STUDIO_HOME_SELECTORS.courseTypeItem(kind)).click(),
    );
    return new URL(response.url()).searchParams;
  }

  /** The "no courses with the current filters" notice. */
  get noResultsAlert(): Locator {
    return this.page.locator(STUDIO_HOME_SELECTORS.coursesNotFoundAlert);
  }

  /** The notice's "Clear filters": waits for the list request it triggers. */
  async clearFilters(): Promise<void> {
    await waitForWrite(this.page, { urlIncludes: '/home/courses' }, () =>
      this.page.locator(STUDIO_HOME_SELECTORS.coursesNotFoundClearButton).click(),
    );
  }

  /** Opens a course card's three-dot "Course actions" menu. */
  async openCardMenu(courseKey: string): Promise<void> {
    await this.courseCard(courseKey).locator(STUDIO_HOME_SELECTORS.courseCardActions).click();
    await this.page.locator(STUDIO_HOME_SELECTORS.openMenu).waitFor();
  }

  /**
   * Re-runs a course from its card: the card menu's "Re-run course" (global
   * staff only), then the re-run page's form with `run` as the new run — the
   * name, organization and number come prefilled from the source — and "Create
   * re-run". Returns Studio's answer to the `POST /course/` it causes; the copy
   * itself then runs on the CMS worker.
   */
  async rerunFromCard(courseKey: string, run: string): Promise<{ status: number; body: string }> {
    await this.openCardMenu(courseKey);
    await this.page.locator(STUDIO_HOME_SELECTORS.cardRerunLink).click();
    await this.page.waitForURL((u) => u.pathname.includes(`/course_rerun/${courseKey}`));
    await this.page.locator(STUDIO_HOME_SELECTORS.rerunRunInput).fill(run);
    const response = await waitForWrite(
      this.page,
      { method: 'POST', predicate: (r) => new URL(r.url()).pathname === '/course/' },
      () => this.page.locator(STUDIO_HOME_SELECTORS.rerunSubmitButton).click(),
    );
    return { status: response.status(), body: await response.text() };
  }

  /** The "View live" link inside the open card menu. */
  get cardViewLiveLink(): Locator {
    return this.page.locator(STUDIO_HOME_SELECTORS.cardViewLiveLink);
  }

  /** The brand logo; its `alt` carries the platform name. */
  get brandLogo(): Locator {
    return this.page.locator(STUDIO_HOME_SELECTORS.brandLogo);
  }
}
