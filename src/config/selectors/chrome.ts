/**
 * The site chrome — the header and footer every LMS and MFE page is wrapped
 * in — across the three generations that render it:
 *
 * - **shell**: the `frontend-base` shell (`main`: catalog, learner dashboard,
 *   authn, learning, …). One `<header class="border-bottom">` holding a wide and a
 *   narrow layout, one of them `d-none` (`BASE-002`); a
 *   `<footer class="d-flex flex-column">` with the site logo, the legal line,
 *   the language menu and "Powered by Open edX".
 * - **legacy**: `frontend-component-header` / `-footer` (verawood;
 *   discussions on `main` too): `header.site-header-desktop` or
 *   `.site-header-mobile`, and a footer holding only the Powered-by logo.
 * - **learning**: the legacy package's learning header (verawood),
 *   `header.learning-header`, with the course lockup in place of a main menu.
 *   On `main` course pages render in the shell, whose lockup is a widget of
 *   the learning app.
 *
 * Which pages render which generation is changing app by app while the shell
 * conversion is under way, so nothing here — or in the page objects — lists
 * apps: every anchor is a union of all three, scoped with `:visible` so the
 * shell's hidden layout never matches, and {@link CHROME_SELECTORS.generation}
 * tells the three apart from what actually rendered.
 *
 * The `header*` anchors are resolved *inside* the header element, so none of
 * them names the header itself (a scoped query never matches its own root as
 * an ancestor).
 *
 * Each anchor names the localized string it stands in for.
 */
export const CHROME_SELECTORS = {
  /** The page header, whichever generation rendered it. */
  header:
    ':is(header.border-bottom, header.site-header-desktop, header.site-header-mobile, header.learning-header):visible',

  /** One root per generation, for detecting which one a page rendered. */
  generation: {
    shell: 'header.border-bottom',
    learning: 'header.learning-header',
    legacy: ':is(header.site-header-desktop, header.site-header-mobile)',
  },

  /**
   * The header's brand link — the sheet's "icon on the upper left". The shell
   * wraps a Paragon `Image` in a `pgn__hyperlink`; both legacy headers use
   * `a.logo`.
   */
  headerLogoLink: ':is(a.logo, a.pgn__hyperlink:has(> img)):visible',

  /**
   * Primary navigation links — "Courses", "Programs", "Discover New",
   * "Explore courses". Paragon `NavLink`s in the shell, `nav.main-nav a.nav-link`
   * in the legacy desktop header; the learning header has none.
   */
  headerMainLink: 'a.nav-link:visible',

  /**
   * The signed-out call-to-action links — "Sign in" / "Login", "Register for
   * free" / "Sign Up". Every header generation renders them as buttons-styled
   * anchors; which is which is told apart by `href`, never by label.
   */
  headerAnonymousLink: 'a.btn:visible',

  /**
   * The account menu's trigger — the sheet's "account name as a dropdown". The
   * shell's avatar button, the legacy header's `menu-trigger`, and the learning
   * header's `user-dropdown` toggle ("User Options").
   */
  headerUserMenuTrigger:
    ':is(#user-nav-dropdown, button.menu-trigger, .user-dropdown button.dropdown-toggle):visible',

  /**
   * The account menu's items — "Dashboard", "Profile", "Account", "Order
   * History", "Sign Out" / "Logout" — read by `href`, never by label.
   */
  headerUserMenuItem: '.dropdown-menu a.dropdown-item:visible',

  /**
   * The Help link, rendered only where `SUPPORT_URL` is configured: the
   * learning header's `text-gray-700` link, or a secondary-navigation link in
   * the shell and the legacy desktop header.
   */
  headerHelpLink:
    ':is(a.text-gray-700, .secondary-nav-links a, nav.secondary-menu-container a.nav-link):visible',

  /**
   * The course lockup — the course's organization, number and name beside the
   * logo: the learning header's `.course-title-lockup`, or, in the shell, the
   * learning app's widget among the primary links — an unclassed block around
   * its `.course-title`. The legacy lockup wraps its title the same way one
   * level down, so the second form is taken only outside a legacy lockup.
   */
  headerCourseLockup:
    ':is(.course-title-lockup, div:has(> .course-title):not(.course-title-lockup *)):visible',

  /** The primary link marking the page the visitor is on ("Courses" on the dashboard). */
  headerActiveMainLink: 'a.nav-link.active:visible',

  /**
   * The narrow layout's menu toggle — the shell's `button.btn-outline` (which
   * has no accessible name, `BASE-003`), the legacy mobile header's "Main Menu"
   * `icon-button` (the left one; the right one is the account menu).
   */
  headerMenuToggle:
    ':is(header.border-bottom button.btn-outline, .site-header-mobile .justify-content-start button.icon-button):visible',

  /**
   * The menu the toggle opens: a `nav flex-column` in both — inside a focus
   * lock in the shell, inside the left `Menu` of the legacy mobile header.
   */
  headerMenuPanel:
    ':is(header.border-bottom [data-focus-lock-disabled], .site-header-mobile .justify-content-start) .nav.flex-column',

  /**
   * The legacy mobile header's account menu button — the right `icon-button`,
   * "Account Menu". It is there signed out too: the narrow legacy layout keeps
   * "Login" and "Sign Up" inside it rather than beside it.
   */
  headerAccountMenuToggle: '.site-header-mobile .justify-content-end button.icon-button:visible',

  /** The menu that button opens (a `nav flex-column`, like the main menu's). */
  headerAccountMenuPanel: '.site-header-mobile .justify-content-end .nav.flex-column',

  /** The page footer, whichever generation rendered it. */
  footer: 'footer:visible',

  /**
   * The footer's image links: the site logo (shell only) and "Powered by Open
   * edX" (both generations, always the last).
   */
  footerImageLink: 'a:has(> img)',

  /**
   * The shell footer's legal line — "© {year} {siteName}." — the first of its
   * small centred notices. The legacy footer has none (`FOOTER-001`).
   */
  footerLegalNotice: '.text-center.x-small',

  /**
   * The shell's language menu toggle — "Change language: English" — in the
   * header's dropdown layouts (`sm` and up) and the footer. Below `sm` the
   * header offers the languages as a collapsible in its menu panel instead,
   * with no toggle of this shape. Told apart from the account menu's toggle by
   * its label: the current language's name, marked with that language's code
   * (`<span lang="en">`). The id is generated (`:r0:`), one per instance.
   */
  languageMenuToggle: 'button.dropdown-toggle:has(span[lang])',

  /** The toggle's label: the current language's name, its code in `lang`. */
  languageMenuCurrent: 'span[lang]',

  /** An open language menu: the dropdown holding the language names. */
  languageMenuOpen: '.dropdown-menu.show:has(a.dropdown-item[lang])',
} as const;

/**
 * The languages a language menu offers, scoped to the menu its toggle
 * (`toggleId`) labels: each item is the language's name in that language,
 * marked with its code (`<a class="dropdown-item" lang="es-419">`), the
 * current one `.active`. Narrowed to one language with `code`.
 */
export function languageMenuItems(toggleId: string, code?: string): string {
  const lang = code === undefined ? '[lang]' : `[lang="${code}"]`;
  return `.dropdown-menu[aria-labelledby="${toggleId}"] a.dropdown-item${lang}`;
}
