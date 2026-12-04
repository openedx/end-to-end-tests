import { expect, test } from '../../../src/fixtures';
import { checkA11y } from '../../../src/a11y';
import { LIBRARY_ROLES, listRoles } from '../../../src/api';
import { TIMEOUTS, VIEWPORTS } from '../../../src/config';
import { issue, testId } from '../../../src/reporting';
import { RBAC_TAGS, ADMIN_CONSOLE_A11Y_BASELINE } from '../helpers';

/** How far the matrix is scrolled inside its card: enough to move every header out if it were not pinned. */
const SCROLL_BY = { x: 60, y: 400 } as const;
/** The page scroll past which the console renders its scroll-to-top control (`AnchorButton`). */
const SCROLL_TO_TOP_APPEARS_AFTER = 300;
/**
 * Newer consoles show a list of roles on this tab and keep the matrix on each
 * role's own page, one scope type at a time, so every case here fails at the
 * tab until it is rewritten for that page. Keyed to what the tab rendered.
 */
const RBAC_019 =
  "RBAC-019: the Roles and Permissions tab lists the roles instead of the permission matrix, which moved to each role's Comparison tab (frontend-app-admin-console#296)";

/**
 * The console's **Roles and Permissions** tab — the static matrix of what each
 * role may do, in a Courses half and a Libraries half.
 *
 * Nothing here reads a label: the columns, the functional-area headings and the
 * per-cell "Permission granted in <Role> role" are all localized copy
 * (`RBAC-001`). The matrix's *content* is checked against the platform instead:
 * the library role catalog (`roles/`) publishes each library role's permission list, and
 * the Libraries half renders exactly one row per permission, so each column's
 * granted cells must equal that role's permission count. The Courses half is
 * curated rather than one row per permission — 32 rows against `course_admin`'s
 * 33 permissions, some grouped and one ("Create course") outside course scope —
 * so it is asserted structurally and its counts are recorded in the plan
 * instead of encoded here.
 *
 * The tab is not flag-gated, but the role catalog is permission-gated: the
 * viewer must hold a role in the scope the console was opened on (openedx-authz
 * 2.x wants the scope type's view-team permission in any scope). The worker
 * author is its library's `library_admin`, which is why these run on a library
 * scope. From frontend-app-admin-console#268 (`rbac-console-next`) the same
 * permission also decides which **halves** exist — a library-only viewer gets
 * no Courses half — so every case takes `matrixBothHalves`, which has the
 * author hold a course role too.
 */
