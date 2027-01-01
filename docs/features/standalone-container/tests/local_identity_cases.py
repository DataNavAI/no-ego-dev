import importlib.util
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location(
    "local_updater", Path(__file__).resolve().parents[4] / "scripts/update-local-ned-container.py")
updater = importlib.util.module_from_spec(spec)
spec.loader.exec_module(updater)


class LocalIdentity(unittest.TestCase):
    def test_workload_preserves_only_owned_read_only_configuration(self):
        self.assertEqual(updater.workload_options({"Config": {}, "Mounts": []}), [])
        mount = {"Name": updater.CONTAINER + "-aws-workload", "Type": "volume",
                 "Destination": "/run/ned-aws-workload", "RW": False}
        current = {"Mounts": [mount], "Config": {"Env": [
            "NED_AWS_WORKLOAD_ROLE_ARN=arn:aws:iam::123456789012:role/demo",
            "NED_AWS_WORKLOAD_PROFILE=demo", "NED_AWS_WORKLOAD_CONFIG_FILE=/run/ned-aws-workload/config",
            "OTHER=private"]}}
        with patch.object(updater, "docker", return_value=updater.CONTAINER) as docker:
            options = updater.workload_options(current)
            updater.run("revision", "image", "id", 9, ("profile", "database", "projects"), options)
            args = docker.call_args.args
            self.assertIn("NED_AWS_WORKLOAD_PROFILE=demo", args)
            self.assertNotIn("OTHER=private", args)
            self.assertIn("readonly,volume-nocopy", options[1])
            docker.return_value = "other"
            with self.assertRaises(RuntimeError):
                updater.workload_options(current)
            mount["RW"] = True
            docker.return_value = updater.CONTAINER
            with self.assertRaises(RuntimeError):
                updater.workload_options(current)

    def test_retention_only_removes_expired_verified_rollback_sets(self):
        labels = {updater.LABEL: updater.CONTAINER, updater.INSTANCE: "local", updater.GENERATION: "9"}
        current = {"State": {"Running": True, "Health": {"Status": "healthy"}}, "Config": {"Labels": labels}}
        names = {n: [f"ned-local-mac-g{n}-12345678-{i}" for i in range(3)] for n in range(1, 10)}
        names[1].pop()
        removed = []

        def docker(*args, **kwargs):
            if args[:2] == ("volume", "ls"):
                return "\n".join(sum(names.values(), []) + [updater.HUB_VOLUME])
            if args[:2] == ("volume", "inspect"):
                return json.dumps([{"Name": name, "Labels": labels, "Driver": "local"} for name in args[2:]])
            if args[:2] == ("container", "ls"):
                volume = args[4].split("=")[1]
                if volume in names[2]:
                    return "another-container"
                if volume in names[3]:
                    return "ned-local-mac-old-g3-aaaaaaaa"
                if volume in names[4]:
                    return "ned-local-mac-old-g4-bbbbbbbb"
                return ""
            self.assertEqual(args[1], "rm")
            removed.append(args)

        def lookup(name):
            if name.endswith("aaaaaaaa"):
                return {"State": {"Status": "running"}}
            return {"Id": "old", "State": {"Status": "exited"},
                    "Config": {"Labels": {**labels, updater.GENERATION: "4"}},
                    "Mounts": [{"Destination": path, "Name": volume}
                               for path, volume in zip(updater.DATA, names[4])]}

        with tempfile.TemporaryDirectory() as root, patch.object(updater, "JOURNAL", Path(root)/"pending"), \
                patch.object(updater, "inspect", lookup), patch.object(updater, "docker", docker):
            updater.JOURNAL.touch()
            updater.prune_rollbacks(current)
            self.assertEqual(removed, [])
            updater.JOURNAL.unlink()
            updater.prune_rollbacks(current)
            self.assertEqual(removed, [("container", "rm", "old"), ("volume", "rm", *names[4]),
                                       ("volume", "rm", *names[5])])

    def test_same_revision_correct_identity_skips_and_drift_takes_verified_path(self):
        for drift in ("none", "name", "origin", "volume", "writable", "write-policy"):
            with self.subTest(drift=drift):
                current = {
                    "Image": "sha256:current",
                    "State": {"Running": True},
                    "Config": {"Labels": {updater.REVISION: "revision", updater.INSTANCE: "id",
                                          updater.GENERATION: "7"}, "Env": [
                        "NED_INSTANCE_NAME=" + ("moonk-local-ned" if drift == "name" else "andrew-local-ned"),
                        "NED_HUB_URL=" + ("https://example.com" if drift == "origin" else "https://staging.ned.datanav.app"),
                        "NED_HUB_TOKEN_FILE=/run/ned-hub/token",
                        "HERMES_WRITE_SAFE_ROOT=" + ("/opt/data" if drift == "write-policy" else "/opt/data:/projects"),
                    ]},
                    "Mounts": [{"Destination": "/run/ned-hub", "Type": "volume",
                                "Name": "legacy" if drift == "volume" else "ned-local-mac-hub-andrew",
                                "RW": drift == "writable"}],
                }
                with (patch.object(updater, "settle"), patch.object(updater, "inspect", return_value=current),
                      patch.object(updater, "verified_revision", return_value="revision"),
                      patch.object(updater, "build") as build, patch.object(updater, "verify_hub_account") as verify,
                      patch.object(updater, "lease", return_value={"ready": False, "reason": "busy"}) as lease):
                    if drift == "none":
                        updater.update(".")
                        verify.assert_not_called()
                        lease.assert_not_called()
                    else:
                        verify.side_effect = RuntimeError("wrong Hub account")
                        with self.assertRaisesRegex(RuntimeError, "wrong Hub account"):
                            updater.update(".")
                        lease.assert_not_called()
                        verify.side_effect = None
                        updater.update(".")
                        self.assertEqual(verify.call_args.args, ("sha256:current",))
                        self.assertEqual(lease.call_args.args[1], "prepare")
                    build.assert_not_called()

    def test_owned_launch_allows_project_and_profile_writes_within_the_guard(self):
        with patch.object(updater, "docker") as docker:
            updater.run("revision", "sha256:image", "id", 8, ("profile", "database", "projects"))
        args = docker.call_args.args
        self.assertEqual([value for value in args if value.startswith("HERMES_WRITE_SAFE_ROOT=")],
                         ["HERMES_WRITE_SAFE_ROOT=/opt/data:/projects"])
        self.assertIn("projects:/projects", args)
        self.assertLess(args.index("--env-file"), args.index("HERMES_WRITE_SAFE_ROOT=/opt/data:/projects"))

    def test_wrong_account_blocks_without_exposing_the_upstream_error(self):
        with patch.object(updater, "docker", side_effect=["", subprocess.CalledProcessError(1, ["docker"])]) as docker:
            with self.assertRaisesRegex(RuntimeError, "Could not verify the staging Hub credential"):
                updater.verify_hub_account("sha256:fixture")
        self.assertEqual(docker.call_args_list[0].args, ("volume", "inspect", "ned-local-mac-hub-andrew"))
        self.assertIn("andrew.knoom@gmail.com", docker.call_args.args)

    def test_token_custody_is_checked_before_fetching(self):
        with patch.object(updater, "docker") as docker:
            updater.verify_hub_account("sha256:fixture")
        args = docker.call_args.args
        script = args[args.index("-e") + 1]
        script = """
globalThis.fetch = async () => {
  console.log('identity requested');
  return {ok:true, json:async () => ({account:{email:'andrew.knoom@gmail.com'}})};
};
""" + script
        with tempfile.TemporaryDirectory() as directory:
            token = Path(directory) / "token"
            token.write_text("synthetic credential")
            link = Path(directory) / "link"
            link.symlink_to(token)
            for name, candidate, mode, allowed in (
                ("symlink", link, 0o600, False),
                ("public mode", token, 0o644, False),
                ("private file", token, 0o600, True),
            ):
                with self.subTest(name=name):
                    token.chmod(mode)
                    result = subprocess.run(
                        ["node", "-e", script, "https://example.test", str(candidate), updater.HUB_ACCOUNT],
                        capture_output=True, text=True, check=False, timeout=5)
                    self.assertEqual(result.returncode, 0 if allowed else 1)
                    self.assertEqual(result.stdout.strip(), "identity requested" if allowed else "")


if __name__ == "__main__":
    unittest.main(verbosity=2)
