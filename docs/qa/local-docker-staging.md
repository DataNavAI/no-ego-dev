# Local Docker staging QA

Use the running Docker container for local NED staging browser QA. The separate native controller on port 4215 is a different target.

## Identify the browser target

Use the explicit Docker context because the default context can point to an unrelated or stopped Colima profile.

```sh
docker --context colima-ned-staging ps --filter name=ned-local-mac
docker --context colima-ned-staging port ned-local-mac 8787/tcp
docker --context colima-ned-staging inspect ned-local-mac --format '{{.Id}} {{.Image}} {{.State.Health.Status}}'
```

The observed mapping was `http://127.0.0.1:18793`. Check the current binding and record the container and image IDs on every run. If the mapping or container changes, verify the intended target before using its credential.

## Sign in to COM for staging QA

COM's browser access token is stored in `/opt/data/.ned/core/operator-token` **inside** `ned-local-mac`, on the persisted data volume. The service reads the token itself from this private file. It is owned by `hermes` with mode `0600`. The separate `/run/ned-hub/token` is for Hub registration. Dashboard Basic Auth is another separate credential.

For authorized local staging QA, the browser runner can read the COM token directly as the container's `hermes` user and fill the access form in an isolated browser context. For example, with the runner already on the verified loopback COM origin:

```js
const { execFileSync } = await import('node:child_process');
const origin = 'http://127.0.0.1:18793'; // Use the verified binding for this run.
const token = execFileSync('docker', [
  '--context', 'colima-ned-staging', 'exec', '--user', 'hermes',
  'ned-local-mac', 'cat', '/opt/data/.ned/core/operator-token',
], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

if (new URL(page.url()).origin !== origin || !/^[a-f0-9]{64}$/.test(token)) {
  throw new Error('COM target or private token source could not be verified');
}

await page.locator('#access-token').fill(token);
await page.locator('#access-submit').click();
```

Run the credential read and form fill within the same private runner process. Disable tracing, action logging, video and screenshots during sign-in, and avoid recording authorization headers or exporting browser storage. Verify that the access form closes and the authenticated shell appears before resuming redacted evidence capture. Close the isolated context when finished. If authentication fails, record the safe error and mark authenticated cases blocked. Use separate fresh contexts for anonymous access checks and synthetic Chat data for authenticated checks.
