import type { APIRequestContext } from '@playwright/test';

import {
  allowLtiPiiSharing,
  fetchDiscussionProviders,
  fetchDiscussionsConfiguration,
  updateDiscussionsConfiguration,
  type DiscussionsConfiguration,
} from '../../../src/api';
import { TIMEOUTS, type AppConfig } from '../../../src/config';
import { expect, test } from '../../../src/fixtures';
import { DiscussionSettingsPage } from '../../../src/pages/studio/pages-resources/discussion-settings.page';

/**
 * "Configure discussions" in Pages & Resources: the Discussion app's two-step
 * dialog (provider, then that provider's settings). The UI drives; Studio's
 * discussion configuration API (`/api/discussions/v0/course/<key>/settings`)
 * decides what was saved. The dialog's own rendering is asserted only where
 * it is the case: the provider it shows selected, the values its form opens
 * with, the step it flags as incomplete, the confirmation it asks for.
 *
 * The tests that write use the worker's course and put back the settings they
 * touched, whatever happens; the provider change runs as the administrator on
 * a course of the test's own and is never confirmed. No BTR case covers this
 * dialog (the Redux-removal test plan, section 5), so no `test_id`.
 */

/** A blackout period the tests seed, far in the future so it stays "upcoming". */
const BLACKOUT = ['2099-03-10T08:00', '2099-03-12T17:00'] as const;

/** What a test changes, read back so it can be put back. */
type Touched = Pick<DiscussionsConfiguration, 'posting_restrictions'> & {
  readonly plugin: {
    readonly allow_anonymous_to_peers: boolean;
    readonly discussion_blackouts: readonly (readonly [string, string])[];
    readonly discussion_topics: Readonly<Record<string, { readonly id: string }>>;
  };
};

async function snapshot(
  request: APIRequestContext,
  config: AppConfig,
  courseKey: string,
): Promise<Touched> {
  const current = await fetchDiscussionsConfiguration(request, config, courseKey);
  const plugin = current.plugin_configuration;
  return {
    posting_restrictions: current.posting_restrictions,
    plugin: {
      allow_anonymous_to_peers: plugin.allow_anonymous_to_peers ?? false,
      discussion_blackouts: plugin.discussion_blackouts ?? [],
      discussion_topics: plugin.discussion_topics ?? { General: { id: 'course' } },
    },
  };
}

async function restore(
  request: APIRequestContext,
  config: AppConfig,
  courseKey: string,
  touched: Touched,
): Promise<void> {
  await updateDiscussionsConfiguration(request, config, courseKey, {
    posting_restrictions: touched.posting_restrictions,
    plugin_configuration: touched.plugin,
  });
}

/**
 * Seeds the settings the form is checked against: a custom topic of the test's
 * own, scheduled posting restrictions with one blackout period, and anonymous
 * posting to peers as given.
 */
async function seed(
  request: APIRequestContext,
  config: AppConfig,
  courseKey: string,
  before: Touched,
  topic: { readonly id: string; readonly name: string },
  anonymousToPeers: boolean,
): Promise<void> {
  await updateDiscussionsConfiguration(request, config, courseKey, {
    posting_restrictions: 'scheduled',
    plugin_configuration: {
      allow_anonymous_to_peers: anonymousToPeers,
      discussion_blackouts: [BLACKOUT],
      discussion_topics: { ...before.plugin.discussion_topics, [topic.name]: { id: topic.id } },
    },
  });
}

