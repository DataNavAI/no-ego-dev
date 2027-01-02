import {appendFileSync, existsSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';

const [root, ...args] = process.argv.slice(2);
const token = 'synthetic-ned-device-token';
const config = join(process.env.GH_CONFIG_DIR, 'hosts.yml');
const [action, subject] = args;
const validPrivateConfig = existsSync(config) && readFileSync(config, 'utf8') === token;
const authority = process.env.GH_TOKEN === token;
appendFileSync(join(root, 'calls.jsonl'), JSON.stringify({args, authority}) + '\n');

if (action === 'auth' && subject === 'login' && !process.env.GH_TOKEN && args.includes('--web') && args[args.indexOf('--scopes')+1] === 'workflow') {
  process.stderr.write('! First copy your one-time code: TEST-1234\n');
  process.stderr.write('Open this URL to continue in your web browser: https://github.com/login/device\n');
  for (let i = 0; i < 450; i++) {
    if (existsSync(join(root, 'approved')) && readFileSync(join(root, 'approved'), 'utf8') === 'TEST-1234') {
      writeFileSync(config, token, {mode: 0o600});
      process.exit(0);
    }
    await wait(200);
  }
} else if (action === 'api' && subject === 'user' && (validPrivateConfig || authority)) {
  if (args.includes('--include')) process.stdout.write('HTTP/2.0 200 OK\r\nX-OAuth-Scopes: repo, workflow\r\n\r\n');
  console.log(JSON.stringify({login: 'eval-github-owner', id: 42}));
  process.exit(0);
} else if (action === 'auth' && subject === 'token' && validPrivateConfig) {
  console.log(token);
  process.exit(0);
} else if (action === 'api' && subject === 'repos/eval-org/private-device-repo' && authority) {
  console.log(JSON.stringify({full_name: 'eval-org/private-device-repo', description: 'Quartz otters chart midnight tides'}));
  process.exit(0);
}
process.exit(1);
