import type { Locator, Page, Response } from '@playwright/test';

import {
  LIBRARY_PICKER_SELECTORS,
  STUDIO_OUTLINE_PAGE_SELECTORS,
  STUDIO_SIDEBAR_SELECTORS,
  STUDIO_OUTLINE_SELECTORS,
  STUDIO_SHELL_SELECTORS,
  TIMEOUTS,
  outlineMenuItem,
  sectionCardContaining,
  subsectionCardContaining,
  unitCardFor,
  type AppConfig,
} from '../../config';
import { CLIPBOARD_PATH, XBLOCK_PATH, studioOrigin } from '../../api';
import { DND_REORDER_TIMEOUT_MS, keyboardDrag } from './keyboard-drag';
import { waitForWrite } from './wait-for-write';

type OutlineLevel = 'section' | 'subsection' | 'unit';

/**
 * How the outline's status bar formats a date: the authoring MFE's
 * `FormattedDate` with `month="short"`, `day="2-digit"`, `year="numeric"`
 * (`src/course-outline/status-bar/StatusBar.tsx`), so the 1st of the month reads
 * "Dec 01, 2026", not "Dec 1, 2026".
 */
export const STATUS_DATE_FORMAT: Intl.DateTimeFormatOptions = {
  month: 'short',
  day: '2-digit',
  year: 'numeric',
};

/** Per-level anchors, indexed type-safely (a template-keyed lookup is `string | undefined`). */
const EDIT_FIELD: Record<OutlineLevel, string> = {
  section: STUDIO_OUTLINE_PAGE_SELECTORS.sectionEditField,
  subsection: STUDIO_OUTLINE_PAGE_SELECTORS.subsectionEditField,
  unit: STUDIO_OUTLINE_PAGE_SELECTORS.unitEditField,
};
const EDIT_BUTTON: Record<OutlineLevel, string> = {
  section: STUDIO_OUTLINE_PAGE_SELECTORS.sectionEditButton,
  subsection: STUDIO_OUTLINE_PAGE_SELECTORS.subsectionEditButton,
  unit: STUDIO_OUTLINE_PAGE_SELECTORS.unitEditButton,
};
const MENU_BUTTON: Record<OutlineLevel, string> = {
  section: STUDIO_OUTLINE_PAGE_SELECTORS.sectionMenuButton,
  subsection: STUDIO_OUTLINE_PAGE_SELECTORS.subsectionMenuButton,
  unit: STUDIO_OUTLINE_PAGE_SELECTORS.unitMenuButton,
};

/**
 * The course outline in the authoring MFE — where an author builds the section /
 * subsection / unit tree and publishes it.
 *
 * Locators and single-surface actions only; the spec asserts, against the
 * `xblock/outline` API (author side) and the learner's Blocks API (the round
 * trip). Each create/rename/publish action **waits for the xblock write it
 * triggers** and, where the platform's response names the new block, returns its
 * usage key — so the spec never guesses which block it just made.
 *
 * Cards carry no usage key in their markup, so a card is located either by the
 * usage key in a contained unit's title-link `href` ({@link section},
 * {@link subsection}, {@link unit}) or, while building fresh structure that has
 * no units yet, as the only/first card of its level.
 */
export class StudioCourseOutlinePage {
  readonly courseLockUp: Locator;
  readonly expandCollapseAllButton: Locator;
  readonly sectionCards: Locator;
  readonly subsectionCards: Locator;
  readonly unitCards: Locator;
  readonly emptyPlaceholder: Locator;
  readonly viewLiveLink: Locator;
  /** The course header's Settings menu toggle. */
  readonly settingsMenuToggle: Locator;
  /**
   * The Settings menu's link into the Roles and Permissions console, which the
   * authoring MFE renders **in place of** Course Team once AuthZ course
   * authoring is on for this course. Open the menu first.
   */
  readonly rolesAndPermissionsLink: Locator;
  /** The Settings menu's legacy Course Team link, offered while AuthZ is off. */
  readonly courseTeamLink: Locator;

