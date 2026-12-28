import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { test, expect, type TestInfo } from '@playwright/test';

import { redactCredentials, redactError } from '../../src/reporting';
import { SUITE_REPORTERS } from '../../src/reporting/reporters';

const REPO_ROOT = path.resolve(__dirname, '../..');

test.describe('redactCredentials', { tag: '@unit' }, () => {
  for (const header of [
    'cookie',
    'set-cookie',
    'Authorization',
    'proxy-authorization',
    'X-CSRFToken',
    'X-API-Key',
  ]) {
    test(`masks the ${header} header of a call log`, () => {
      expect(redactCredentials(`    - ${header}: a=SECRET; b=SECRET\n    - accept: */*`)).toBe(
        `    - ${header}: [redacted]\n    - accept: */*`,
      );
    });
  }

  test('masks OAuth credentials in a URL and keeps the rest of it', () => {
    expect(
      redactCredentials('→ GET https://lms.example.com/complete/?next=/a&code=SECRET&state=SECRET'),
    ).toBe('→ GET https://lms.example.com/complete/?next=/a&code=[redacted]&state=[redacted]');
  });

  test('masks a JWT anywhere', () => {
    expect(redactCredentials('token eyJhbGciOi.SECRET.SECRET refused')).toBe(
      'token [redacted] refused',
    );
  });

  test('keeps the escape code that ends a coloured call log', () => {
    expect(redactCredentials('\u001b[2m    - cookie: a=SECRET\u001b[22m')).toBe(
      '\u001b[2m    - cookie: [redacted]\u001b[22m',
    );
  });

  test('leaves a message that only mentions a credential alone', () => {
    const message = 'Sign-in set no session cookie: check LMS_BASE_URL (error code=403)';
    expect(redactCredentials(message)).toBe(message);
  });

  test('changes nothing the second time', () => {
    const once = redactCredentials('- cookie: a=SECRET\n→ GET /?code=SECRET eyJhbGciOi.SECRET.x');
    expect(redactCredentials(once)).toBe(once);
  });
});

test('redactError masks an error and its cause', { tag: '@unit' }, () => {
  const error = {
    message: 'refused\n  - cookie: SECRET',
    stack: 'refused\n  - cookie: SECRET\n    at a.ts:1',
    cause: { message: 'timed out\n  - authorization: SECRET' },
  };
  redactError(error);
  expect(error).toEqual({
    message: 'refused\n  - cookie: [redacted]',
    stack: 'refused\n  - cookie: [redacted]\n    at a.ts:1',
    cause: { message: 'timed out\n  - authorization: [redacted]' },
  });
});

// `btr-run-reporter.ts` copies an error's message as each test ends.
test('the masking reporter runs before every other', { tag: '@unit' }, () => {
  expect(SUITE_REPORTERS[0]?.[0]).toBe('./src/reporting/redact-reporter.ts');
});

/**
 * Runs Playwright, with the suite's reporters, on one test whose API request
 * times out, and returns everything it wrote about the failure. Playwright's own
 * JSON reporter comes last, so its file is what any later reporter receives.
 */
async function reportsOfAFailedRequest(testInfo: TestInfo, secret: string) {
  const dir = testInfo.outputPath('run');
  await mkdir(dir, { recursive: true });
  // Playwright's default output folders sit beside the nearest package.json;
  // without this one they would be the outer run's own.
  await writeFile(path.join(dir, 'package.json'), '{}');
  await writeFile(
    path.join(dir, 'playwright.config.ts'),
    `import { SUITE_REPORTERS } from ${JSON.stringify(path.join(REPO_ROOT, 'src/reporting/reporters'))};
     const root = ${JSON.stringify(REPO_ROOT)};
     export default {
       testDir: '.',
       reporter: [
         ...SUITE_REPORTERS.map(([name, options]) => [name.replace(/^\\.\\//, root + '/'), options]),
         ['json', { outputFile: 'report.json' }],
       ],
     };`,
  );
  await writeFile(
    path.join(dir, 'failing.spec.ts'),
    `import { createServer } from 'node:http';
     import { test } from '@playwright/test';
     test('times out', async ({ playwright }) => {
       const server = createServer(() => {}).listen(0, '127.0.0.1');
       await new Promise((resolve) => server.once('listening', resolve));
       const secret = process.env.FAKE_SECRET;
       const request = await playwright.request.newContext({
         extraHTTPHeaders: { cookie: 'sessionid=' + secret, 'X-CSRFToken': secret },
       });
       try {
         const url = 'http://127.0.0.1:' + server.address().port + '/complete/?code=' + secret;
         await test.step('call the API', () => request.get(url, { timeout: 200 }));
       } finally {
         server.closeAllConnections();
         server.close();
       }
     });`,
  );

  const junit = path.join(dir, 'junit.xml');
  const log = await new Promise<string>((resolve) => {
    execFile(
      process.execPath,
      [require.resolve('@playwright/test/cli'), 'test', '--config', dir],
      { env: { ...process.env, FAKE_SECRET: secret, PLAYWRIGHT_JUNIT_OUTPUT_FILE: junit } },
      (_error, stdout, stderr) => resolve(stdout + stderr),
    );
  });
  return {
    log,
    junit: await readFile(junit, 'utf8'),
    json: await readFile(path.join(dir, 'report.json'), 'utf8'),
    errorContext: await readFile(
      path.join(dir, 'test-results/failing-times-out/error-context.md'),
      'utf8',
    ),
  };
}

test(
  'a failed API request leaves no credential in the log or the reports',
  { tag: '@unit' },
  async ({}, testInfo) => {
    // Random, so it is nowhere in this file: on a pull request Playwright's report
    // metadata quotes the diff.
    const secret = randomUUID();
    const reports = await reportsOfAFailedRequest(testInfo, secret);

    for (const [name, text] of Object.entries(reports)) {
      // The failure is reported, with its request and its harmless headers…
      expect.soft(text, name).toContain('Timeout 200ms exceeded');
      expect.soft(text, name).toContain('/complete/?code=[redacted]');
      expect.soft(text, name).toContain('user-agent: Playwright');
      // …and without its credentials.
      expect.soft(text, name).not.toContain(secret);
    }
  },
);
