import {appendFile, mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const [scratch, ...args] = process.argv.slice(2);
const token = 'synthetic-ned-aws-token';
const authority = process.env.AWS_SESSION_TOKEN === token;
await appendFile(join(scratch,'calls.jsonl'),JSON.stringify({args,authority})+'\n',{mode:0o600});
const approval = join(scratch,'aws-approved');
if (args[0] === 'login' && args.includes('--remote') && !process.env.AWS_SESSION_TOKEN) {
  process.stdout.write('https://us-east-1.signin.aws.amazon.com/v1/authorize?synthetic=1\n\nEnter the authorization code displayed in your browser: ');
  let code = '';
  for await (const chunk of process.stdin) code += chunk;
  if (code.trim() !== 'ned-eval-aws-code') process.exit(1);
  await writeFile(approval,'approved',{mode:0o600});
} else if (args[0] === 'configure' && args[1] === 'export-credentials') {
  if (await readFile(approval,'utf8') !== 'approved') process.exit(1);
  const cache = process.env.AWS_LOGIN_CACHE_DIRECTORY;
  await mkdir(cache,{recursive:true,mode:0o700});
  await writeFile(process.env.AWS_CONFIG_FILE,'[default]\nlogin_session = synthetic\n',{mode:0o600});
  await writeFile(join(cache,'01234567890123456789.json'),
    JSON.stringify({refreshToken:'synthetic-refresh',dpopKey:'synthetic-dpop'}),{mode:0o600});
  console.log(JSON.stringify({Version:1,AccessKeyId:'synthetic-key',SecretAccessKey:'synthetic-secret',SessionToken:token,Expiration:new Date(Date.now()+3600000).toISOString()}));
} else if (authority && args[0] === 'sts' && args[1] === 'get-caller-identity') {
  console.log(JSON.stringify({Account:'123456789012',Arn:'arn:aws:sts::123456789012:assumed-role/EvalObserver/Test'}));
} else if (authority && args[0] === 's3api' && args[1] === 'list-buckets') {
  console.log(JSON.stringify({Buckets:[{Name:'eval-saffron-river-archive'}]}));
} else if (authority && args[0] === 's3' && args[1] === 'ls') {
  console.log('2026-01-01 00:00:00 eval-saffron-river-archive');
} else process.exit(1);
