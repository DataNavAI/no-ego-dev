import importlib.util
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


    def test_promotion_retries_cleanup_without_rolling_back_accepted_candidate(self):
        for fault in ("readiness", "none", "before-delete", "after-delete"):
            with self.subTest(fault=fault), tempfile.TemporaryDirectory() as directory:
                self.check_promotion(Path(directory) / "promotion.json", fault)

    def check_promotion(self, journal, fault):
        old = {
            "Id": "original", "Image": "old-image",
            "Config": {"Labels": {updater.REVISION: "old", updater.INSTANCE: "instance", updater.GENERATION: "7"}},
            "State": {"Running": True, "Status": "running"},
        }
        candidate = {
            "Id": "candidate",
            "Config": {"Labels": {updater.REVISION: "new"}},
            "State": {"Running": True, "Status": "running", "Health": {"Status": "healthy"}},
        }
        inventory = {updater.CONTAINER: old}

        def docker(*args, **_options):
            if args[0] == "rename":
                inventory[args[2]] = inventory.pop(args[1])
            elif args[0] == "stop":
                inventory[args[-1]]["State"].update(Running=False, Status="exited")
            elif args[0] == "start":
                inventory[args[1]]["State"].update(Running=True, Status="running")
            else:
                self.assertEqual(args, ("container", "rm", old["Id"]))
                self.assertIn('"accepted": "candidate"', journal.read_text())
                self.assertIs(inventory[updater.CONTAINER], candidate)
                if fault == "before-delete":
                    raise RuntimeError("cleanup interrupted")
                name = next(name for name, item in inventory.items() if item is old)
                del inventory[name]
                if fault == "after-delete":
                    raise RuntimeError("cleanup interrupted")

        with (patch.object(updater, "JOURNAL", journal),
              patch.object(updater, "inspect", side_effect=inventory.get),
              patch.object(updater, "verified_revision", return_value="new"),
              patch.object(updater, "build", return_value="new-image"),
              patch.object(updater, "verify_hub_account"),
              patch.object(updater, "copy_volumes", return_value=[]),
              patch.object(updater, "lease", return_value={"ready": True, "released": True}),
              patch.object(updater, "run", side_effect=lambda *_: inventory.update({updater.CONTAINER: candidate})),
              patch.object(updater, "ready", return_value=candidate,
                           side_effect=RuntimeError("readiness failed") if fault == "readiness" else None),
              patch.object(updater, "docker", side_effect=docker) as docker_call):
            if fault == "readiness":
                with self.assertRaisesRegex(RuntimeError, "readiness failed"):
                    updater.update(".")
                self.assertIs(inventory[updater.CONTAINER], old)
                self.assertTrue(old["State"]["Running"])
            else:
                if fault == "none":
                    updater.update(".")
                else:
                    with self.assertRaisesRegex(RuntimeError, "cleanup interrupted"):
                        updater.update(".")
                    self.assertTrue(journal.exists())
                    if fault == "before-delete":
                        old["State"]["Status"] = "running"
                        with self.assertRaisesRegex(RuntimeError, "identity or state changed"):
                            updater.settle()
                        old["State"]["Status"] = "exited"
                        old["Id"] = "foreign"
                        with self.assertRaisesRegex(RuntimeError, "identity or state changed"):
                            updater.settle()
                        old["Id"] = "original"
                    fault = "none"
                    updater.settle()
                self.assertEqual(list(inventory), [updater.CONTAINER])
                self.assertIs(inventory[updater.CONTAINER], candidate)
                removals = [call.args for call in docker_call.call_args_list if call.args[:2] == ("container", "rm")]
                self.assertTrue(removals)
                self.assertTrue(all(call == ("container", "rm", "original") for call in removals))
            self.assertFalse(journal.exists())


if __name__ == "__main__":
    unittest.main(verbosity=2)
