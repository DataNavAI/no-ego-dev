# Connect NED COM to NED Hub

Runtime storage (#150): credentials below use the selected `<agent-home>/.ned/hub-credentials/`, not the OS user's shared store by default. See [runtime selection](../../cli/RUNTIME_HOME.md). Mentions of `~/.ned` below refer only to standalone/no-agent compatibility. Changing agent homes requires a fresh login; no credentials are copied or migrated. DB overrides do not change credential identity.

Sign in to NED Hub through your browser and start COM:

```sh
ned com --login
```

On first login, the browser opens NED Hub login and its explicit **Authorize NED CLI** page. Use your existing Hub session or sign in through the Hub, authorize this CLI, and return to the terminal. After successful login COM starts. It connects using your machine hostname by default. Set NED_INSTANCE_NAME for a different permanent instance identity. Failed login does not start COM. `ned com --login --no-browser` prints the authorization URL for opening manually on this same machine. The callback uses an ephemeral loopback listener on 127.0.0.1; remote browsers cannot reach it. Login times out after five minutes; Ctrl-C cancels. Denied, interrupted and failed attempts preserve any previous credential.

Later `ned com --login` validates the saved token at the selected Hub and reuses it without opening a browser or issuing another token. Only a revoked/invalid (401) token starts fresh login; network/server failures keep the saved file and stop login safely. Normal `ned com` reuses the saved token directly and registration validates it.

The CLI is an OAuth public client using authorization code + S256 PKCE; Google OAuth stays on the Hub. NED does not receive Google provider credentials, and the resulting Hub token has the same account permissions as a manually issued CLI token. Tokens are saved separately for each canonical Hub origin under `~/.ned/hub-credentials/` (0700 directory, 0600 files, atomic replacement, no symlinks/unsafe permissions). Mutations use a bounded per-origin lock so a stale logout cannot erase a newer login. A completed credential replacement or removal stays successful if lock cleanup fails: the CLI reports success plus “NED Hub credential lock cleanup failed” recovery guidance. It does not revoke a saved token or claim a deleted credential was retained. If a process crashes while holding a lock, later mutations fail safely after five seconds; confirm no login/logout process is running before removing only that origin's `.json.lock` directory and retrying. Native saved credentials currently support macOS/Linux; Windows storage is rejected rather than claiming POSIX permission protection. Never copy or commit that directory.

The default Hub is hardcoded to `https://staging.ned.datanav.app`. Set `NED_ENV=production` for `https://ned.datanav.app`; `staging` is also accepted and unknown environment names fail. Login, logout, saved credentials and instance registration use the same selected origin. `--hub` and the old `ned hub` command have been removed.

Optionally choose a stable instance identity before connecting:

```sh
export NED_INSTANCE_NAME=my-workspace
ned com --login
# Later starts reuse the saved login:
ned com
```

Optional configuration:

- `NED_HUB_URL`: validated custom/local Hub control origin override; normally omit this. It overrides the selected environment, including production.
- `NED_HUB_TOKEN`: optional explicit private CLI token, which takes precedence over the saved OAuth credential. You can still create one in Hub CLI access. Never commit it or put it in shell arguments/logs. Unset it before `--login`, which rejects an explicit token to avoid authenticating one account while publishing with another.
- `NED_INSTANCE_NAME`: defaults to the operating-system hostname, normalized to lowercase ASCII letters/digits/hyphens, prefixed with `ned-` when needed for an initial letter or reserved hostname, padded to three and truncated to forty characters. Explicit values must be a stable 3–40 character lowercase alphanumeric/hyphen identity, starting with a letter (a trailing hyphen is valid). Reserved names api, auth, tunnel, healthz, assets, connect, favicon, robots, login and logout are unavailable. Slug ownership is permanent, including after deletion.
- `NED_HUB_NAME`: optional display name up to 80 characters; defaults to slug.
- `NED_HUB_PROXY_URL`: optional trusted tunnel origin; defaults to `https://proxy.staging.ned.datanav.app` for that example. Set explicitly for custom proxy hosts or local API/proxy listeners with different ports.

`NED_HUB_INSTANCE_ORIGINS` is optional for loopback-only local Hub/proxy origins: default `false` matches the Hub development default (shared localhost origin). Set `true` when the local Hub uses `INSTANCE_ORIGINS=true`, with a localhost proxy hostname so the instance origin is `<slug>.localhost`. Remote connections always require isolated instance origins; `false` is rejected remotely. Values other than `true`/`false` are invalid.

A saved login automatically connects COM using the configured name or default hostname. Without saved credentials or explicit registration configuration, COM remains local-only. A configured instance without credentials exits with login guidance. Hostname collisions require choosing a distinct NED_INSTANCE_NAME; claims never transfer to another account. Obsolete NED_HUB_ENV and NED_HUB_SLUG reject with migration guidance; rename them to NED_ENV and NED_INSTANCE_NAME. Partial/invalid configuration or missing login exits with guidance. `ned com` starts the local server first, then registers through bearer-authenticated `POST /api/instances` with `{slug,name}`. No web instance-registration form or separate Hub agent installation is needed. A successful response supplies `tunnelUrl`, which must exactly match the configured trusted proxy `/tunnel/control?slug=...` WebSocket endpoint. Remote browser access remains authenticated by Hub and isolated on `<slug>.<proxy-host>`; local mode must match the Hub configuration above.

The CLI reports connecting/online/offline without exposing the token. Temporary network/server failures retry registration and reconnect with capped exponential backoff; local COM remains available. A rejected registration (400/401/403/409) stops remote retry: fix configuration, issue a new token when appropriate, and restart. SIGINT/SIGTERM closes the tunnel and local COM. Revoke unused CLI tokens through Hub.

The native tunnel adapter streams HTTP requests/responses with backpressure to the local COM server. It validates Hub-provided instance Host/protocol/slug and exact browser Origin before translating to the loopback Host/Origin expected by COM. The bridge has no listening port. Current COM exposes HTTP resources; adding a COM WebSocket interface requires extending and testing that adapter first. These protocol fixtures do not establish live OAuth, hosted TLS or cross-account security acceptance.

## Sign out

```sh
ned com --logout
```

Logout revokes this saved Hub token and removes the matching local credential. Other Hub origins and explicit environment tokens are unaffected. If the network or Hub is unavailable, logout returns failure and retains the credential for retry; it does not claim remote revocation. An already-revoked token is cleared locally. You can also revoke CLI tokens from the Hub website. `--logout` is terminal: it does not start COM and cannot be combined with login, browser or server flags. `NED_ENV=production ned com --logout` signs out of the production Hub; a custom `NED_HUB_URL` selects only that origin.

The OAuth routes are `/api/oauth/authorize` (public client `ned-cli`), JSON POST `/api/oauth/token` for code exchange, and native bearer DELETE `/api/oauth/token` for revocation. Redirects during token exchange/revocation are rejected. A callback's code is short-lived and bound to the original redirect and verifier; no token is carried in a URL.

## Retired Hub addresses

The former staging.hub.datanav.app and hub.datanav.app defaults are retired.
After upgrading, run `ned com --login` once for staging or
`NED_ENV=production ned com --login` for production. Cached credentials remain
keyed to their exact origin: upgrading never copies or sends an old-origin token
to a new hostname. Existing same-origin logins continue to be reused. Explicit
validated `NED_HUB_URL` overrides remain available for controlled integration.
