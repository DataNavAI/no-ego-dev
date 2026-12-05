import { readdir, realpath } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { selectSpecTests } from './run-spec-tests.mjs';
import { runCommand } from './core-hermes-support.mjs';
import { evalProcessTimeoutMs } from './test-suites.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

export async function verificationPlan(args = []) {
  const files = [], spec = [];
  let hermes = false, list = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--list') { list = true; continue; }
    if (args[i] === '--hermes') { hermes = true; continue; }
    if (!['--file', '--feature', '--case', '--journey'].includes(args[i]) || !args[i + 1] || args[i + 1].startsWith('-'))
      throw new Error('Usage: npm run test -- [--file path[,path]] [--feature name] [--case TC-NNN] [--journey CUJ-NNN] [--hermes] [--list]');
    const flag = args[i], values = args[++i].split(',');
    if (values.some(value => !value)) throw new Error('Empty test selector.');
    if (flag === '--file') files.push(...values);
    else spec.push(flag, values.join(','));
  }
  if (!files.length && !spec.length && !hermes) return { list, steps: ['small', 'medium'].map(bucket => ({ command: process.execPath, args: ['scripts/run-tests.mjs', bucket] })) };
  const cli = new Set((await readdir(path.join(root, 'tests/cli'))).filter(name => name.endsWith('.test.js')).map(name => `tests/cli/${name}`));
  const allSpecs = await selectSpecTests(['--all']);
  const specPaths = new Map(allSpecs.map(entry => [path.relative(root, entry.file), entry]));
  const node = new Set(), python = new Set(), selected = new Set();
  for (const filename of files) {
    const absolute = await realpath(path.resolve(root, filename));
    const relative = path.relative(root, absolute);
    if (cli.has(relative)) node.add(relative);
    else if (specPaths.has(relative)) selected.add(relative);
    else if (/^tests\/[^/]+\.py$/.test(relative) && path.basename(relative).startsWith('test_')) python.add(relative);
    else throw new Error(`Not a registered test file: ${filename}`);
  }
  if (spec.length) for (const entry of await selectSpecTests(spec)) selected.add(path.relative(root, entry.file));
  const steps = [];
  if (node.size) steps.push({ command: process.execPath, args: ['--test', ...[...node].sort()] });
  // The spec runner retains the complete-case/no-skip gate for explicit files too.
  for (const filename of [...selected].sort()) {
    const entry = specPaths.get(filename);
    steps.push({ command: process.execPath, args: ['scripts/run-spec-tests.mjs', '--feature', entry.feature, '--case', entry.id] });
  }
  if (python.size) steps.push({ command: 'python', args: ['-m', 'pytest', ...[...python].sort()] });
  if (hermes) steps.push({ command: process.execPath, args: ['scripts/test-core-hermes.mjs'] });
  return { list, steps };
}

async function main() {
  const [route, ...args] = process.argv.slice(2);
  const plan = route === 'test' ? await verificationPlan(args) : route === 'eval'
    ? { steps: [{ command: 'python', args: ['-m', 'eval_runner.suite', ...args] }] }
    : (() => { throw new Error('Choose test or eval.'); })();
  if (plan.list) { console.log(JSON.stringify(plan.steps, null, 2)); return; }
  const controller = new AbortController();
  const interrupt = () => controller.abort(new Error('Verification interrupted.'));
  process.on('SIGINT', interrupt); process.on('SIGTERM', interrupt);
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  try {
    for (const step of plan.steps) await runCommand(step.command, step.args, { cwd: root, env, signal: controller.signal, timeout: route === 'eval' ? evalProcessTimeoutMs : 3600000 });
  } finally {
    process.off('SIGINT', interrupt); process.off('SIGTERM', interrupt);
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { await main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
