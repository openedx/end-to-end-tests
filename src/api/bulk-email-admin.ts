import type { APIRequestContext } from '@playwright/test';

import type { AppConfig } from '../config';
import {
  assertAdminPage,
  firstAdminResultPk,
  openAdminForm,
  postAdminForm,
  readAdminForm,
} from './django-admin';
import { ApiError } from './errors';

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
 * - On with authorization required: only the course's authorization is
 *   written: added, or turned on where its row has e-mail off.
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

  // The authorization admin has no search and lists each row only as its
  // summary, which names the course whether e-mail is on or off, 100 rows a
  // page. So the change list is filtered by `course_id`, a plain local-field
  // lookup the admin permits without `list_filter`; the field is unique, so at
  // most one row comes back.
  const what = `Authorizing e-mail for ${courseKey}`;
  const listUrl = `${lms}${AUTHORIZATION_ADMIN}/?course_id=${encodeURIComponent(courseKey)}`;
  const list = await adminSession.get(listUrl);
  const listHtml = await list.text();
  assertAdminPage(listHtml, list.status(), listUrl, what);
  // A lookup the admin rejects is redirected to `?e=1`: the whole list.
  if (new URL(list.url()).searchParams.get('course_id') !== courseKey) {
    throw new ApiError(`${what}: the admin dropped the course filter (landed on ${list.url()}).`, {
      status: list.status(),
      url: listUrl,
      body: listHtml.slice(0, 300),
    });
  }

  const pk = firstAdminResultPk(listHtml, AUTHORIZATION_ADMIN);
  if (pk !== undefined) {
    const change = `${lms}${AUTHORIZATION_ADMIN}/${pk}/change/`;
    const row = await openAdminForm(adminSession, change, what);
    const fields = readAdminForm(row.html);
    if (fields.email_enabled === 'on') return;
    await postAdminForm(adminSession, change, row.token, { ...fields, email_enabled: 'on' }, what);
    return;
  }

  const add = `${lms}${AUTHORIZATION_ADMIN}/add/`;
  const form = await openAdminForm(adminSession, add, what);
  await postAdminForm(
    adminSession,
    add,
    form.token,
    { course_id: courseKey, email_enabled: 'on' },
    what,
  );
}
