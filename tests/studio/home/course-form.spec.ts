import { updateAdvancedSettings } from '../../../src/api';
import { TIMEOUTS } from '../../../src/config';
import { expect, test } from '../../../src/fixtures';
import { StudioHomePage } from '../../../src/pages/studio/home/studio-home.page';

/**
 * The course forms reached from Studio Home: the "New course" form's own
 * validation and Studio's refusal of a duplicate course key, and the re-run
 * form's prefill — read again from the platform when the form is opened anew.
 *
 * The UI drives; Studio's answer to the create decides whether it was refused,
 * and the form's error state is asserted structurally (an invalid control, a
 * message under it, the danger banner), never by its copy. No BTR case: these
 * pin the forms' behaviour for the Redux-to-React-Query refactor
 * (`openedx/frontend-app-authoring#3400`). Neither test creates a course.
 */
test.describe('Studio Home course forms', { tag: ['@studio', '@author', '@mfe-authoring'] }, () => {
  test.describe.configure({ timeout: TIMEOUTS.contentTest });

  test(
    'flags invalid fields, and keeps the form open when the course key is taken',
    { tag: '@regression' },
    async ({ page, studioHomePage, authoredCourse, studioAuthorSession }) => {
      void studioAuthorSession;
      await studioHomePage.goto();
      await studioHomePage.openNewCourseForm();

      // A number with a space in it is flagged once the field is left.
      await studioHomePage.courseNumberInput.fill('has space');
      await studioHomePage.courseNumberInput.blur();
      await expect(studioHomePage.invalidField('number')).toBeVisible();
      await expect(studioHomePage.fieldError('number')).toBeVisible();

      // A required field left empty is flagged too, and nothing can be created.
      await studioHomePage.courseNameInput.fill('E2E');
      await studioHomePage.courseNameInput.fill('');
      await studioHomePage.courseNameInput.blur();
      await expect(studioHomePage.invalidField('displayName')).toBeVisible();
      await expect(studioHomePage.fieldError('displayName')).toBeVisible();
      await expect(studioHomePage.createButton).toBeDisabled();

      // Corrected, but with the key of a course that exists (the worker's own):
      // the create is refused. (The whole key is reused: the same organization
      // and number under a new run was accepted from the course's own author,
      // measured on Tutor `main`, 2026-12-03.)
      await studioHomePage.fillNewCourseForm({
        displayName: `${authoredCourse.displayName} duplicate`,
        org: authoredCourse.org,
        number: authoredCourse.number,
        run: authoredCourse.run,
      });
      await expect(studioHomePage.invalidField('number')).toHaveCount(0);
      await expect(studioHomePage.invalidField('displayName')).toHaveCount(0);
      await expect(studioHomePage.createButton).toBeEnabled();

      const answer = await studioHomePage.submitNewCourseForm();
      // The legacy view answers a duplicate with a 200 that carries an error.
      expect(answer.status).toBe(200);
      const refusal = JSON.parse(answer.body) as { ErrMsg?: string; course_key?: string };
      expect(refusal.ErrMsg).toBeTruthy();
      expect(refusal.course_key).toBeUndefined();

      // The refusal shows on the form, which stays open on Studio Home.
      await expect(studioHomePage.formErrorBanner).toBeVisible();
      await expect(studioHomePage.createCourseForm).toBeVisible();
      await expect(studioHomePage.courseNumberInput).toHaveValue(authoredCourse.number);
      expect(new URL(page.url()).pathname).toMatch(/\/home$/);
    },
  );

  test(
    'opens the re-run form prefilled, and prefilled anew after the course is renamed',
    { tag: '@regression' },
    async ({ config, authoringCourse, adminPage }) => {
      // "Re-run course" is global staff's (see course-lifecycle.spec.ts), so
      // the administrator drives, on its own browser session and API context.
      const admin = adminPage.request;
      const home = new StudioHomePage(adminPage, config);
      const { courseKey } = authoringCourse;

      await home.gotoSettled();
      await home.search(authoringCourse.number);
      await home.openRerunForm(courseKey);

      // Name, organization and number come from the source; the run is for the
      // author to choose.
      // The organization is left out: in about one open in three the field
      // stays empty while the others are prefilled (frontend-app-authoring#3406),
      // so it cannot be asserted until the MFE fills it reliably.
      await expect(home.rerunField('displayName')).toHaveValue(authoringCourse.displayName);
      await expect(home.rerunField('number')).toHaveValue(authoringCourse.number);
      await expect(home.rerunField('run')).toHaveValue('');

      // The course is renamed elsewhere while the form is open.
      const renamed = `${authoringCourse.displayName} renamed`;
      await updateAdvancedSettings(admin, config, courseKey, { display_name: renamed });

      // Back to Studio Home and into the form again, inside the app: it is
      // prefilled with the course as it is now. (The newest courses lead the
      // sort, the test's own among them, whatever the list kept from before.)
      await home.cancelRerun();
      await home.sortBy('newest');
      await home.openRerunForm(courseKey);
      await expect(home.rerunField('displayName')).toHaveValue(renamed);
      await expect(home.rerunField('number')).toHaveValue(authoringCourse.number);
    },
  );
});
