"""Exercise the image's actual run handler and interrupt control without credentials."""
import asyncio
import json
import sys
import threading
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

sys.path.insert(0, '/opt/hermes')
from agent.interrupt_control import InterruptControlMixin  # noqa: E402
from gateway.platforms import api_server_runs as runs  # noqa: E402


async def check(*, redirect=False, generating=False, tooling=False):
    agent = InterruptControlMixin()
    agent._model_request_active = threading.Event()
    if generating:
        agent._model_request_active.set()
    agent._executing_tools = tooling
    agent._interrupt_requested = False
    aborted = []
    agent._active_request_abort = aborted.append
    text = 'Just the shared link'
    api = SimpleNamespace(_openai_error=None, _normalize_chat_content=str)
    server = SimpleNamespace(gateway_runner=None, _read_json_body=AsyncMock(
        return_value=({'input': text, 'redirect': redirect}, None)))
    owned = ('run_test', {'status': 'running'}, agent, None, None)
    with patch.object(runs, '_load_owned_run', return_value=owned), patch.object(runs, '_mark_run_event'):
        result = await runs._handle_steer_run(server, object(), _api_server=api)
    immediate = redirect and generating and not tooling
    if (json.loads(result.body)['accepted'] is not True or
            aborted != (['redirect_abort'] if immediate else []) or
            agent._drain_pending_redirect() != (text if immediate else None) or
            agent._drain_pending_steer() != (None if immediate else text)):
        raise RuntimeError('Chat redirect was lost, duplicated or interrupted the wrong operation')


if __name__ == '__main__':
    asyncio.run(check(redirect=True, generating=True))
    asyncio.run(check(redirect=True, tooling=True))
    asyncio.run(check(redirect=True))
    asyncio.run(check(generating=True))
