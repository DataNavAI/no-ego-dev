import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium, expect} from 'playwright/test';
import {createCommunicatorServer} from '../../../../src/communicator/server.js';
import {loadApiCredential} from '../../../../apps/core/src/auth.js';
import {runCli} from '../../../../src/cli.js';
import {configuredModelSetup} from '../../communicator/tests/model-fixture.js';

test('TC-004: Connections tab presents CLI requests, manages saved identities and clears sensitive inputs', async t => {
  const home = await mkdtemp(join(tmpdir(), 'ned-identity-browser-'));
  let now = 1_000_000;
  const apps = [];
  let browser, context;
  t.after(async () => {
    await context?.close();
    await browser?.close();
    await Promise.all(apps.map(app => app.close()));
    await rm(home, {recursive: true, force: true});
  });
  const identityOptions = {githubClientId: 'Iv1_testapp', clock: () => now, async fetch(url, options) {
    if (url.endsWith('/login/device/code')) return Response.json({expires_in: 900, interval: 5, user_code: 'TEST-CODE',
      verification_uri: 'https://github.com/login/device', device_code: 'synthetic-device-code'});
    if (url.endsWith('/login/oauth/access_token')) return Response.json({access_token: 'synthetic-identity-token', expires_in: 600});
    if (url === 'https://api.github.com/user') return Response.json({login: 'test-owner', id: 1});
    if (url.endsWith('/domain-names/example.test') && options.headers.Authorization === 'Bearer synthetic-domain-token')
      return Response.json({domain: 'example.test'});
    return Response.json({}, {status: 401});
  }};
  async function start(options) {
    const app = createCommunicatorServer({home, databasePath: join(home, 'test.sqlite'), modelSetup: configuredModelSetup(), identityOptions, ...options});
    apps.push(app);
    return app.listen();
  }
  const url = await start();
  const output = [];
  assert.equal(await runCli(['identity', 'connect', 'github', '--url', url],
    {log: value => output.push(value), error: value => output.push(value)}, {home}), 0);
  assert.equal(JSON.parse(output[0]).status, 'requested');
  const demo = process.env.NED_CONNECTIONS_DEMO_DIR;
  browser = await chromium.launch({headless: true, ...(demo && {slowMo:150})});
  context = await browser.newContext({viewport: {width: 390, height: 844}, ...(demo && {recordVideo:{dir:demo}})});
  const page = await context.newPage();
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));

  async function settings(origin) {
    await page.goto(origin);
    await page.locator('#access-token').fill(loadApiCredential({home}));
    await page.locator('#access-submit').click();
    await expect(page.locator('#app-shell')).toBeVisible();
  }
  await settings(url);
  const connections = page.getByRole('tabpanel',{name:'Connections'});
  const mobileConnections = page.locator('#mobile-connections-nav');
  await mobileConnections.click();
  await expect(mobileConnections).toHaveAttribute('aria-current','page');
  await expect(connections).toBeVisible();
  await expect(connections).toBeFocused();
  const github = page.locator('[data-provider=github]');
  const godaddy = page.locator('[data-provider=godaddy]');
  await github.getByRole('button', {name: 'Sign in to GitHub'}).click();
  await expect(github.getByRole('link', {name: 'Open GitHub sign-in'})).toHaveAttribute('href', 'https://github.com/login/device');
  now += 5000;
  await expect(github).toContainText('test-owner');
  await github.locator('summary').click();
  await github.getByRole('button', {name: 'Change connection'}).click();
  await github.getByRole('button', {name: 'Keep current connection'}).click();
  await expect(github).toContainText('test-owner');

  await godaddy.getByRole('button', {name: 'Connect', exact: true}).click();
  await godaddy.getByLabel('Managed domain').fill('example.test');
  await godaddy.getByLabel('GoDaddy personal access token').fill('synthetic-domain-token');
  await page.locator('#mobile-chat-nav').click();
  await expect(connections).toBeHidden();
  await mobileConnections.click();
  await expect(godaddy.getByLabel('GoDaddy personal access token')).toHaveValue('');
  await godaddy.getByLabel('Managed domain').fill('example.test');
  await godaddy.getByLabel('GoDaddy personal access token').fill('synthetic-domain-token');
  await godaddy.getByRole('button', {name: 'Verify domain access'}).click();
  await expect(godaddy).toContainText('Verified example.test');
  await expect(godaddy.locator('input[type=password]')).toHaveCount(0);
  await godaddy.getByRole('button', {name: 'Cancel connection'}).click();
  await expect(godaddy).toContainText('Disconnected');
  assert.equal(await page.locator('html').evaluate(element => element.scrollWidth), 390);

  await github.locator('summary').click();
  await github.getByRole('button', {name: 'Disconnect', exact: true}).click();
  await github.getByRole('button', {name: 'Disconnect from NED'}).click();
  await expect(github).toContainText('Disconnected');
  await page.setViewportSize({width: 1280, height: 844});
  await settings(await start({identityEnabled: false}));
  const tab = page.getByRole('tab',{name:'Connections'});
  await page.locator('#connections-shortcut').click();
  await expect(tab).toHaveAttribute('aria-selected','true');
  await expect(tab).toBeFocused();
  await tab.press('ArrowLeft');
  await expect(page.getByRole('tab',{name:'Projects'})).toBeFocused();
  await page.getByRole('tab',{name:'Projects'}).press('ArrowRight');
  await expect(tab).toBeFocused();
  await expect(connections).toBeVisible();
  await expect(page.locator('#provider-connections')).toBeHidden();
  await expect(page.locator('#provider-manager-note')).toHaveText('Provider connections are unavailable on this instance.');
  assert.deepEqual(failures, []);
});
