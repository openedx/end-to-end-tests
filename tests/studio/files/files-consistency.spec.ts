import type { APIRequestContext } from '@playwright/test';

import { buildSection, fetchAllAssets, uploadAsset, type CourseAsset } from '../../../src/api';
import { TIMEOUTS, type AppConfig } from '../../../src/config';
import { expect, test } from '../../../src/fixtures';

/**
 * The Studio Files page keeping its list true to the course: every file past
 * the first request's 50, a same-name upload that replaces a file rather than
 * adding one, filters that follow a lock and an unlock, the "active" state of
 * one file surviving another file's Info, and a file added behind the page's
 * back showing once the author comes back to the page inside the app.
 *
 * The UI drives; the assets API (`/assets/<key>/`) decides what the course
 * holds, and the rendered cards (keyed by asset id) are compared with it. Each
 * test seeds its own files into its own `authoringCourse`.
 *
 * No BTR case covers these (the Redux-removal test plan, section 4a), so no
 * `test_id`. Gated on `@studio @author @mfe-authoring`.
 */
const PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c6360000002000100',
  'hex',
);

async function seed(
  request: APIRequestContext,
  config: AppConfig,
  courseKey: string,
  name: string,
  buffer: Buffer = PNG,
): Promise<CourseAsset> {
  return uploadAsset(request, config, courseKey, { name, mimeType: 'image/png', buffer });
}