test.describe(
  'Roles and Permissions console — permission matrix',
  { tag: ['@regression', ...RBAC_TAGS, '@content-libraries'] },
  () => {
    test.describe.configure({ timeout: TIMEOUTS.contentTest });

    test(
      'matrixes both scope types, marking the roles that are not yet available',
      {
        annotation: [
          testId('TC-00569'),
          issue('https://github.com/openedx/wg-build-test-release/issues/609'),
        ],
      },
      async ({ page, adminConsole, authoringLibrary, studioAuthorSession, matrixBothHalves }) => {
        void studioAuthorSession;
        void matrixBothHalves;
        const matrix = adminConsole.matrix;
        await adminConsole.console.goto(authoringLibrary.id);
        test.fail(await matrix.replacedByRolesList(), RBAC_019);
        await matrix.open();

        // Courses is the half the tab opens on, with four role columns after the
        // row-label column.
        expect(await matrix.shownGroup()).toBe('courses');
        await expect(matrix.headers).toHaveCount(5);

        // A role the build offers but has not implemented is greyed — its header
        // and every one of its cells — and its label carries a help cursor that
        // opens an explanation on hover. `verawood` holds back Course Editor and
        // Course Auditor this way; `main` holds back none
        // (`rbac-console-next`, asserted below).
        const courseRows = await matrix.rows.count();
        expect(courseRows).toBeGreaterThan(0);
        let heldBack = 0;
        for (const column of [1, 2, 3, 4]) {
          const states = await matrix.columnStates(column);
          // No cell is left blank: each column states something for every row,
          // whether that is granted, not granted, or greyed out.
          expect(states.marked).toBe(courseRows);
          expect([0, courseRows]).toContain(states.comingSoon);
          heldBack += Number(states.comingSoon > 0);
        }
        // Course Admin is always live.
        expect((await matrix.columnStates(1)).comingSoon).toBe(0);
        await expect(matrix.comingSoonHeaders).toHaveCount(heldBack);
        await expect(matrix.tooltip).toHaveCount(0);
        for (let index = 0; index < heldBack; index += 1) {
          await matrix.hoverComingSoonHeader(index);
          await expect(matrix.tooltip).toHaveCount(1);
        }

        // Every functional area carries an info icon with its own tooltip.
        await expect(matrix.groupRows.first()).toBeVisible();
        await matrix.hoverGroupInfo();
        await expect(matrix.tooltip).toHaveCount(1);

        // The Libraries half: the four library roles, none of them held back.
        await matrix.showGroup('libraries');
        expect(await matrix.shownGroup()).toBe('libraries');
        await expect(matrix.headers).toHaveCount(5);
        await expect(matrix.comingSoonHeaders).toHaveCount(0);
        await expect(matrix.groupRows).toHaveCount(4);

        // Every cell states something here too, and the roles are ordered as the
        // API orders them: each role grants a superset of the next one's.
        const libraryRows = await matrix.rows.count();
        const granted: number[] = [];
        for (const [index] of LIBRARY_ROLES.entries()) {
          const states = await matrix.columnStates(index + 1);
          expect(states.marked).toBe(libraryRows);
          expect(states.comingSoon).toBe(0);
          granted.push(states.granted);
        }
        expect(granted).toEqual([...granted].sort((a, b) => b - a));

        await checkA11y(page, {
          label: 'admin-console-permission-matrix',
          additionalBaseline: ADMIN_CONSOLE_A11Y_BASELINE,
        });
      },
    );

    test(
      'offers every course role, none of them held back',
      { tag: '@rbac-console-next', annotation: testId('TC-00569') },
      async ({ adminConsole, authoringLibrary, studioAuthorSession, matrixBothHalves }) => {
        void studioAuthorSession;
        void matrixBothHalves;
        const matrix = adminConsole.matrix;
        await adminConsole.console.goto(authoringLibrary.id);
        test.fail(await matrix.replacedByRolesList(), RBAC_019);
        await matrix.open();
        expect(await matrix.shownGroup()).toBe('courses');

        // Course Editor and Course Auditor are live like the other two
        // (frontend-app-admin-console#209): no greyed header, and every cell of
        // every column says granted or not granted.
        await expect(matrix.headers).toHaveCount(5);
        await expect(matrix.comingSoonHeaders).toHaveCount(0);
        const courseRows = await matrix.rows.count();
        for (const column of [1, 2, 3, 4]) {
          const states = await matrix.columnStates(column);
          expect(states.comingSoon, `column ${column} greyed cells`).toBe(0);
          expect(states.granted + states.denied, `column ${column} stated cells`).toBe(courseRows);
        }
      },
    );

    test(
      'keeps the matrix headers in view while it is scrolled',
      // The card that scrolls the matrix at phone width came with
      // frontend-app-admin-console#250; `verawood`'s console has none.
      { tag: '@rbac-console-next', annotation: testId('TC-00569') },
      async ({ page, adminConsole, authoringLibrary, studioAuthorSession, matrixBothHalves }) => {
        void studioAuthorSession;
        void matrixBothHalves;
        const matrix = adminConsole.matrix;
        await adminConsole.console.goto(authoringLibrary.id);
        test.fail(await matrix.replacedByRolesList(), RBAC_019);
        await matrix.open();

        // Since admin-console#250 the matrix fits a desktop window, so there is
        // nothing to scroll it by; the window is narrowed to a phone's, where
        // the card around the matrix becomes its scroller in both directions.
        // (Narrowed after the tab is open: at this width Paragon folds the tabs
        // into an overflow menu.)
        await page.setViewportSize(VIEWPORTS.phone.viewport);
        await expect.poll(async () => (await matrix.overflow()).x).toBeGreaterThan(0);
        expect((await matrix.overflow()).y).toBeGreaterThan(SCROLL_BY.y);

        // A role column's header stays where it is while the rows scroll up
        // under it.
        const pinned = await matrix.headerOffset();
        await matrix.scrollMatrixBy(0, SCROLL_BY.y);
        await expect.poll(async () => (await matrix.matrixScroll()).y).toBe(SCROLL_BY.y);
        expect(await matrix.headerOffset()).toEqual(pinned);
        // Sideways it goes with its column — still at the top of the card, moved
        // left by exactly what the rows were.
        await matrix.scrollMatrixBy(SCROLL_BY.x, 0);
        await expect.poll(async () => (await matrix.matrixScroll()).x).toBe(SCROLL_BY.x);
        expect(await matrix.headerOffset()).toEqual({ x: pinned.x - SCROLL_BY.x, y: pinned.y });

        // The scroll-to-top control is not there until the page itself has
        // scrolled well down; then it takes the page back to the top and goes.
        await expect(matrix.scrollToTopButton).toHaveCount(0);
        await matrix.scrollPageTo(SCROLL_TO_TOP_APPEARS_AFTER + 100);
        await expect(matrix.scrollToTopButton).toBeVisible();
        await matrix.scrollToTopButton.click();
        await expect.poll(() => matrix.pageScroll()).toBe(0);
        await expect(matrix.scrollToTopButton).toHaveCount(0);
      },
    );

    test(
      'renders one library permission per row, as the API lists them',
      {
        tag: '@rbac-console-next',
        annotation: [
          testId('TC-00569'),
          issue('https://github.com/openedx/wg-build-test-release/issues/609'),
        ],
      },
      async ({
        page,
        config,
        adminConsole,
        authoringLibrary,
        studioAuthorSession,
        matrixBothHalves,
      }) => {
        void studioAuthorSession;
        void matrixBothHalves;
        const matrix = adminConsole.matrix;
        await adminConsole.console.goto(authoringLibrary.id);
        test.fail(await matrix.replacedByRolesList(), RBAC_019);
        await matrix.open();
        await matrix.showGroup('libraries');

        // The Libraries half is a rendering of the role catalog: one row per
        // library permission, and each role column's ticks are exactly the
        // permissions that role holds. (`verawood` renders three rows more than
        // the API advertises — wg#609 — which is why this is capability-gated.)
        const advertised = await listRoles(page.request, config, authoringLibrary.id);
        const permissionCount = (role: string) =>
          advertised.find((entry) => entry.role === role)?.permissions.length ?? -1;
        const libraryRows = await matrix.rows.count();
        expect(libraryRows).toBe(permissionCount('library_admin'));
        for (const [index, role] of LIBRARY_ROLES.entries()) {
          const states = await matrix.columnStates(index + 1);
          expect(
            { role, ...states },
            `column ${index + 1} should render ${role}'s ${permissionCount(role)} permissions`,
          ).toEqual({
            role,
            granted: permissionCount(role),
            denied: libraryRows - permissionCount(role),
            comingSoon: 0,
            marked: libraryRows,
          });
        }
      },
    );
  },
);
