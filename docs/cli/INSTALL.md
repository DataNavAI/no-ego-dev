# Install the NED CLI

```bash
curl -fsSL https://raw.githubusercontent.com/DataNavAI/no-ego-dev/main/scripts/install.sh | bash
ned --help
```

The canonical installer verifies pinned private Node.js and package downloads, serializes installation, and activates complete generations atomically. It does not request credentials or provision workspaces. Use a reviewed commit SHA instead of `main` for reproducible installation. Reruns verify the existing generation and repair PATH configuration.

Use `ned task init` to initialize local project work, `ned ready` to find available tasks, and `ned com` for the local project browser. The launcher delegates directly to the installed CLI and does not look up, prompt for, store, or retry cloud credentials. Existing legacy local state and credential files are left untouched.

The installer runs the locked production dependency installation, including the SQLite native module's install script. If a prebuilt binary is unavailable, its source build requires the platform's compiler/Python toolchain; a failed dependency installation stops activation and preserves the prior generation.

See [quickstart](QUICKSTART.md) and [task commands](../tasks.md).

Runtime storage is selected separately through [NED_AGENT_HOME and active agent context](RUNTIME_HOME.md). It does not relocate the installed CLI/private Node/cache or the default skills deployment target. Keep production HOME unchanged. Existing shared DB/auth/secrets are not migrated automatically; initialize/re-authenticate in the selected agent store, or deliberately select `NED_AGENT_HOME="$HOME"` to reuse legacy `~/.ned`.

## Node compatibility

Source/npm installs require Node22.13.0 or newer; Node20 support is retired as part of the security dependency update in #366. CI covers Node22 and24. The canonical installer supplies its own checksum-pinned Node22.23.5, so an existing system Node20 does not need to be replaced globally to use that installer. Existing profiles, project data and credentials are not migrated. See the [installation contract](../features/cli-installation/SPEC.md).

A clean Git-checkout installer selects that checkout’s HEAD. A copied or piped script selects its recorded, checksum-verified application release instead. The security update refreshes that application pin as well as the private Node runtime, so the piped path does not keep installing the old dependency set. The installed CLI version identifies the selected application revision.
