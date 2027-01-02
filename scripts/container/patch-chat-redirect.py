"""Use Hermes' active-turn redirect for NED follow-ups in the pinned API server."""
from hashlib import sha256
from pathlib import Path
import sys


def patch(path):
    source = path.read_bytes()
    if sha256(source).hexdigest() != '7c9aaa09ff637a2519fdb379a6bc0d26ccfa20f0562084171f9f51e755359b02':
        raise ValueError('Review live Chat redirect against the new Hermes API server')
    anchor = b'        accepted = bool(agent.steer(steer_text))'
    if source.count(anchor) != 1:
        raise ValueError('Ambiguous steering handler')
    # Stay inside the authenticated, owned-run handler after all status checks.
    # redirect interrupts just the model request and yields active tools safely.
    # Between requests it can decline, leaving ordinary steer as the fallback.
    replacement = b'''        redirect = getattr(agent, "redirect", None)
        redirected = body.get("redirect") is True and callable(redirect) and redirect(steer_text)
        accepted = bool(redirected or agent.steer(steer_text))'''
    updated = source.replace(anchor, replacement)
    compile(updated, str(path), 'exec')
    path.write_bytes(updated)


if __name__ == '__main__':
    patch(Path(sys.argv[1]))