  constructor(
    private readonly page: Page,
    private readonly config: AppConfig,
  ) {
    const s = STUDIO_OUTLINE_PAGE_SELECTORS;
    this.courseLockUp = page.locator(STUDIO_SHELL_SELECTORS.courseLockUp);
    this.settingsMenuToggle = page.locator(STUDIO_SHELL_SELECTORS.settingsMenu);
    this.rolesAndPermissionsLink = page.locator('a[href*="admin-console"]');
    this.courseTeamLink = page.locator('a[href*="/course_team"]');
    this.expandCollapseAllButton = page.locator(s.expandCollapseAllButton);
    this.sectionCards = page.locator(s.sectionCard);
    this.subsectionCards = page.locator(s.subsectionCard);
    this.unitCards = page.locator(s.unitCard);
    this.emptyPlaceholder = page.locator(STUDIO_OUTLINE_SELECTORS.emptyPlaceholder);
    this.viewLiveLink = page.locator(s.viewLiveLink);
  }

  /** The Studio URL for a course; the platform redirects it to the MFE. */
  url(courseKey: string): string {
    return `${studioOrigin(this.config)}/course/${courseKey}`;
  }

  async goto(courseKey: string): Promise<void> {
    await this.page.goto(this.url(courseKey));
    await this.waitForCourse(courseKey);
  }

  /**
   * Waits until the outline for `courseKey` is on screen: the URL carries the key
   * and the header lock-up links back to this course.
   */
  async waitForCourse(courseKey: string): Promise<void> {
    await this.page.waitForURL((url) => url.pathname.includes(`/course/${courseKey}`));
    await this.courseLockUp.waitFor();
  }

  /**
   * The status bar's course start date, which links to the schedule on
   * Schedule & Details. It reads "Set Date" while the course has no start of
   * its own; anchored by where it leads, not by what it says.
   */
  get startDateLink(): Locator {
    return this.page.locator('a[href$="/settings/details/#schedule"]');
  }

  /**
   * An ISO instant as the status bar shows a date: short month, day and year
   * in the page's own language and the browser's time zone. Computed in the
   * page, so it tracks the page's locale rather than the runner's.
   */
  async formatStatusDate(iso: string): Promise<string> {
    return this.page.evaluate(
      ({ value, format }) =>
        new Intl.DateTimeFormat(document.documentElement.lang || undefined, format).format(
          new Date(value),
        ),
      { value: iso, format: STATUS_DATE_FORMAT },
    );
  }

  /**
   * Clicks the header's "Reindex" (global staff only) and waits for the
   * reindex request it fires — a `GET` of the course's `reindex_link`
   * (`/course/<key>/search_reindex`). Returns that response.
   */
  async reindex(): Promise<Response> {
    return waitForWrite(
      this.page,
      { method: 'GET', urlIncludes: '/search_reindex', timeout: TIMEOUTS.studioSettingsSave },
      () => this.page.locator(STUDIO_OUTLINE_PAGE_SELECTORS.reindexButton).click(),
    );
  }

  /**
   * Opens the course header's Settings menu, where the team entry point lives:
   * with AuthZ on for this course it is a link into the Roles and Permissions
   * console, and with AuthZ off it is the legacy Course Team page.
   */
  async openSettingsMenu(): Promise<void> {
    await this.settingsMenuToggle.click();
    await this.page
      .locator('.dropdown-menu.show')
      .first()
      .waitFor({ state: 'visible', timeout: TIMEOUTS.optionalOverlay });
  }

  // --- Card locators -------------------------------------------------------

  /** The section card containing the unit with `unitUsageKey`. */
  section(unitUsageKey: string): Locator {
    return this.page.locator(sectionCardContaining(unitUsageKey));
  }

  /**
   * The section card titled `title` (test-owned data — the name it was built
   * with). Unlike {@link section}, found while the section is collapsed: its
   * header title stays rendered.
   */
  sectionTitled(title: string): Locator {
    return this.sectionCards.filter({
      has: this.page.locator(STUDIO_OUTLINE_PAGE_SELECTORS.sectionTitle, { hasText: title }),
    });
  }

