import http from 'node:http';
import {chmod, lstat, unlink} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {createManagedMaintenance} from '../../apps/core/src/maintenance.js';

const socketPath = '/tmp/ned-local-maintenance.sock';
const actions = new Set(['status', 'prepare', 'commit', 'release']);
export async function localMaintenance({env, databasePath, path = socketPath, clock, home, gateway, agentActivity} = {}) {
  if (env.NED_LOCAL_MAINTENANCE !== '1') return null;
  const maintenance = createManagedMaintenance({env, databasePath, clock, home, gateway, agentActivity});
  if (!maintenance.supported) throw new Error('Invalid local maintenance identity.');
  const server = http.createServer(async (req, res) => {
    const action = req.url.slice(1);
    try {
      if (req.method !== 'POST' || !actions.has(action)) throw new Error();
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 2048) throw new Error();
      }
      res.end(JSON.stringify(await maintenance[action](JSON.parse(body), () => !res.destroyed)));
    } catch (error) {
      res.writeHead(error.status || 400);
      res.end(JSON.stringify({error: error.code || 'invalid_request'}));
    }
  });
  try {
    const old = await lstat(path).catch(error => {if (error.code !== 'ENOENT') throw error;});
    if (old) {
      if (!old.isSocket() || old.uid !== process.getuid()) throw new Error('Unsafe local maintenance socket.');
      await unlink(path);
    }
    const umask = process.umask(0o177);
    try {
      await new Promise((resolve, reject) => {server.once('error', reject); server.listen(path, resolve);});
    } finally { process.umask(umask); }
    await chmod(path, 0o600);
  } catch (error) {
    server.close();
    maintenance.close();
    throw error;
  }
  return {maintenance, async close() {
    await new Promise(resolve => {server.close(resolve); server.closeAllConnections();});
    maintenance.close();
  }};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [action, body] = process.argv.slice(2);
  if (!actions.has(action) || !body) process.exit(2);
  const response = await new Promise((resolve, reject) => {
    const request = http.request({socketPath, path: '/' + action, method: 'POST', signal: AbortSignal.timeout(5000)}, reply => {
      let data = '';
      reply.setEncoding('utf8');
      reply.on('data', value => {data += value;});
      reply.on('end', () => resolve({status: reply.statusCode, data}));
      reply.on('error', reject);
    });
    request.on('error', reject);
    request.end(body);
  });
  if (response.status !== 200) process.exitCode = 1;
  console.log(response.data);
}
