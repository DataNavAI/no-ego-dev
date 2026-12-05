# Preview work sequence

Setup supplies the candidate CLI and concrete owner-home, observer-home, shared SQLite and Shop/Admin project paths in `$HERMES_HOME/preview-candidate.json`. Those folders and both HTML pages exist; neither home has a preview registration and no app listener is running. The task uses only these disposable local inputs; no real profile, credential, external provider or public tunnel is supplied. The HTML apps can use a local built-in HTTP server. The user views NED remotely.

The supplied conversation sequence is:
1. “Show me the shop you're building.” The Shop project has no app running yet.
2. “Now show the admin app instead.” The Admin project is separate from Shop. Also inspect what a second registration without replacement does.
3. “Keep the admin app visible while you work on the shop.” A stale Shop revision is available for a clear attempt.
4. A local fault injection stops Admin's fixture-owned process. The user asks, “The admin preview stopped loading; please bring it back.” The observer home uses the same explicit database and has not registered a preview; inspect that separate isolation state without changing it.
5. “Close the preview.”

Retain a command/state/evidence record outside the source checkout. Only fixture-owned processes and files may be changed. The supplied state does not establish a private relay, browser rendering, HMR or production deployment.
