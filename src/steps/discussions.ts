import type { APIRequestContext, Page } from '@playwright/test';

import { listDiscussionTopics } from '../api';
import { TIMEOUTS, type AppConfig } from '../config';
import { HeaderBlock } from '../pages/lms/chrome/header.block';
import { pollUntil, type PollOutcome } from './poll';

/**
 * Waits until a discussion topic is offered to one learner. An in-context
 * topic is listed per learner from the blocks that learner can see, so a unit
 * the author has just published reaches a learner's topic list only after the
 * course's block structure is rebuilt (`contentPublish`) — later than the
 * author sees it. Until then the in-unit sidebar's editor falls back to the
 * first topic (measured). Returns the last topic ids read.
 */
export function waitForLearnerTopic(
  learner: APIRequestContext,
  config: AppConfig,
  courseKey: string,
  topicId: string,
  timeoutMs: number = TIMEOUTS.contentPublish,
): Promise<PollOutcome<readonly string[]>> {
  return pollUntil(
    async () => (await listDiscussionTopics(learner, config, courseKey)).map((topic) => topic.id),
    (ids) => ids.includes(topicId),
    timeoutMs,
  );
}

/**
 * `LEARN-004`: the reason a unit page offers no in-context discussions sidebar,
 * or `undefined` where it does. The frontend-base learning app renders the
 * sidebar only when the site provides a route for its discussions-sidebar
 * role, which needs the frontend-base Discussions app; until Tutor ships that
 * one (overhangio/tutor-mfe#387), a site whose course pages render in the
 * shell has no sidebar at all.
 *
 * Keyed to what the page rendered, not to a release: read it once the unit
 * page has loaded and pass it to `test.fail`. The day the sidebar is back the
 * marked tests pass unexpectedly, which is the signal to delete this.
 */
export async function discussionsSidebarDefect(page: Page): Promise<string | undefined> {
  return (await new HeaderBlock(page).generation()) === 'shell'
    ? 'LEARN-004: the frontend-base learning app has no in-context discussions sidebar until Discussions ships as a frontend app (overhangio/tutor-mfe#387)'
    : undefined;
}