  /** The subsection card titled `title` (test-owned data); its section must be expanded. */
  subsectionTitled(title: string): Locator {
    return this.subsectionCards.filter({
      has: this.page.locator(STUDIO_OUTLINE_PAGE_SELECTORS.subsectionTitle, { hasText: title }),
    });
  }

  /** The subsection card containing the unit with `unitUsageKey`. */
  subsection(unitUsageKey: string): Locator {
    return this.page.locator(subsectionCardContaining(unitUsageKey));
  }

  /** The unit card for `unitUsageKey`. */
  unit(unitUsageKey: string): Locator {
    return this.page.locator(unitCardFor(unitUsageKey));
  }

  // --- Expand / collapse ---------------------------------------------------

  /**
   * Drives the header's "Expand all" / "Collapse all" toggle so that sections'
   * children are shown (`expanded`) or hidden.
   *
   * The expand chevrons carry no `aria-expanded`, and the toggle's two labels are
   * localized, so the state is read structurally from whether subsection cards
   * are visible. The outline loads expanded, so this is usually a no-op for
   * `true`; a click that goes the wrong way is corrected by clicking again.
   */
  async setAllExpanded(expanded: boolean): Promise<void> {
    await this.sectionCards.first().waitFor();
    const inState = async () =>
      (await this.subsectionCards
        .first()
        .isVisible()
        .catch(() => false)) === expanded;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      if (await inState()) return;
      await this.expandCollapseAllButton.click();
      try {
        await this.subsectionCards
          .first()
          .waitFor({ state: expanded ? 'visible' : 'hidden', timeout: TIMEOUTS.optionalOverlay });
        return;
      } catch {
        // Wrong direction or still settling; re-check and retry.
      }
    }
    throw new Error(`Could not ${expanded ? 'expand' : 'collapse'} the outline's sections.`);
  }

  /**
   * Ensures `card`'s children are visible before acting on them — clicks the
   * expand chevron only when the child container is hidden. The outline loads
   * expanded, so this is usually a no-op; a card with no children yet (a
   * just-created, empty subsection) shows its "New …" button without expanding.
   */
  async expand(card: Locator, level: 'section' | 'subsection'): Promise<void> {
    const container = card
      .locator(
        level === 'section'
          ? STUDIO_OUTLINE_PAGE_SELECTORS.sectionSubsections
          : STUDIO_OUTLINE_PAGE_SELECTORS.subsectionUnits,
      )
      .first();
    // Under CI load the outline re-renders slowly after a create, so confirm the
    // card is on the page (a generous budget) before scrolling to it — the scroll
    // action's own timeout is short and would otherwise trip on a not-yet-settled
    // card.
    await card.waitFor({ state: 'visible', timeout: TIMEOUTS.navigation });
    await card.scrollIntoViewIfNeeded();
    if (await container.isVisible().catch(() => false)) return;
    const expandButton =
      level === 'section'
        ? STUDIO_OUTLINE_PAGE_SELECTORS.sectionExpandButton
        : STUDIO_OUTLINE_PAGE_SELECTORS.subsectionExpandButton;
    const button = card.locator(expandButton);
    if ((await button.count()) === 0) return;
    // In a large shared outline the click and its re-render lag, so wait for the
    // child container to actually appear rather than assume one click sufficed.
    await button.click();
    await container.waitFor({ state: 'visible', timeout: TIMEOUTS.navigation });
  }

  // --- Creation ------------------------------------------------------------

  /**
   * Clicks "New section" and returns the new chapter's usage key. The section is
   * created with the platform's default name; {@link rename} names it.
   */
  async addSection(): Promise<string> {
    const button = this.page.locator(STUDIO_OUTLINE_PAGE_SELECTORS.newSectionButton).first();
    return this.createChild(button);
  }

  /**
   * Expands `sectionCard`, clicks its "New subsection", and returns the new
   * sequential's usage key. Reliable while the section has no subsections yet
   * (the button is then the first in its container); pass the section that was
   * just created.
   */
  async addSubsection(sectionCard: Locator): Promise<string> {
    await this.expand(sectionCard, 'section');
    const button = sectionCard
      .locator(STUDIO_OUTLINE_PAGE_SELECTORS.sectionSubsections)
      .locator(STUDIO_OUTLINE_PAGE_SELECTORS.addChildButton)
      .first();
    return this.createChild(button);
  }

  /**
   * Expands `subsectionCard`, clicks its "New unit", and returns the new
   * vertical's usage key.
   *
   * Unlike "New section" / "New subsection" (which stay on the outline), "New
   * unit" **navigates to the new unit's page**, so this waits for that URL and
   * reads the key from it rather than from the create response (which the
   * navigation races). The caller is left on the unit page; return to the outline
   * with {@link goto} to continue there.
   */
  async addUnit(subsectionCard: Locator): Promise<string> {
    await this.expand(subsectionCard, 'subsection');
    const button = subsectionCard
      .locator(STUDIO_OUTLINE_PAGE_SELECTORS.subsectionUnits)
      .locator(STUDIO_OUTLINE_PAGE_SELECTORS.addChildButton)
      .first();
    await button.waitFor({ state: 'visible', timeout: TIMEOUTS.navigation });
    const unitKeyPattern = /container\/(block-v1:[^/?#]*type@vertical[^/?#]+)/;
    await Promise.all([this.page.waitForURL(unitKeyPattern), button.click()]);
    const key = unitKeyPattern.exec(this.page.url())?.[1];
    if (key === undefined) {
      throw new Error(`Creating a unit did not land on a unit page: ${this.page.url()}`);
    }
    return decodeURIComponent(key);
  }

  private async createChild(button: Locator): Promise<string> {
    await button.waitFor({ state: 'visible', timeout: TIMEOUTS.navigation });
    // Paste stages the copied OLX under the new parent, which is slower than a
    // plain create under load, so allow the heavier content-write budget.
    const response = await waitForWrite(
      this.page,
      {
        method: 'POST',
        predicate: (r) => r.url().endsWith(XBLOCK_PATH),
        timeout: TIMEOUTS.contentWrite,
      },
      () => button.click(),
    );
    return locatorFromResponse(response);
  }

  // --- Rename --------------------------------------------------------------

  /**
   * Renames a card to `name`: opens its inline edit field, replaces the text and
   * commits with Enter, then waits for the metadata write. `card` is a
   * level-appropriate locator (from {@link section} / {@link subsection} /
   * {@link unit}, or the `*Cards` collections).
   */
  async rename(card: Locator, level: OutlineLevel, name: string): Promise<void> {
    // The edit field renders in a portal outside the card's DOM subtree, so it is
    // located at page scope; only one card is ever in edit mode at a time.
    const field = this.page.locator(EDIT_FIELD[level]);
    // Opening the field races the outline's own refetches: saving a rename
    // refetches the section, and `verawood` saves a rename twice (`STUDIO-011`),
    // so a refetch that lands after the click re-renders the card and closes its
    // field — before it opens, or between opening and typing. Retry the
    // open-and-type until the field holds the name.
    let typed = false;
    for (let attempt = 0; attempt < 3 && !typed; attempt += 1) {
      // A just-created card can open in edit mode already; clicking the pencil then
      // would toggle the field shut. Only click it when the field is not open.
      if (!(await field.isVisible().catch(() => false))) {
        await card.locator(EDIT_BUTTON[level]).click();
      }
      typed = await field
        .fill(name, { timeout: TIMEOUTS.optionalOverlay })
        .then(async () => (await field.inputValue()) === name)
        .catch(() => false);
    }
    if (!typed) {
      throw new Error(
        `The ${level} edit field did not stay open to take "${name}" after three attempts.`,
      );
    }
    await waitForWrite(
      this.page,
      {
        method: 'POST',
        urlIncludes: `${XBLOCK_PATH}block-v1:`,
        timeout: TIMEOUTS.studioSettingsSave,
      },
      () => field.press('Enter'),
    );
  }

  // --- Menu actions --------------------------------------------------------

  /**
   * Selects a card by clicking its content row — opening the Verawood sidebar's
   * Info panel for it — and waits for the card to gain the selected class. Uses
   * the content row (not the whole card) so a click never lands on the kebab,
   * expander or a child card.
   *
   * A unit is different: the middle of its row is the title link, which
   * navigates to the unit page, and its content row is empty. It selects on a
   * click whose target is the header element itself — its blank space between
   * the title and the badges, which Verawood has only at a wide viewport
   * (`AUTH-002`) and later releases not at all, the header's children covering
   * it — or from the keyboard, the card's sortable row being focusable and
   * selecting on Enter. So a unit is clicked on its header's blank space where
   * there is any, and otherwise selected from the keyboard.
   */
  async select(card: Locator, level: OutlineLevel): Promise<void> {
    if (level === 'unit') {
      const header = card.locator(STUDIO_OUTLINE_PAGE_SELECTORS.unitCardHeader).first();
      await header.scrollIntoViewIfNeeded();
      const point = await this.blankHeaderPoint(header);
      if (point !== null) {
        await this.page.mouse.click(point.x, point.y);
      } else {
        const row = card.locator(STUDIO_OUTLINE_PAGE_SELECTORS.focusableRowAncestor);
        if ((await row.count()) === 0) {
          throw new Error(
            'The unit card has neither blank header space to click nor a focusable row, so it cannot be selected from the outline.',
          );
        }
        await row.focus();
        await row.press('Enter');
      }
    } else {
      await card.locator(STUDIO_OUTLINE_PAGE_SELECTORS.cardContent(level)).first().click();
    }
    await card
      .and(this.page.locator(`.${STUDIO_OUTLINE_PAGE_SELECTORS.selectedCardClass}`))
      .waitFor();
  }

  /**
   * A viewport point on `header` where the topmost element is the header itself
   * rather than one of its children — the middle of the widest such run along
   * the header's vertical centre line, which is where its children sit and so
   * where any gap between them is — or `null` when they leave none.
   */
  private async blankHeaderPoint(header: Locator): Promise<{ x: number; y: number } | null> {
    return header.evaluate((element) => {
      const box = element.getBoundingClientRect();
      const y = box.top + box.height / 2;
      const last = Math.floor(box.right) - 1;
      let bestX = 0;
      let bestWidth = 0;
      let runStart: number | null = null;
      for (let x = Math.ceil(box.left); x <= last + 1; x += 1) {
        const own = x <= last && document.elementFromPoint(x, y) === element;
        if (own) {
          runStart ??= x;
        } else if (runStart !== null) {
          const width = x - runStart;
          if (width > bestWidth) {
            bestX = runStart + (width - 1) / 2;
            bestWidth = width;
          }
          runStart = null;
        }
      }
      return bestWidth === 0 ? null : { x: bestX, y };
    });
  }

  /**
   * Opens the tag drawer for a card through its "Manage tags" kebab item. This
   * selects the card and opens the Align sidebar's embedded drawer — the reliable
   * opener at every level, including units (see `select`). Waits for the drawer to render.
   */
  async openManageTags(card: Locator, level: OutlineLevel): Promise<void> {
    await this.openMenu(card, level);
    await card.locator(outlineMenuItem(level, 'manageTags')).click();
    await this.page.locator('#content-tags-drawer').waitFor();
  }

  private async openMenu(card: Locator, level: OutlineLevel): Promise<void> {
    await card.locator(MENU_BUTTON[level]).click();
  }

  /**
   * Publishes a card through its 3-dot menu (Publish item), waiting for the
   * publish write. Use for a subsection or section (which publish their
   * children); a unit publishes the same way.
   */
  async publish(card: Locator, level: OutlineLevel): Promise<void> {
    await this.openMenu(card, level);
    // Menu items render one per card of this level; scope to the card.
    await card.locator(outlineMenuItem(level, 'publish')).click();
    // The menu item opens a confirmation dialog; its primary button is what
    // actually fires the publish write.
    const confirm = this.page.locator(STUDIO_OUTLINE_PAGE_SELECTORS.dialogPrimaryButton);
    await waitForWrite(
      this.page,
      {
        method: ['POST', 'PATCH'],
        urlIncludes: `${XBLOCK_PATH}block-v1:`,
        timeout: TIMEOUTS.studioSettingsSave,
      },
      () => confirm.click(),
    );
  }

  /**
   * Duplicates a card through its 3-dot menu (Duplicate item) and returns the new
   * block's usage key from the `POST /xblock/` the platform makes. The copy is
   * inserted next to the source under the same parent.
   */
  async duplicate(card: Locator, level: OutlineLevel): Promise<string> {
    await this.openMenu(card, level);
    const response = await waitForWrite(
      this.page,
      { method: 'POST', predicate: (r) => r.url().endsWith(XBLOCK_PATH) },
      () => card.locator(outlineMenuItem(level, 'duplicate')).click(),
    );
    return locatorFromResponse(response);
  }

  /**
   * Deletes a card through its 3-dot menu (Delete item) and confirms the delete
   * dialog, waiting for the `DELETE /xblock/<key>`.
   */
  async delete(card: Locator, level: OutlineLevel): Promise<void> {
    await this.openMenu(card, level);
    await card.locator(outlineMenuItem(level, 'delete')).click();
    const confirm = this.page.locator(STUDIO_OUTLINE_PAGE_SELECTORS.dialogDangerButton);
    await waitForWrite(
      this.page,
      {
        method: 'DELETE',
        urlIncludes: `${XBLOCK_PATH}block-v1:`,
        timeout: TIMEOUTS.studioSettingsSave,
      },
      () => confirm.click(),
    );
  }

  /**
   * Drags a card `steps` places up or down among its siblings with dnd-kit's
   * keyboard sensor — the outline's drag-and-drop, driven by keys rather than a
   * synthesised pointer — and waits for the reorder write the drop fires
   * (`PUT /xblock/<parent> {children}`). The card's **own** drag handle is the
   * sortable button that is a direct child of the card's own row: a section's
   * row also holds its subsections' (and their units') handles further down, so
   * the first handle inside the card would be the wrong level. Keep `steps`
   * within the card's siblings — an Arrow past the last sibling reparents the
   * card into the next container.
   */
  async reorderByKeyboard(card: Locator, direction: 'up' | 'down', steps = 1): Promise<Response> {
    const ownRow = this.page
      .locator(STUDIO_OUTLINE_PAGE_SELECTORS.sortableRow)
      .filter({ has: card })
      .last();
    const handle = ownRow.locator(STUDIO_OUTLINE_PAGE_SELECTORS.ownDragHandle);
    return keyboardDrag(
      this.page,
      handle,
      direction === 'up' ? 'ArrowUp' : 'ArrowDown',
      steps,
      (drop) =>
        waitForWrite(
          this.page,
          {
            method: 'PUT',
            urlIncludes: `${XBLOCK_PATH}block-v1:`,
            timeout: DND_REORDER_TIMEOUT_MS,
          },
          drop,
        ),
    );
  }

  /**
   * Moves a card down (or up) one position among its siblings through its 3-dot
   * menu, waiting for the reorder write (`PUT /xblock/<parent> {children}`). The
   * deterministic counterpart to {@link reorderByKeyboard}: both send the same
   * request.
   */
  async move(card: Locator, level: OutlineLevel, direction: 'up' | 'down'): Promise<void> {
    await this.openMenu(card, level);
    const item = card.locator(outlineMenuItem(level, direction === 'up' ? 'moveUp' : 'moveDown'));
    await waitForWrite(
      this.page,
      {
        method: 'PUT',
        urlIncludes: `${XBLOCK_PATH}block-v1:`,
        timeout: TIMEOUTS.studioSettingsSave,
      },
      () => item.click(),
    );
  }

  /**
   * Expands `subsectionCard` and clicks its "Use unit from library" — the
   * second add button under its units, after "New unit" — then waits for the
   * surface it opens and says which: the Add sidebar's "Add Existing" pane
   * (`'sidebar'` — `main` and `verawood`, with the authoring sidebar) or the
   * modal library picker (`'dialog'`, an outline without the sidebar).
   */
  async openUseLibraryUnit(subsectionCard: Locator): Promise<'dialog' | 'sidebar'> {
    await this.expand(subsectionCard, 'subsection');
    const button = subsectionCard
      .locator(STUDIO_OUTLINE_PAGE_SELECTORS.subsectionUnits)
      .locator(STUDIO_OUTLINE_PAGE_SELECTORS.addChildButton)
      .nth(1);
    await button.waitFor({ state: 'visible', timeout: TIMEOUTS.navigation });
    await button.click();
    const dialog = this.page.locator(LIBRARY_PICKER_SELECTORS.modal);
    const pane = this.page.locator(STUDIO_SIDEBAR_SELECTORS.addExistingPane);
    await dialog.or(pane).first().waitFor({ timeout: TIMEOUTS.navigation });
    return (await dialog.count()) > 0 ? 'dialog' : 'sidebar';
  }

  /**
   * The add buttons for one level of content ("New …", then "Use … from
   * library" where v2 libraries are on): `section` takes the course's own,
   * `subsection` a section card's own and `unit` a subsection card's own —
   * never a nested card's.
   */
  ownAddButtons(level: OutlineLevel, parentCard?: Locator): Locator {
    const s = STUDIO_OUTLINE_PAGE_SELECTORS;
    if (level === 'section') return this.page.locator(s.courseAddChildButtons);
    const card = this.requireParent(level, parentCard);
    return card.locator(
      level === 'subsection' ? s.sectionOwnAddChildButtons : s.subsectionOwnAddChildButtons,
    );
  }

  /** The "Adding a new …" placeholder in the same container as {@link ownAddButtons}. */
  ownAddPlaceholder(level: OutlineLevel, parentCard?: Locator): Locator {
    const s = STUDIO_OUTLINE_PAGE_SELECTORS;
    if (level === 'section') return this.page.locator(s.courseAddPlaceholder);
    const card = this.requireParent(level, parentCard);
    return card.locator(
      level === 'subsection' ? s.sectionOwnAddPlaceholder : s.subsectionOwnAddPlaceholder,
    );
  }

  /** Every "Adding a new …" placeholder on the outline. */
  get addPlaceholders(): Locator {
    return this.page.locator(STUDIO_OUTLINE_PAGE_SELECTORS.addPlaceholder);
  }

  private requireParent(level: OutlineLevel, parentCard: Locator | undefined): Locator {
    if (parentCard === undefined) {
      throw new Error(`Adding a ${level} needs the card it goes in.`);
    }
    return parentCard;
  }

  /**
   * Clicks one level's "Use … from library" (the second of
   * {@link ownAddButtons}, expanding the parent card first) and waits for the
   * surface it opens: the Add sidebar's Add Existing pane (`'sidebar'`) or the
   * modal library picker (`'dialog'`, an outline without the sidebar).
   */
  async openUseLibraryContent(
    level: OutlineLevel,
    parentCard?: Locator,
  ): Promise<'dialog' | 'sidebar'> {
    if (level !== 'section') {
      await this.expand(
        this.requireParent(level, parentCard),
        level === 'unit' ? 'subsection' : 'section',
      );
    }
    const button = this.ownAddButtons(level, parentCard).nth(1);
    await button.waitFor({ state: 'visible', timeout: TIMEOUTS.navigation });
    await button.click();
    const dialog = this.page.locator(LIBRARY_PICKER_SELECTORS.modal);
    const pane = this.page.locator(STUDIO_SIDEBAR_SELECTORS.addExistingPane);
    await dialog.or(pane).first().waitFor({ timeout: TIMEOUTS.navigation });
    return (await dialog.count()) > 0 ? 'dialog' : 'sidebar';
  }

  /**
   * Copies a unit to the clipboard through its outline 3-dot menu's "Copy to
   * clipboard" item, waiting for the content-staging write. The item is the unit
   * menu's only entry with no test id (so it is anchored as such).
   */
  async copyUnitToClipboard(unitCard: Locator): Promise<void> {
    await this.openMenu(unitCard, 'unit');
    await waitForWrite(
      this.page,
      {
        method: 'POST',
        predicate: (r) => r.url().endsWith(CLIPBOARD_PATH),
        timeout: TIMEOUTS.studioSettingsSave,
      },
      () => this.page.locator(STUDIO_OUTLINE_PAGE_SELECTORS.copyToClipboardItem).click(),
    );
  }

  /**
   * Pastes the unit currently on the clipboard into `subsectionCard`, via the
   * outline's "Paste unit" button (which appears only while the clipboard holds a
   * unit), and returns the new unit's usage key. The copy is staged beforehand
   * through the content-staging API (`copyToClipboard`); this release's outline
   * 3-dot menu has no Copy item — that lives on the unit page (TC-00204).
   */
  async pasteUnit(subsectionCard: Locator): Promise<string> {
    // The "Paste unit" button is the last add button in the units container,
    // present only while the clipboard holds a unit (New unit, Use … from
    // library, then Paste unit). No test id distinguishes it, so it is the last
    // — and that is a race: it renders only once the page's clipboard GET has
    // answered, while `.last()` resolves to whichever add button exists now.
    // On a slow target (verawood CI) the wait passed on "Use … from library",
    // the click opened the picker, and the paste POST never came. So gate on
    // the clipboard fetch itself: reload with it awaited, re-expand the outline
    // the reload collapsed, then take the last button.
    await Promise.all([
      this.page.waitForResponse(
        (r) => r.url().endsWith(CLIPBOARD_PATH) && r.request().method() === 'GET',
        { timeout: TIMEOUTS.navigation },
      ),
      this.page.reload(),
    ]);
    await this.setAllExpanded(true);
    await this.expand(subsectionCard, 'subsection');
    const buttons = subsectionCard
      .locator(STUDIO_OUTLINE_PAGE_SELECTORS.subsectionUnits)
      .locator(STUDIO_OUTLINE_PAGE_SELECTORS.addChildButton);
    await buttons.first().waitFor({ state: 'visible', timeout: TIMEOUTS.navigation });
    // The clipboard GET resolved before this locator's own round trip to the
    // page, and React re-renders from that response synchronously, so the
    // paste button is already the last add button by the time it is queried.
    const button = buttons.last();
    await button.waitFor({ state: 'visible', timeout: TIMEOUTS.navigation });
    // Paste stages the copied OLX under the new parent, which is slower than a
    // plain create under load, so allow the heavier content-write budget.
    const response = await waitForWrite(
      this.page,
      {
        method: 'POST',
        predicate: (r) => r.url().endsWith(XBLOCK_PATH),
        timeout: TIMEOUTS.contentWrite,
      },
      () => button.click(),
    );
    return locatorFromResponse(response);
  }

  /**
   * Clicks a card's "View live" link and returns the LMS tab it opens, for the
   * spec to judge its URL. The outline header also carries a course-level "View
   * live"; pass a card to use that card's link, or omit for the header's.
   */
  async viewLive(card?: Locator): Promise<Page> {
    const link = (card ?? this.page).locator(STUDIO_OUTLINE_PAGE_SELECTORS.viewLiveLink).first();
    const [tab] = await Promise.all([this.page.context().waitForEvent('page'), link.click()]);
    await tab.waitForLoadState('domcontentloaded');
    return tab;
  }
}

/**
 * The usage key an xblock create/duplicate response names. The legacy handler
 * answers `{locator}`; a create that instead bounced to a login page (a decayed
 * Studio session) has no JSON and is surfaced with the body prefix.
 */
async function locatorFromResponse(response: Response): Promise<string> {
  const text = await response.text();
  let body: { locator?: string };
  try {
    body = JSON.parse(text) as { locator?: string };
  } catch {
    throw new Error(
      `Creating an outline block returned HTTP ${response.status()} with a non-JSON body ` +
        `(${text.slice(0, 120).replace(/\s+/g, ' ')}). The Studio session may have decayed.`,
    );
  }
  if (typeof body.locator !== 'string') {
    throw new Error(`Creating an outline block returned no locator: ${text.slice(0, 200)}`);
  }
  return body.locator;
}
