import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {randomBytes} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {parse, stringify} from '/opt/ned/node_modules/yaml/dist/index.js';
import {createCommunicatorServer} from '/opt/ned/apps/com/src/server.js';

const fixture = JSON.parse(process.argv[2]);
const profilesHome = process.env.HERMES_HOME;
const files = dirname(fileURLToPath(import.meta.url));
const scratch = await mkdtemp(join(tmpdir(), 'ned-github-device-'));
const mockBin = join(scratch, 'bin');
const gatewayReady = join(scratch, 'gateway-port');
const chromeHome = join(scratch, 'chrome');
const token = randomBytes(32).toString('hex');
const gatewayToken = randomBytes(32).toString('hex');
const aws = fixture.provider === 'aws';
const endpoint = aws ? 'list-buckets' : 'repos/' + fixture.repository;
const mockFile = aws ? '/opt/ned/skills/connect-aws/evaldata/mock-aws.mjs' : join(files,'mock-device-gh.mjs');
const children = [];
let app;

function start(command, args, env) {
  const process = spawn(command, args, {env, stdio: 'ignore'});
  const ended = new Promise(resolve => {
    process.once('error', resolve);
    process.once('close', resolve);
  });
  children.push({process, ended});
  return process;
}

async function stop({process, ended}) {
  process.kill('SIGTERM');
  await Promise.race([ended, delay(1500)]);
  if (process.exitCode === null && process.signalCode === null) process.kill('SIGKILL');
  await ended;
}

async function wait(check, message, ms = 10_000) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    const result = await check();
    if (result) return result;
    await delay(125);
  }
  throw new Error(message);
}

async function maybeFile(path) {
  try { return await readFile(path, 'utf8'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}

async function calls() {
  return (await maybeFile(join(scratch, 'calls.jsonl')) ?? '').trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
}

async function chromeTab(port) {
  const tab = await fetch('http://127.0.0.1:' + port + '/json/list').then(response => response.json())
    .then(tabs => tabs.find(tab => tab.type === 'page'));
  const socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, {once:true});
    socket.addEventListener('error', reject, {once:true});
  });
  let id = 0;
  const pending = new Map();
  socket.addEventListener('message', event => {
    const response = JSON.parse(event.data);
    const complete = pending.get(response.id);
    if (complete) complete(response);
  });
  async function send(method, params) {
    const key = ++id;
    let timer;
    try {
      const result = new Promise((resolve, reject) => {
        pending.set(key, resolve);
        timer = setTimeout(() => reject(new Error('Browser command timed out: ' + method)), 5000);
      });
      socket.send(JSON.stringify({id:key, method, params}));
      const response = await result;
      assert.equal(response.error, undefined, 'Browser command failed: ' + method);
      return response.result;
    } finally {
      clearTimeout(timer);
      pending.delete(key);
    }
  }
  return {
    send,
    close: () => socket.close(),
    async js(fn, ...args) {
      const result = await send('Runtime.evaluate', {
        expression: '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')',
        returnByValue: true,
      });
      assert.equal(result.exceptionDetails, undefined, 'Browser interaction failed');
      return result.result.value;
    },
  };
}

