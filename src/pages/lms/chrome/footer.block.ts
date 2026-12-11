import type { Locator, Page } from '@playwright/test';

import { CHROME_SELECTORS } from '../../../config';
import { LanguageMenuBlock } from './language-menu.block';

/**
 * The page footer, over both footer generations (the frontend-base shell's and
 * `frontend-component-footer`'s). Locators and readings only.
 */
export class FooterBlock {
  readonly root: Locator;
  /** Every link the footer renders — theme data, so never asserted as a set. */
  readonly links: Locator;
  readonly imageLinks: Locator;
  /** "Powered by Open edX" — the last image link in both generations. */
  readonly poweredByLink: Locator;
  /** The shell's "© {year} {siteName}." line; absent from the legacy footer. */
  readonly legalNotice: Locator;
  /** The shell footer's language menu; absent from the legacy footer. */
  readonly languageMenu: LanguageMenuBlock;

  constructor(private readonly page: Page) {
    this.root = page.locator(CHROME_SELECTORS.footer).first();
    this.links = this.root.locator('a[href]');
    this.imageLinks = this.root.locator(CHROME_SELECTORS.footerImageLink);
    this.poweredByLink = this.imageLinks.last();
    this.legalNotice = this.root.locator(CHROME_SELECTORS.footerLegalNotice).first();
    this.languageMenu = new LanguageMenuBlock(page, this.root);
  }

  /** The absolute URLs of every footer link, in document order. */
  async linkUrls(): Promise<readonly string[]> {
    await this.root.waitFor();
    return this.hrefs(this.links);
  }

  /** Whether an image link's picture actually loaded (a broken logo reads `false`). */
  async imageLoaded(link: Locator): Promise<boolean> {
    return link
      .locator('img')
      .evaluate(
        (img) => (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth > 0,
      );
  }

  /** Rendered heights of the footer's image links' pictures, in document order. */
  async imageHeights(): Promise<readonly number[]> {
    await this.root.waitFor();
    // Heights are only final once each picture has loaded.
    await this.imageLinks.locator('img').evaluateAll((images) =>
      Promise.all(
        images.map((img) =>
          (img as HTMLImageElement).complete
            ? Promise.resolve()
            : new Promise((resolve) => {
                img.addEventListener('load', resolve, { once: true });
                img.addEventListener('error', resolve, { once: true });
              }),
        ),
      ),
    );
    return this.imageLinks
      .locator('img')
      .evaluateAll((images) => images.map((img) => img.getBoundingClientRect().height));
  }

  /** The absolute URLs a set of footer links point at. */
  async hrefs(links: Locator): Promise<readonly string[]> {
    const base = this.page.url();
    const raw = await links.evaluateAll((anchors) =>
      anchors.map((anchor) => anchor.getAttribute('href') ?? ''),
    );
    return raw.map((href) => new URL(href, base).toString());
  }
}
