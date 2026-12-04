"""Start the shipped Hermes API adapter with the case's real model settings."""
import asyncio
import os
from pathlib import Path

from gateway.config import PlatformConfig
from gateway.platforms.api_server import APIServerAdapter


async def main():
    adapter = APIServerAdapter(PlatformConfig(enabled=True, extra={
        "host": "127.0.0.1", "port": 0, "key": os.environ["API_SERVER_KEY"],
    }))
    if not await adapter.connect():
        raise RuntimeError("Hermes gateway failed to start")
    port = adapter._site._server.sockets[0].getsockname()[1]
    ready = Path(os.environ["NED_EVAL_GATEWAY_PORT_FILE"])
    temporary = ready.with_suffix(".tmp")
    temporary.write_text(str(port))
    temporary.replace(ready)
    await asyncio.Event().wait()


try:
    asyncio.run(main())
except Exception as error:
    outcome = Path(os.environ["NED_EVAL_GATEWAY_PORT_FILE"]).with_suffix(".error")
    outcome.write_text(type(error).__name__)
    raise SystemExit(1) from None
