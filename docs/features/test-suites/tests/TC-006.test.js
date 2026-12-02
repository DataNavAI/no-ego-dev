import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { verificationPlan } from '../../../../scripts/verify.mjs';

test('TC-006: defaults retain all code boundaries and focused selections execute complete cases', async () => {
  const all = await verificationPlan();
  assert.deepEqual(all.steps.map(step => step.args), [['scripts/run-tests.mjs', 'small'], ['scripts/run-tests.mjs', 'medium']]);
  const focused = await verificationPlan(['--file', 'tests/cli/model-providers.test.js,tests/test_eval_runner.py', '--file', 'tests/cli/model-providers.test.js', '--feature', 'test-suites', '--case', 'TC-001,TC-002', '--hermes', '--list']);
  assert.equal(focused.list, true);
  assert.deepEqual(focused.steps.map(step => step.args), [
    ['--test', 'tests/cli/model-providers.test.js'],
    ['scripts/run-spec-tests.mjs', '--feature', 'test-suites', '--case', 'TC-001'],
    ['scripts/run-spec-tests.mjs', '--feature', 'test-suites', '--case', 'TC-002'],
    ['-m', 'pytest', 'tests/test_eval_runner.py'], ['scripts/test-core-hermes.mjs'],
  ]);
  const byFile = await verificationPlan(['--file', 'docs/features/test-suites/tests/TC-001.test.js']);
  assert.deepEqual(byFile.steps[0].args, ['scripts/run-spec-tests.mjs', '--feature', 'test-suites', '--case', 'TC-001']);
  for (const args of [['--file'], ['--file', ','], ['--file', 'package.json'], ['--file', '/etc/hosts'], ['--wat'], ['--feature', 'nonexistent'], ['--feature', 'test-suites', '--case', 'TC-999'], ['--file', 'tests/cli/model-providers.test.js,does-not-exist']]) {
    await assert.rejects(verificationPlan(args));
  }
});

test('TC-006: public eval list discovers canonical root cases and invalid subsets fail before inference', () => {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const run = args => spawnSync(process.execPath, ['scripts/verify.mjs', 'eval', ...args], { env, encoding: 'utf8', timeout: 15000 });
  const all = run(['--list']);
  assert.equal(all.status, 0, all.stderr);
  assert.match(all.stdout, /^skills\/coder\/EVAL.yaml#main$/m);
  const taskCases = all.stdout.trim().split('\n').filter(line => line.startsWith('skills/task-management/EVAL.yaml#'));
  assert.ok(taskCases.length > 1, 'Canonical package exposes independently selectable cases');
  const subset = run(['--list', '--skill', 'coder,test-writing', 'skills/task-management/EVAL.yaml', '--skill', 'coder']);
  assert.equal(subset.status, 0, subset.stderr);
  const owners = ['skills/coder/', 'skills/test-writing/', 'skills/task-management/'];
  const expected = all.stdout.trim().split('\n').filter(line => owners.some(owner => line.startsWith(owner)));
  assert.ok(expected.length > 0);
  assert.deepEqual(subset.stdout.trim().split('\n'), expected);
  const oneCase = run(['--list', '--skill', 'task-management', '--case', taskCases[0].split('#')[1]]);
  assert.equal(oneCase.status, 0, oneCase.stderr);
  assert.equal(oneCase.stdout.trim(), taskCases[0]);
  const rejected = run(['--list', '--skill', 'coder,missing-package']);
  assert.notEqual(rejected.status, 0);
  assert.doesNotMatch(rejected.stdout, /PASS|skills\/coder/);
});