test.describe(
  'Pages & Resources — discussion settings',
  { tag: ['@regression', '@studio', '@author', '@mfe-authoring', '@discussions'] },
  () => {
    test.describe.configure({ timeout: TIMEOUTS.contentTest });

    test('opens on the active provider, and Next and Back keep it with the saved settings', async ({
      page,
      config,
      authoredCourse,
      discussionSettingsPage,
      studioAuthorSession,
    }) => {
      void studioAuthorSession;
      // Author Studio API off the browser's own session — see course-lifecycle.spec.ts.
      const api = page.request;
      const { courseKey } = authoredCourse;
      const suffix = test.info().testId.slice(-6);
      const topic = { id: `e2e-topic-${suffix}`, name: `E2E topic ${suffix}` };
      const before = await snapshot(api, config, courseKey);
      try {
        await seed(api, config, courseKey, before, topic, true);
        const { active } = await fetchDiscussionProviders(api, config, courseKey);

        // Step 1 lists the providers with exactly one selected.
        await discussionSettingsPage.goto(courseKey);
        await expect(discussionSettingsPage.selectedProvider).toHaveCount(1);
        expect(await discussionSettingsPage.providerCards.count()).toBeGreaterThan(1);
        const selectedAtFirst = await discussionSettingsPage.selectedProviderIndex();

        // Next configures the selected provider, which is the course's active
        // one, and the form opens on what the course has saved.
        expect(await discussionSettingsPage.next()).toBe(active);
        await expect(discussionSettingsPage.openedxForm).toBeVisible();
        await expect(discussionSettingsPage.anonymousToPeers).toBeChecked();
        await expect(await discussionSettingsPage.topicNameField(topic.id)).toHaveValue(topic.name);
        await expect(discussionSettingsPage.restrictionButton('scheduled')).toContainClass(
          'selected-button',
        );
        await expect(discussionSettingsPage.blackouts).toHaveCount(1);
        await expect(await discussionSettingsPage.blackoutDateField(0, 'startDate')).toHaveValue(
          BLACKOUT[0].slice(0, 10),
        );
        await expect(await discussionSettingsPage.blackoutDateField(0, 'endDate')).toHaveValue(
          BLACKOUT[1].slice(0, 10),
        );

        // Back returns to the list with the same provider still selected,
        // and Next from there configures it again.
        await discussionSettingsPage.back();
        await expect(discussionSettingsPage.selectedProvider).toHaveCount(1);
        expect(await discussionSettingsPage.selectedProviderIndex()).toBe(selectedAtFirst);
        expect(await discussionSettingsPage.next()).toBe(active);
        await expect(discussionSettingsPage.anonymousToPeers).toBeChecked();
      } finally {
        await restore(api, config, courseKey, before);
      }
    });

    test('saves anonymous posting, a blackout period and a topic name, and reopens with them', async ({
      page,
      config,
      authoredCourse,
      discussionSettingsPage,
      studioAuthorSession,
    }) => {
      void studioAuthorSession;
      // Author Studio API off the browser's own session — see course-lifecycle.spec.ts.
      const api = page.request;
      const { courseKey } = authoredCourse;
      const suffix = test.info().testId.slice(-6);
      const topic = { id: `e2e-topic-${suffix}`, name: `E2E topic ${suffix}` };
      const renamed = `E2E renamed ${suffix}`;
      const newEnd = '2099-03-20';
      const before = await snapshot(api, config, courseKey);
      try {
        await seed(api, config, courseKey, before, topic, false);

        await discussionSettingsPage.goto(courseKey);
        await discussionSettingsPage.next();
        await expect(discussionSettingsPage.anonymousToPeers).not.toBeChecked();
        await discussionSettingsPage.setAnonymousToPeers(true);
        await discussionSettingsPage.renameTopic(topic.id, renamed);
        await discussionSettingsPage.setBlackoutDate(0, 'endDate', newEnd);

        // Save writes and closes the dialog.
        const saved = await discussionSettingsPage.save();
        expect(saved.status()).toBeLessThan(300);
        await expect(discussionSettingsPage.dialog).toBeHidden();

        // The platform holds all three changes, and nothing else moved.
        const after = await fetchDiscussionsConfiguration(api, config, courseKey);
        expect(after.plugin_configuration.allow_anonymous_to_peers).toBe(true);
        expect(after.plugin_configuration.discussion_topics).toMatchObject({
          [renamed]: { id: topic.id },
        });
        expect(Object.keys(after.plugin_configuration.discussion_topics ?? {})).not.toContain(
          topic.name,
        );
        expect(after.plugin_configuration.discussion_blackouts).toHaveLength(1);
        const [start, end] = after.plugin_configuration.discussion_blackouts?.[0] ?? ['', ''];
        expect(start.slice(0, 10)).toBe(BLACKOUT[0].slice(0, 10));
        expect(end.slice(0, 10)).toBe(newEnd);
        expect(after.posting_restrictions).toBe('scheduled');

        // Opened again, the form shows what was saved.
        await discussionSettingsPage.goto(courseKey);
        await discussionSettingsPage.next();
        await expect(discussionSettingsPage.anonymousToPeers).toBeChecked();
        await expect(await discussionSettingsPage.topicNameField(topic.id)).toHaveValue(renamed);
        await expect(await discussionSettingsPage.blackoutDateField(0, 'endDate')).toHaveValue(
          newEnd,
        );
      } finally {
        await restore(api, config, courseKey, before);
      }
    });

    test('flags the settings step as incomplete while a topic has no name', async ({
      futureCourse,
      discussionSettingsPage,
      studioAuthorSession,
    }) => {
      void studioAuthorSession;
      // Nothing is saved: the course is only read.
      await discussionSettingsPage.goto(futureCourse.courseKey);
      await discussionSettingsPage.next();
      await expect(discussionSettingsPage.settingsStepWithError).toHaveCount(0);

      // Emptying the General topic's name (it is required) flags the step…
      const general = await discussionSettingsPage.topicNameField('course');
      const name = await general.inputValue();
      await discussionSettingsPage.renameTopic('course', '');
      await expect(discussionSettingsPage.settingsStepWithError).toHaveCount(1);

      // …and naming it again clears the flag.
      await discussionSettingsPage.renameTopic('course', name);
      await expect(discussionSettingsPage.settingsStepWithError).toHaveCount(0);
    });

    test('asks for confirmation before saving a different provider', async ({
      adminPage,
      config,
      authoringCourse,
    }) => {
      // Every provider but the in-platform one is configured by global staff
      // only, and its LTI fields show only in a course allowed to share
      // personal data with LTI tools: so this runs as the administrator, on a
      // course of the test's own (the sharing permission is not undone).
      const { courseKey } = authoringCourse;
      const admin = adminPage.request;
      await allowLtiPiiSharing(admin, config, courseKey);
      const original = (await fetchDiscussionsConfiguration(admin, config, courseKey))
        .provider_type;
      const dialog = new DiscussionSettingsPage(adminPage, config);
      const suffix = test.info().testId.slice(-6);

      // Any provider but the selected one will do: pick the first such card.
      await dialog.goto(courseKey);
      const selected = await dialog.selectedProviderIndex();
      await dialog.selectProviderAt(selected === 0 ? 1 : 0);
      const chosen = await dialog.next();
      expect(chosen).not.toBe(original);
      await expect(dialog.ltiForm).toBeVisible();
      await dialog.ltiField('consumerKey').fill(`e2e-key-${suffix}`);
      await dialog.ltiField('consumerSecret').fill(`e2e-secret-${suffix}`);
      await dialog.ltiField('launchUrl').fill(`https://lti.example.com/e2e/${suffix}`);

      // Save asks first; cancelling it saves nothing and leaves the form as
      // it was. (Confirming is not driven: saving an LTI provider's
      // configuration works once per installation, `PLAT-012`.)
      await dialog.requestProviderChange();
      await expect(dialog.providerChangeDialog).toBeVisible();
      await dialog.cancelProviderChange();
      await expect(dialog.ltiForm).toBeVisible();
      await expect(dialog.ltiField('consumerKey')).toHaveValue(`e2e-key-${suffix}`);
      expect((await fetchDiscussionsConfiguration(admin, config, courseKey)).provider_type).toBe(
        original,
      );

      // Asked again, it asks again.
      await dialog.requestProviderChange();
      await expect(dialog.providerChangeDialog).toBeVisible();
      await dialog.cancelProviderChange();
      expect((await fetchDiscussionsConfiguration(admin, config, courseKey)).provider_type).toBe(
        original,
      );
    });
  },
);
