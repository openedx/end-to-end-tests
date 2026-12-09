import type { APIRequestContext } from '@playwright/test';

import type { AppConfig } from '../config';
import { assertAdminPage, openAdminForm, postAdminForm, readAdminForm } from './django-admin';

/**
 * The platform's course e-mail switches, which have no REST API — only the LMS
 * Django admin. Course e-mail is **off on a default install**: the
 * `BulkEmailFlag` configuration turns the feature on, and while its "require
 * course e-mail authorization" stays on (the default) each course needs a
 * `CourseAuthorization` row too. The learner dashboard offers a course's
 * "Email settings" only once both hold.
 *
 * The flag is a configuration model: a save adds a row, and the newest row is
 * the install's setting. So the current flag is read first, from the admin's
 * add form, which starts from the current row:
 *
 * - On with no authorization required: every course already has e-mail, and
 *   nothing is written. A row requiring authorization would take e-mail away
 *   from every course on the install that has no authorization row.
 * - On with authorization required: only the course is authorized.
 * - Off: the flag is turned on with authorization still required, and the
 *   course is authorized, so no other course on the install gains e-mail.
 *
 * `adminSession` must be an LMS Django session for a superuser (`adminLms`).
 */
const FLAG_ADD = '/admin/bulk_email/bulkemailflag/add/';
const AUTHORIZATION_ADMIN = '/admin/bulk_email/courseauthorization';

export async function enableCourseEmail(
  adminSession: APIRequestContext,
  config: AppConfig,
  courseKey: string,
): Promise<void> {
  const lms = config.baseUrls.lms;
  const flagUrl = `${lms}${FLAG_ADD}`;
  const flag = await openAdminForm(adminSession, flagUrl, 'Reading the course e-mail flag');
  const current = readAdminForm(flag.html);
  const enabled = current.enabled === 'on';
  if (enabled && current.require_course_email_auth !== 'on') return;

  if (!enabled) {
    await postAdminForm(
      adminSession,
      flagUrl,
      flag.token,
      { enabled: 'on', require_course_email_auth: 'on' },
      'Enabling course e-mail',
    );
  }

  // The authorization model has one row per course and its admin has no
  // search, so the change list is read whole for this course's key.
  const listUrl = `${lms}${AUTHORIZATION_ADMIN}/`;
  const list = await adminSession.get(listUrl);
  const listHtml = await list.text();
  assertAdminPage(listHtml, list.status(), listUrl, 'Listing course e-mail authorizations');
  if (listHtml.includes(courseKey)) return;

  const add = `${lms}${AUTHORIZATION_ADMIN}/add/`;
  const form = await openAdminForm(adminSession, add, `Authorizing e-mail for ${courseKey}`);
  await postAdminForm(
    adminSession,
    add,
    form.token,
    { course_id: courseKey, email_enabled: 'on' },
    `Authorizing e-mail for ${courseKey}`,
  );
}
