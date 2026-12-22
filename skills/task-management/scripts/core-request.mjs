#!/usr/bin/env node
// Operator-side Core transport. Decisions and acceptance checks belong to the agent.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {pathToFileURL} from 'node:url';

try {
  const [method, route, project, inputFile, requestId] = process.argv.slice(2);
  const configured = process.env.NED_API_URL ?? process.env.NED_CORE_URL ?? (process.env.NED_CONTAINER === '1' && process.env.HERMES_HOME === '/opt/data' && fs.existsSync('/opt/data/.ned-container.json') ? 'http://127.0.0.1:8787' : process.env.NED_COM_ORIGIN);
  const origin = new URL(configured);
  if (origin.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname) ||
      origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash) throw new Error('A configured loopback NED API is required.');
  const managed = ['PLAN','LAUNCH','START','WATCH'].includes(method);
  if (managed && (!/^[A-Za-z0-9_-]{1,200}$/.test(route) || requestId || (method === 'WATCH' && inputFile))) throw new Error('Expected a task or attempt ID and absolute project.');
  if (!managed && (!['GET', 'POST', 'PUT'].includes(method) || !/^\/(?:projects\/[A-Za-z0-9_-]+\/(?:tasks\/[A-Za-z0-9_-]+\/(?:enrollment|attempts|complete)|attempts(?:\/[A-Za-z0-9_-]+(?:\/(?:result|verify|retry|block|unblock))?)?)|coordinator\/reconcile(?:\/[A-Za-z0-9_-]+)?)$/.test(route))) throw new Error('Unsupported Core request.');
  if (!path.isAbsolute(project)) throw new Error('An absolute project path is required.');
  if (!managed && method !== 'GET' && (!inputFile || !requestId || !/^[\x21-\x7e]{1,128}$/.test(requestId))) throw new Error('Mutations require a JSON file and stable request ID.');
  if (method === 'GET' && (inputFile || requestId)) throw new Error('GET accepts no mutation arguments.');
  let executable;
  for (const directory of (process.env.PATH ?? '').split(path.delimiter)) {
    try { const candidate = path.join(directory, 'ned'); fs.accessSync(candidate, fs.constants.X_OK); executable = fs.realpathSync(candidate); break; } catch {}
  }
  if (!executable) throw new Error('Installed NED CLI is required.');
  let root = path.dirname(path.dirname(executable));
  if (!fs.existsSync(path.join(root, 'apps/cli/src/task-api.js')) && executable === path.join(os.homedir(), '.local/bin/ned')) {
    root = fs.realpathSync(path.join(os.homedir(), '.local/share/ned/current/app'));
  }
  const {createTaskApiClient} = await import(pathToFileURL(path.join(root, 'apps/cli/src/task-api.js')));
  const {loadOperatorCredential} = await import(pathToFileURL(path.join(root, 'apps/core/src/auth.js')));
  // Reuse normal CLI runtime/database/server fingerprint validation before any request.
  const client = await createTaskApiClient({project, actor: 'agent:ned-chat', api: origin.origin});
  try {
    const credential = loadOperatorCredential();
    if (managed) {
      const {supervise} = await import('./supervise.mjs');
      const result = await supervise({client,origin,credential,method,id:route,project,scope:inputFile});
      console.log(JSON.stringify(result));
    } else {
    let body;
    if (method !== 'GET') {
      const descriptor = fs.openSync(inputFile, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
      try {
        const info = fs.fstatSync(descriptor);
        if (!info.isFile() || info.size > 65536) throw new Error('Use a bounded regular JSON input file.');
        const buffer = Buffer.alloc(65537);
        const length = fs.readSync(descriptor, buffer, 0, buffer.length, 0);
        if (length > 65536) throw new Error('Request input exceeds 64 KiB.');
        body = JSON.stringify(JSON.parse(buffer.subarray(0, length).toString('utf8')));
      } finally { fs.closeSync(descriptor); }
    }
    const response = await fetch(origin.origin + '/api/core/v1' + route, {
      method, redirect: 'error', signal: AbortSignal.timeout(15000),
      headers: {Authorization: 'Bearer ' + credential, ...(body ? {'Content-Type':'application/json', Origin:origin.origin, 'Idempotency-Key':requestId} : {})}, body,
    });
    const payload = await response.json();
    if (!response.ok) throw new Error('Core rejected request: ' + (payload?.error?.code ?? response.status));
    console.log(JSON.stringify(payload));
    }
  } finally { await client.close(); }
} catch (error) {
  // Never dump fetch requests, headers, injected credentials or provider data on errors.
  console.error(error instanceof TypeError ? 'Invalid API selection or unavailable Core.' : error.message);
  process.exitCode = 1;
}
