import {
  allowLtiPiiSharing,
  COURSE_LIVE_CONFIG_PATH,
  fetchCourseApps,
  fetchCourseLiveConfiguration,
  fetchCourseLiveProviders,
} from '../../../src/api';
import { TIMEOUTS } from '../../../src/config';
import { expect, test } from '../../../src/fixtures';
import { issue, knownGap } from '../../../src/reporting';

/**
 * "Configure Live" in Pages & Resources: the Live app's dialog, where a
 * provider's LTI settings are entered and the app is switched on. The UI
 * drives; `course_apps` (is Live on) and the Live configuration API (provider
 * and LTI settings) decide what was saved, and the grid's "Enabled" badge is
 * the rendering that has to follow.
 *
 * Saving cannot be automated on a target that has saved any course-level LTI
 * configuration before (`PLAT-012`), so the save case is held as a `fixme`;
 * what the dialog loads is asserted on its own.
 *
 * The error case intercepts one route under ADR-0003: the dialog's read of the
 * Live configuration (`GET /api/course_live/course/<key>/`) is made to answer
 * 500, which a healthy target cannot be made to do on demand, and only the
 * dialog's rendering is asserted.
 *
 * No BTR case covers this dialog (the Redux-removal test plan, section 5), so
 * no `test_id`.
 */

/** LTI values unique to one test (its own data). */
function liveValues(suffix: string) {
  return {
    consumerKey: `e2e-key-${suffix}`,
    consumerSecret: `e2e-secret-${suffix}`,
    launchUrl: `https://live.example.com/e2e/${suffix}`,
    launchEmail: `e2e-${suffix}@example.com`,
  };
}

test.describe(
  'Pages & Resources — Live settings',
  { tag: ['@regression', '@studio', '@author', '@mfe-authoring'] },
  () => {
    test.describe.configure({ timeout: TIMEOUTS.contentTest });

    test("opens on the course's providers and configuration", async ({
      page,
      config,
      authoredCourse,
      liveSettingsPage,
      studioAuthorSession,
    }) => {
      void studioAuthorSession;
      // Author Studio API off the browser's own session — see course-lifecycle.spec.ts.
      const api = page.request;
      const { courseKey } = authoredCourse;
      const available = Object.keys(
        (await fetchCourseLiveProviders(api, config, courseKey)).available,
      );
      const live = await fetchCourseLiveConfiguration(api, config, courseKey);
      // The worker course is never allowed to share personal data with LTI
      // tools, which is what this case reads back.
      expect(live.pii_sharing_allowed).toBe(false);

      await liveSettingsPage.goto(courseKey);
      // One box per provider the platform offers, one of them selected.
      for (const id of available) {
        await expect(liveSettingsPage.providerBox(id)).toBeVisible();
      }
      await expect(liveSettingsPage.providerBoxes).toHaveCount(available.length);
      await expect(liveSettingsPage.selectedProvider).toHaveCount(1);
      // Personal-data sharing is off, so the dialog asks for it in place of
      // the LTI fields.
      await expect(liveSettingsPage.requestPiiNotice).toBeVisible();
      await expect(liveSettingsPage.field('consumerKey')).toHaveCount(0);
    });

    // PLAT-012: every course-level LTI configuration (Live, an LTI discussion
    // provider) is stored with an empty block location under a unique index,
    // so only the first one saved on an installation succeeds; every later
    // save answers 500. The body is the intended journey.
    test.fixme(
      'saving the LTI fields with Live switched on enables the app and keeps the values',
      {
        annotation: knownGap(
          'PLAT-012: saving a Live configuration answers 500 (IntegrityError on the empty LTI ' +
            'configuration location) once any course-level LTI configuration exists.',
        ),
      },
      async ({
        page,
        config,
        adminLms,
        authoringCourse,
        liveSettingsPage,
        studioAuthorSession,
      }) => {
        void studioAuthorSession;
        // Author Studio API off the browser's own session — see course-lifecycle.spec.ts.
        const api = page.request;
        const { courseKey } = authoringCourse;
        const values = liveValues(test.info().testId.slice(-6));
        // The LTI fields show only in a course allowed to share personal data
        // with LTI tools, a site-operator setting.
        await adminLms((admin) => allowLtiPiiSharing(admin, config, courseKey));
        const liveEnabled = async () =>
          (await fetchCourseApps(api, config, courseKey)).find((app) => app.id === 'live')
            ?.enabled ?? false;
        expect(await liveEnabled()).toBe(false);

        await liveSettingsPage.gotoGrid(courseKey);
        const badgesBefore = await liveSettingsPage.gridEnabledBadges.count();

        await liveSettingsPage.goto(courseKey);
        await liveSettingsPage.selectProvider('zoom');
        await liveSettingsPage.fillFields(values);
        await liveSettingsPage.setEnabled(true);
        expect((await liveSettingsPage.save()).status()).toBeLessThan(300);

        // The platform has Live on, with the provider and the values entered.
        await expect.poll(liveEnabled).toBe(true);
        const live = await fetchCourseLiveConfiguration(api, config, courseKey);
        expect(live.provider_type).toBe('zoom');
        expect(live.lti_configuration?.lti_1p1_client_key).toBe(values.consumerKey);
        expect(live.lti_configuration?.lti_1p1_launch_url).toBe(values.launchUrl);
        expect(
          live.lti_configuration?.lti_config?.additional_parameters?.custom_instructor_email,
        ).toBe(values.launchEmail);

        // Back on the grid, one more app card reads "Enabled".
        await expect(liveSettingsPage.gridEnabledBadges).toHaveCount(badgesBefore + 1);

        // Opened again, the dialog shows Live on and the saved values (the
        // secret is never sent back, so it is not among them).
        await liveSettingsPage.goto(courseKey);
        await expect(liveSettingsPage.enableToggle).toBeChecked();
        await expect(liveSettingsPage.providerBox('zoom')).toContainClass(
          'pgn__selectable_box-active',
        );
        await expect(liveSettingsPage.field('consumerKey')).toHaveValue(values.consumerKey);
        await expect(liveSettingsPage.field('launchUrl')).toHaveValue(values.launchUrl);
        await expect(liveSettingsPage.field('launchEmail')).toHaveValue(values.launchEmail);
      },
    );

    test(
      'a Live configuration that fails to load shows an error, not an empty form',
      {
        annotation: [
          issue('https://github.com/openedx/frontend-app-authoring/pull/3400'),
          knownGap(
            'AUTH-008: on master the Live dialog ignores a failed configuration read and ' +
              'renders an empty form that a Save would write over the saved settings.',
          ),
        ],
      },
      async ({ page, authoredCourse, liveSettingsPage, studioAuthorSession }) => {
        void studioAuthorSession;
        test.fail(
          true,
          'AUTH-008: the Live dialog shows an empty form when its configuration read fails ' +
            '(fixed by frontend-app-authoring#3400).',
        );
        // ADR-0003: one route, made to fail, for this test only. The course is
        // only read.
        const route = `**${COURSE_LIVE_CONFIG_PATH}**`;
        await page.route(route, (intercepted) =>
          intercepted.request().method() === 'GET'
            ? intercepted.fulfill({ status: 500, body: '' })
            : intercepted.continue(),
        );
        try {
          await liveSettingsPage.goto(authoredCourse.courseKey);
          await expect(liveSettingsPage.connectionError).toBeVisible();
          await expect(liveSettingsPage.enableToggle).toHaveCount(0);
          await expect(liveSettingsPage.selectedProvider).toHaveCount(0);
        } finally {
          await page.unroute(route);
        }
      },
    );
  },
);
