import { test, expect } from '@playwright/test';
import type { APIRequestContext } from '@playwright/test';

import { enableCourseEmail } from '../../src/api';
import { loadConfig } from '../../src/config';

/**
 * What `enableCourseEmail` writes to the Django admin, from the course e-mail
 * flag the install already has. The flag is a configuration model: every save
 * adds a row and the newest row wins, so a row written for one course is the
 * whole install's setting from then on. The admin's add form starts from the
 * current row, which is how the helper reads it. No browser or target.
 */

const config = loadConfig({
  LMS_BASE_URL: 'https://lms.example.com',
  APPS_BASE_URL: 'https://apps.example.com',
});
const LMS = 'https://lms.example.com';
const FLAG_ADD = `${LMS}/admin/bulk_email/bulkemailflag/add/`;
const AUTHORIZATIONS = `${LMS}/admin/bulk_email/courseauthorization/`;
const AUTHORIZATION_ADD = `${LMS}/admin/bulk_email/courseauthorization/add/`;
const COURSE = 'course-v1:E2E+Email+R1';

interface Flag {
  readonly enabled: boolean;
  readonly requireCourseEmailAuth: boolean;
}

const checkbox = (name: string, checked: boolean) =>
  `<input type="checkbox" name="${name}" id="id_${name}"${checked ? ' checked' : ''}>`;

const adminPage = (body: string) =>
  `<div id="content"><form action="/admin/" method="post">` +
  `<input type="hidden" name="csrfmiddlewaretoken" value="token">${body}</form></div>`;

/**
 * A superuser admin session on an install whose current flag is `flag` and
 * whose authorized courses are `authorized`. Records every save it is sent.
 */
function adminSession(flag: Flag, authorized: readonly string[] = []) {
  const saves: { url: string; form: Record<string, string> }[] = [];
  const page = (html: string) => ({
    ok: () => true,
    status: () => 200,
    text: () => Promise.resolve(html),
  });
  const pages: Record<string, string> = {
    [FLAG_ADD]: adminPage(
      checkbox('enabled', flag.enabled) +
        checkbox('require_course_email_auth', flag.requireCourseEmailAuth),
    ),
    [AUTHORIZATIONS]: adminPage(
      authorized.map((key) => `<p>Course '${key}': Instructor Email Enabled</p>`).join(''),
    ),
    [AUTHORIZATION_ADD]: adminPage('<input type="text" name="course_id">'),
  };
  const session = {
    get: (url: string) => {
      const html = pages[url];
      if (html === undefined) throw new Error(`Unexpected GET ${url}`);
      return Promise.resolve(page(html));
    },
    post: (url: string, options: { form: Record<string, string> }) => {
      const { csrfmiddlewaretoken: _token, _save, ...form } = options.form;
      saves.push({ url, form });
      return Promise.resolve({
        ok: () => false,
        status: () => 302,
        text: () => Promise.resolve(''),
      });
    },
  } as unknown as APIRequestContext;
  return { session, saves };
}

test.describe('enableCourseEmail', { tag: '@unit' }, () => {
  test('writes nothing where course e-mail is on for every course', async () => {
    const { session, saves } = adminSession({ enabled: true, requireCourseEmailAuth: false });
    await enableCourseEmail(session, config, COURSE);
    // A new flag row requiring authorization would take e-mail away from every
    // course on the install that has no authorization of its own.
    expect(saves).toEqual([]);
  });

  test('only authorizes the course where the flag already requires authorization', async () => {
    const { session, saves } = adminSession({ enabled: true, requireCourseEmailAuth: true });
    await enableCourseEmail(session, config, COURSE);
    expect(saves).toEqual([
      { url: AUTHORIZATION_ADD, form: { course_id: COURSE, email_enabled: 'on' } },
    ]);
  });

  test('turns the flag on, still requiring authorization, where it is off', async () => {
    const { session, saves } = adminSession({ enabled: false, requireCourseEmailAuth: true });
    await enableCourseEmail(session, config, COURSE);
    expect(saves).toEqual([
      { url: FLAG_ADD, form: { enabled: 'on', require_course_email_auth: 'on' } },
      { url: AUTHORIZATION_ADD, form: { course_id: COURSE, email_enabled: 'on' } },
    ]);
  });

  test('turns the flag on requiring authorization where it is off and requires none', async () => {
    const { session, saves } = adminSession({ enabled: false, requireCourseEmailAuth: false });
    await enableCourseEmail(session, config, COURSE);
    // Copying the current row's "no authorization required" would give every
    // course on the install e-mail.
    expect(saves).toEqual([
      { url: FLAG_ADD, form: { enabled: 'on', require_course_email_auth: 'on' } },
      { url: AUTHORIZATION_ADD, form: { course_id: COURSE, email_enabled: 'on' } },
    ]);
  });

  test('turns the flag on for a course authorized while it was off', async () => {
    const { session, saves } = adminSession({ enabled: false, requireCourseEmailAuth: true }, [
      COURSE,
    ]);
    await enableCourseEmail(session, config, COURSE);
    expect(saves).toEqual([
      { url: FLAG_ADD, form: { enabled: 'on', require_course_email_auth: 'on' } },
    ]);
  });

  test('writes nothing for a course already authorized under an enabled flag', async () => {
    const { session, saves } = adminSession({ enabled: true, requireCourseEmailAuth: true }, [
      COURSE,
    ]);
    await enableCourseEmail(session, config, COURSE);
    expect(saves).toEqual([]);
  });
});