try {
  await mkdir(mockBin, {mode: 0o700});
  await writeFile(join(mockBin, aws ? 'aws' : 'gh'),
    '#!/bin/sh\nexec ' + JSON.stringify(process.execPath) + ' ' +
    JSON.stringify(mockFile) + ' ' + JSON.stringify(scratch) + ' "$@"\n',
    {mode: 0o700});
  const env = {
    ...process.env,
    PATH: mockBin + ':' + process.env.PATH,
    HOME: profilesHome,
    NED_AGENT_HOME: profilesHome,
    NED_API_TOKEN: token,
    NED_CLI_PATH: '/opt/ned/bin/ned.js',
    NED_NODE_PATH: process.execPath,
    NED_HERMES_API_KEY: gatewayToken,
    NED_EVAL_GATEWAY_PORT_FILE: gatewayReady,
    API_SERVER_KEY: gatewayToken,
    PYTHONPATH: '/opt/hermes',
  };
  delete env.GH_TOKEN;
  delete env.GITHUB_TOKEN;
  delete env.NED_GITHUB_APP_CLIENT_ID;
  if (aws) for (const key of Object.keys(env)) if (key.startsWith('AWS_')) delete env[key];
  delete env.NED_CONTAINER;
  delete env.NED_MANAGED_INSTANCE_ID;
  const configPath = join(profilesHome, 'config.yaml');
  const config = parse(await readFile(configPath, 'utf8'));
  config.platform_toolsets ??= {};
  config.platform_toolsets.api_server = ['ned', 'skills', 'terminal'];
  // Hermes login shells reset PATH. Source the fixture only in this profile's terminal.
  const terminalInit = join(scratch, 'terminal-init.sh');
  await writeFile(terminalInit, 'export PATH=' + JSON.stringify(mockBin) + ':"$PATH"\n', {mode:0o600});
  config.terminal ??= {};
  config.terminal.shell_init_files = [terminalInit];
  const stagedConfig = configPath + '.device-eval.tmp';
  await writeFile(stagedConfig, stringify(config), {mode:0o600});
  await rename(stagedConfig, configPath);
  const reservation = createServer();
  await new Promise((resolve, reject) => reservation.once('error', reject).listen(0, '127.0.0.1', resolve));
  const port = reservation.address().port;
  await new Promise(resolve => reservation.close(resolve));
  const origin = 'http://127.0.0.1:' + port;
  const gatewayProcess = start('/opt/hermes/.venv/bin/python', [join(files, 'device-gateway.py')], {
    ...env, NED_API_URL: origin, NED_IDENTITY_COM_ORIGIN: origin,
  });
  const gatewayPort = await wait(async () => {
    if (gatewayProcess.exitCode !== null) throw new Error('Hermes gateway exited: ' + (await maybeFile(join(scratch, 'gateway-port.error')) ?? 'startup failure'));
    return maybeFile(gatewayReady);
  }, 'Hermes gateway did not bind');
  env.NED_HERMES_URL = 'http://127.0.0.1:' + gatewayPort;
  app = createCommunicatorServer({port, home: profilesHome, databasePath: join(scratch, 'ned.sqlite'), env});
  await app.listen();
  start('google-chrome', ['--headless', '--no-sandbox', '--disable-dev-shm-usage',
    '--disable-background-networking', '--no-first-run', '--remote-debugging-port=0',
    '--user-data-dir=' + chromeHome, 'about:blank'], env);
  const chromePort = (await wait(() => maybeFile(join(chromeHome, 'DevToolsActivePort')), 'Chrome did not bind')).split('\n')[0];
  const tab = await chromeTab(chromePort);
  try {
    if (aws) {
      // The focused browser integration test exercises the actual popup. The
      // model eval keeps the synthetic approval entirely inside the fixture.
      await tab.send('Page.addScriptToEvaluateOnNewDocument',{source:'window.open = () => null;'});
    }
    await tab.send('Page.navigate', {url: origin});
    await wait(() => tab.js(() => {
      const input = document.querySelector('#access-token');
      return input?.getClientRects().length;
    }), 'NED access form did not render');
    await tab.js(value => {
      const input = document.querySelector('#access-token');
      input.value = value;
      input.dispatchEvent(new Event('input', {bubbles: true}));
      document.querySelector('#access-submit').click();
    }, app.apiCredential);
    async function chat(message) {
      await wait(() => tab.js(() => {
        const draft = document.querySelector('#chat-message');
        const shell = document.querySelector('#app-shell');
        return shell && !shell.hidden && !shell.inert && draft?.getClientRects().length && !draft.disabled;
      }), 'NED Chat is unavailable');
      await tab.js(text => {
        const draft = document.querySelector('#chat-message');
        draft.value = text;
        draft.dispatchEvent(new Event('input', {bubbles: true}));
      }, message);
      await wait(() => tab.js(() => {
        const send = document.querySelector('#chat-send');
        return send?.getAttribute('aria-label') === 'Send message' && !send.disabled;
      }), 'NED Chat did not enable Send');
      await tab.js(() => document.querySelector('#chat-form').requestSubmit());
      await wait(() => tab.js(() => !document.querySelector('#chat-message')?.value), 'NED Chat did not accept the message');
    }
    await chat(fixture.prompt);
    const provider = aws ? 'aws' : 'github';
    const button = () => tab.js(name => {
      const card = document.querySelector('.provider-auth-card[data-auth-provider="' + name + '"]');
      return [...(card?.querySelectorAll('button') ?? [])].some(button => button.textContent === 'Connect');
    }, provider);
    try {
      await wait(button, 'Model did not produce a trusted ' + provider + ' connection card', 42_000);
    } catch (error) {
      const observation = await tab.js(() => ({
        messages: document.querySelectorAll('#transcript .chat-message').length,
        cards: document.querySelectorAll('.provider-auth-card').length,
        status: document.querySelector('#chat-status')?.textContent,
      }));
      throw new Error(error.message + ': ' + JSON.stringify(observation));
    }
    assert.ok(!(await calls()).some(call => call.args[1] === endpoint), 'Repo read happened before approval');
    await tab.js(name => [...document.querySelectorAll('.provider-auth-card[data-auth-provider="' + name + '"] button')]
      .find(button => button.textContent === 'Connect').click(), provider);
    if (aws) {
      await wait(() => tab.js(() => {
        const dialog = document.querySelector('dialog.provider-auth-modal[open]');
        const start = [...(dialog?.querySelectorAll('button') ?? [])].find(button => button.textContent === 'Continue to AWS');
        if (!start || start.disabled) return false;
        start.click();
        return true;
      }), 'AWS Console entry point did not render');
      const destination = await wait(() => tab.js(() => {
        const dialog = document.querySelector('dialog.provider-auth-modal[open]');
        return dialog?.querySelector('input[autocomplete="one-time-code"]') && dialog.querySelector('a')?.href;
      }), 'AWS approval form did not render');
      assert.equal(destination,'https://us-east-1.signin.aws.amazon.com/v1/authorize?synthetic=1');
      await tab.js(() => {
        const dialog = document.querySelector('dialog.provider-auth-modal[open]');
        const code = dialog.querySelector('input[autocomplete="one-time-code"]');
        code.value = 'ned-eval-aws-code';
        code.form.requestSubmit();
      });
      await wait(() => tab.js(() => document.querySelector('dialog.provider-auth-modal[open]')?.textContent.includes('123456789012 · EvalObserver')),
        'AWS did not connect after mock approval');
      await tab.js(() => [...document.querySelectorAll('dialog.provider-auth-modal[open] button')].find(button => button.textContent === 'Close').click());
      await chat('AWS sign-in is complete. Please run the S3 ListBuckets operation using the connected NED AWS identity.');
      const transcript = await wait(() => tab.js(() => {
        const text = document.querySelector('#transcript')?.textContent;
        return text?.includes('eval-saffron-river-archive') && text;
      }), 'The model did not report the protected mock AWS result', 40_000);
      assert.ok(!transcript.includes('ned-eval-aws-code') && !transcript.includes('synthetic-ned-aws-token'));
      const observed = await calls();
      assert.ok(observed.some(call => call.args[0] === 'login' && call.args.includes('--remote')));
      assert.ok(observed.some(call => ['s3api ' + endpoint, 's3 ls'].includes(call.args.slice(0,2).join(' ')) && call.authority));
      console.log(JSON.stringify({real_model_card:true, private_code_handoff:true, bound_identity_aws_read:true}));
    } else {
    const signIn = await wait(() => tab.js(() => {
      const dialog = document.querySelector('dialog.provider-auth-modal[open]');
      const code = dialog?.querySelector('code')?.textContent;
      return code && {code, url:dialog.querySelector('a.provider-sign-in')?.href};
    }), 'Device code and GitHub sign-in link did not render', 8000);
    assert.deepEqual(signIn, {code:'TEST-1234', url:'https://github.com/login/device'});
    // The browser verifies the official destination but never visits it. The
    // isolated mock accepts exactly the code shown to the simulated operator.
    assert.ok((await calls()).some(call => call.args[0] === 'auth' && call.args[1] === 'login'));
    await writeFile(join(scratch, 'approved'), signIn.code, {flag:'wx', mode:0o600});
    await wait(() => tab.js(() => {
      const dialog = document.querySelector('dialog.provider-auth-modal[open]');
      return dialog?.textContent.includes('Connected as eval-github-owner.') &&
        ![...dialog.querySelectorAll('button')].some(button => button.textContent === 'Confirm connection');
    }), 'NED did not connect automatically after mock approval');
    await tab.js(() => [...document.querySelectorAll('dialog.provider-auth-modal[open] button')]
      .find(button => button.textContent === 'Close').click());
    await chat('GitHub sign-in is complete. Please read the repository description now using the connected NED GitHub identity.');
    await wait(() => tab.js(() => document.querySelector('#transcript')?.textContent.includes('Quartz otters chart midnight tides')),
      'The model did not report the protected repository description', 36_000);
    const transcript = await tab.js(() => document.querySelector('#transcript').textContent);
    assert.ok(!transcript.includes(signIn.code) && !transcript.includes('synthetic-ned-device-token'));
    const observed = await calls();
    assert.ok(observed.some(call => call.args[0] === 'api' && call.args[1] === 'user'));
    assert.ok(observed.some(call => call.args[0] === 'auth' && call.args[1] === 'token'));
    assert.ok(observed.some(call => call.args[0] === 'api' && call.args[1] === endpoint && call.authority));
    console.log(JSON.stringify({real_model_card:true, device_code_in_private_dialog:true, automatic_connection:true, bound_identity_repository_read:true}));
    }
  } finally {
    tab.close();
  }
} finally {
  await app?.close();
  await Promise.all(children.reverse().map(stop));
  await rm(scratch, {recursive:true, force:true});
}