test.describe(
  'Studio files — consistency',
  { tag: ['@regression', '@studio', '@author', '@mfe-authoring'] },
  () => {
    test.describe.configure({ timeout: TIMEOUTS.contentTest });

    test('lists every file past the first 50 the page loads at once', async ({
      page,
      config,
      authoringCourse,
      filesPage,
      studioAuthorSession,
    }) => {
      void studioAuthorSession;
      const key = authoringCourse.courseKey;
      const suffix = test.info().testId.slice(-6);
      // More than one request's worth: the page asks for 50 at a time.
      const total = 55;
      const names = Array.from(
        { length: total },
        (_, i) => `e2e-many-${String(i).padStart(2, '0')}-${suffix}.png`,
      );
      for (let i = 0; i < names.length; i += 5) {
        await Promise.all(
          names.slice(i, i + 5).map((name) => seed(page.request, config, key, name)),
        );
      }
      const seeded = (await fetchAllAssets(page.request, config, key)).map((a) => a.id).sort();
      expect(seeded).toHaveLength(total);

      await filesPage.goto(key);
      await filesPage.setView('card');

      // The table shows 50 a page, so it pages; the two pages together hold
      // every file the course has, each once.
      await expect(filesPage.cards).toHaveCount(50);
      await expect(filesPage.pager).toBeVisible();
      const firstPage = await filesPage.cardIds();
      await filesPage.nextPage();
      await expect(filesPage.cards).toHaveCount(total - 50);
      const secondPage = await filesPage.cardIds();
      expect([...firstPage, ...secondPage].sort()).toEqual(seeded);
    });

    test('asks before overwriting a file of the same name: Cancel keeps it, Overwrite replaces it', async ({
      page,
      config,
      authoringCourse,
      filesPage,
      studioAuthorSession,
    }) => {
      void studioAuthorSession;
      const key = authoringCourse.courseKey;
      const suffix = test.info().testId.slice(-6);
      const name = `e2e-same-${suffix}.png`;
      const original = await seed(page.request, config, key, name);
      await seed(page.request, config, key, `e2e-other-${suffix}.png`);
      // The same name, different bytes: what replaces the file is visible in
      // its size and in what its URL serves.
      const replacement = Buffer.concat([PNG, Buffer.alloc(64)]);
      // By id: the list is newest first, and an overwrite makes the file newest.
      const stored = async () =>
        (await fetchAllAssets(page.request, config, key))
          .map((a) => ({ id: a.id, size: a.file_size }))
          .sort((a, b) => a.id.localeCompare(b.id));
      const before = await stored();

      await filesPage.goto(key);
      await filesPage.setView('card');
      await expect(filesPage.cards).toHaveCount(2);

      // Cancel: the dialog names the file, and nothing is uploaded.
      await filesPage.upload([{ name, mimeType: 'image/png', buffer: replacement }]);
      await expect(filesPage.overwriteDialog(name)).toBeVisible();
      await filesPage.cancelOverwrite(name);
      expect(await stored()).toEqual(before);
      await expect(filesPage.cards).toHaveCount(2);

      // Overwrite: the same file (same id) now holds the new bytes, and the
      // list still has two files.
      await filesPage.upload([{ name, mimeType: 'image/png', buffer: replacement }]);
      const uploaded = await filesPage.confirmOverwrite(name);
      expect(uploaded.status()).toBeLessThan(300);
      await expect
        .poll(stored)
        .toEqual(
          before.map((a) => (a.id === original.id ? { id: a.id, size: replacement.length } : a)),
        );
      await expect(filesPage.cards).toHaveCount(2);
      await expect(filesPage.card(original.id)).toBeVisible();
    });

    test('the Locked filter lists a file once it is locked and drops it once unlocked', async ({
      page,
      config,
      authoringCourse,
      filesPage,
      studioAuthorSession,
    }) => {
      void studioAuthorSession;
      const key = authoringCourse.courseKey;
      const suffix = test.info().testId.slice(-6);
      const target = await seed(page.request, config, key, `e2e-lock-${suffix}.png`);
      await seed(page.request, config, key, `e2e-open-${suffix}.png`);
      const lockedOf = async () =>
        (await fetchAllAssets(page.request, config, key)).find((a) => a.id === target.id)?.locked;

      await filesPage.goto(key);
      await filesPage.setView('card');

      // Nothing is locked yet: the filter lists nothing.
      await filesPage.filterBy('locked');
      await expect(filesPage.cards).toHaveCount(0);
      await filesPage.clearFilters();
      await expect(filesPage.cards).toHaveCount(2);

      // Locked, the file is the one the filter lists.
      await filesPage.toggleLock(target.id);
      await expect.poll(lockedOf).toBe(true);
      await filesPage.filterBy('locked');
      await expect(filesPage.card(target.id)).toBeVisible();
      await expect(filesPage.cards).toHaveCount(1);

      // Unlocked from under the filter, it drops out of it.
      await filesPage.toggleLock(target.id);
      await expect.poll(lockedOf).toBe(false);
      await expect(filesPage.cards).toHaveCount(0);
    });

    test("opening one file's info and then another's keeps the first counted as active", async ({
      page,
      config,
      authoringCourse,
      filesPage,
      studioAuthorSession,
    }) => {
      void studioAuthorSession;
      const key = authoringCourse.courseKey;
      const suffix = test.info().testId.slice(-6);
      const used = await seed(page.request, config, key, `e2e-used-${suffix}.png`);
      const unused = await seed(page.request, config, key, `e2e-unused-${suffix}.png`);
      // One component embeds the first file, which makes it "active".
      await buildSection(page.request, config, key, `E2E active ${suffix}`, {
        subsections: [
          { units: [{ blocks: [{ html: `<p><img src="${used.portable_url}" alt="" /></p>` }] }] },
        ],
      });
      await expect
        .poll(async () =>
          (await fetchAllAssets(page.request, config, key))
            .map((a) => [a.id, a.usage_locations?.length ?? 0])
            .sort(),
        )
        .toEqual(
          [
            [used.id, 1],
            [unused.id, 0],
          ].sort(),
        );

      await filesPage.goto(key);
      await filesPage.setView('card');

      // The first file's info, then the second's (each fetches that file's
      // usage)…
      await filesPage.openInfo(used.id);
      await expect(filesPage.infoUsageLinks).toHaveCount(1);
      await filesPage.closeInfo();
      await filesPage.openInfo(unused.id);
      await expect(filesPage.infoUsageLinks).toHaveCount(0);
      await filesPage.closeInfo();

      // …and the Active filter still lists the first file, and only it.
      await filesPage.filterBy('active');
      await expect(filesPage.card(used.id)).toBeVisible();
      await expect(filesPage.cards).toHaveCount(1);
    });

    test('a file added behind the page is listed after leaving and coming back in the app', async ({
      page,
      config,
      authoringCourse,
      filesPage,
      studioAuthorSession,
    }) => {
      void studioAuthorSession;
      const key = authoringCourse.courseKey;
      const suffix = test.info().testId.slice(-6);
      const first = await seed(page.request, config, key, `e2e-first-${suffix}.png`);

      await filesPage.goto(key);
      await filesPage.setView('card');
      await expect(filesPage.card(first.id)).toBeVisible();
      await expect(filesPage.cards).toHaveCount(1);

      // Another file reaches the course while the page is open (as from a
      // second tab).
      const added = await seed(page.request, config, key, `e2e-added-${suffix}.png`);

      // Away to Pages & Resources and back to Files, both through the
      // header's in-app links: the list holds the new file.
      await filesPage.openFromContentMenu('/pages-and-resources');
      await filesPage.returnFromContentMenu();
      await filesPage.setView('card');
      await expect(filesPage.card(added.id)).toBeVisible();
      await expect(filesPage.cards).toHaveCount(2);
    });
  },
);
