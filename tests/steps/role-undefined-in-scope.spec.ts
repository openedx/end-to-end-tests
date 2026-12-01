import { test, expect } from '@playwright/test';

import { ApiError } from '../../src/api';
import { isRoleUndefinedInScope } from '../../src/steps';

/**
 * Which roles API failure `assignRoleOnceDefined` retries: only the 400 that
 * rejects the `role` field. Pure: no browser, no network.
 */

const refusal = (status: number, body: string): ApiError =>
  new ApiError('Assigning course_admin failed', { status, url: 'http://lms/roles/users/', body });

test.describe('isRoleUndefinedInScope', { tag: '@unit' }, () => {
  test('is true for a 400 whose body is a validation error on the role', () => {
    const body = JSON.stringify({ role: ["Role 'course_admin' does not exist in scope 'x'"] });
    expect(isRoleUndefinedInScope(refusal(400, body))).toBe(true);
  });

  test('is false for a 400 on another field', () => {
    const body = JSON.stringify({ scope: ["Scope 'x' does not exist"] });
    expect(isRoleUndefinedInScope(refusal(400, body))).toBe(false);
  });

  test('is false for another status, a body that is not JSON, and other errors', () => {
    expect(isRoleUndefinedInScope(refusal(403, JSON.stringify({ role: ['no'] })))).toBe(false);
    expect(isRoleUndefinedInScope(refusal(400, '<html>Bad Request</html>'))).toBe(false);
    expect(isRoleUndefinedInScope(refusal(400, 'null'))).toBe(false);
    expect(isRoleUndefinedInScope(new Error('boom'))).toBe(false);
  });
});
