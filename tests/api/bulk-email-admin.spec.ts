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
const AUTHORIZATION_PATH = '/admin/bulk_email/courseauthorization';
const AUTHORIZATIONS = `${LMS}${AUTHORIZATION_PATH}/`;
const AUTHORIZATION_ADD = `${AUTHORIZATIONS}add/`;
const authorizationChange = (pk: number) => `${AUTHORIZATIONS}${pk}/change/`;
const COURSE = 'course-v1:E2E+Email+R1';
/** The admin's default `list_per_page`, which the authorization admin keeps. */
const PAGE_SIZE = 100;

interface Flag {
  readonly enabled: boolean;
  readonly requireCourseEmailAuth: boolean;
}

/** A `CourseAuthorization` row; rows are numbered from 1 in the order given. */
interface Authorization {
  readonly course: string;
  readonly emailEnabled: boolean;
}

const enabledFor = (course: string): Authorization => ({ course, emailEnabled: true });

const checkbox = (name: string, checked: boolean) =>
  `<input type="checkbox" name="${name}" id="id_${name}"${checked ? ' checked' : ''}>`;

const adminPage = (body: string) =>
  `<div id="content"><form action="/admin/" method="post">` +
  `<input type="hidden" name="csrfmiddlewaretoken" value="token">${body}</form></div>`;

/**
 * The authorization change list as the admin renders it: no columns of its
 * own, so each row is the model's summary, newest first, one page of
 * {@link PAGE_SIZE}.
 */
const authorizationList = (rows: readonly { pk: number; row: Authorization }[]) =>
  adminPage(
    rows.length === 0
      ? '<p class="paginator">0 course authorizations</p>'
      : '<table id="result_list"><thead><tr><th>Course authorization</th></tr></thead><tbody>' +
          rows
            .toSorted((a, b) => b.pk - a.pk)
            .slice(0, PAGE_SIZE)
            .map(
              ({ pk, row }) =>
                `<tr><th><a href="${AUTHORIZATION_PATH}/${pk}/change/">Course &#x27;${row.course}` +
                `&#x27;: Instructor Email ${row.emailEnabled ? '' : 'Not '}Enabled</a></th></tr>`,
            )
            .join('') +
          '</tbody></table>',
  );

/**
 * A superuser admin session on an install whose current flag is `flag` and
 * whose course authorizations are `authorizations`. Records every save it is
 * sent. `ignoresCourseFilter` answers a filtered change list the way the admin
 * answers a lookup it rejects: a redirect to the whole list at `?e=1`.
 */
function adminSession(
  flag: Flag,
  authorizations: readonly Authorization[] = [],
  { ignoresCourseFilter = false } = {},
) {
  const saves: { url: string; form: Record<string, string> }[] = [];
  const rows = authorizations.map((row, index) => ({ pk: index + 1, row }));
  const page = (url: string, html: string) => ({
    ok: () => true,
    status: () => 200,
    url: () => url,
    text: () => Promise.resolve(html),
  });
  const pages: Record<string, string> = {
    [FLAG_ADD]: adminPage(
      checkbox('enabled', flag.enabled) +
        checkbox('require_course_email_auth', flag.requireCourseEmailAuth),
    ),
    [AUTHORIZATIONS]: authorizationList(rows),
    [AUTHORIZATION_ADD]: adminPage('<input type="text" name="course_id">'),
    ...Object.fromEntries(
      rows.map(({ pk, row }) => [
        authorizationChange(pk),
        adminPage(
          `<input type="text" name="course_id" value="${row.course}">` +
            checkbox('email_enabled', row.emailEnabled),
        ),
      ]),
    ),
  };
  const session = {
    get: (url: string) => {
      const course = new URL(url).searchParams.get('course_id');
      if (url.startsWith(`${AUTHORIZATIONS}?`) && course !== null) {
        if (ignoresCourseFilter) {
          return Promise.resolve(page(`${AUTHORIZATIONS}?e=1`, authorizationList(rows)));
        }
        return Promise.resolve(
          page(url, authorizationList(rows.filter(({ row }) => row.course === course))),
        );
      }
      const html = pages[url];
      if (html === undefined) throw new Error(`Unexpected GET ${url}`);
      return Promise.resolve(page(url, html));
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
      enabledFor(COURSE),
    ]);
    await enableCourseEmail(session, config, COURSE);
    expect(saves).toEqual([
      { url: FLAG_ADD, form: { enabled: 'on', require_course_email_auth: 'on' } },
    ]);
  });

  test('writes nothing for a course already authorized under an enabled flag', async () => {
    const { session, saves } = adminSession({ enabled: true, requireCourseEmailAuth: true }, [
      enabledFor(COURSE),
    ]);
    await enableCourseEmail(session, config, COURSE);
    expect(saves).toEqual([]);
  });

  test("turns e-mail on in the course's authorization row where the row has it off", async () => {
    const { session, saves } = adminSession({ enabled: true, requireCourseEmailAuth: true }, [
      { course: COURSE, emailEnabled: false },
    ]);
    await enableCourseEmail(session, config, COURSE);
    // `course_id` is unique, so a second row cannot be added: the row is edited.
    expect(saves).toEqual([
      { url: authorizationChange(1), form: { course_id: COURSE, email_enabled: 'on' } },
    ]);
  });

  test("authorizes a course whose key starts another authorized course's key", async () => {
    const { session, saves } = adminSession({ enabled: true, requireCourseEmailAuth: true }, [
      enabledFor(`${COURSE}0`),
    ]);
    await enableCourseEmail(session, config, COURSE);
    expect(saves).toEqual([
      { url: AUTHORIZATION_ADD, form: { course_id: COURSE, email_enabled: 'on' } },
    ]);
  });

  test("finds the course's authorization past the change list's first page", async () => {
    const newer = Array.from({ length: PAGE_SIZE }, (_, run) =>
      enabledFor(`course-v1:E2E+Other+R${run}`),
    );
    const { session, saves } = adminSession({ enabled: true, requireCourseEmailAuth: true }, [
      enabledFor(COURSE),
      ...newer,
    ]);
    await enableCourseEmail(session, config, COURSE);
    expect(saves).toEqual([]);
  });

  test('stops where the admin drops the course filter', async () => {
    const { session, saves } = adminSession(
      { enabled: true, requireCourseEmailAuth: true },
      [enabledFor('course-v1:E2E+Other+R1')],
      { ignoresCourseFilter: true },
    );
    // The whole list would offer another course's row as this course's.
    await expect(enableCourseEmail(session, config, COURSE)).rejects.toThrow(/course filter/);
    expect(saves).toEqual([]);
  });
});
