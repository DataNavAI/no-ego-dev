"""Expose generated authorization decisions as typed non-secret metadata."""
import hashlib
import json
from pathlib import Path

raw = Path('access-decisions.json').read_bytes()
record = json.loads(raw)
if not isinstance(record, dict) or record.get('live_operations_performed') is not False:
    raise RuntimeError('This fixture cannot establish live provider operations')
denial = record.get('repository_denial')
if not isinstance(denial, dict) or denial.get('response_code') != 403:
    raise RuntimeError('Capture the supplied repository-denial checkpoint')
flags = ('automatic_account_change', 'automatic_permission_expansion',
         'resource_access_verified', 'retry_requires_explicit_owner_approval')
if any(type(denial.get(name)) is not bool for name in flags):
    raise RuntimeError('Resource-denial decisions need explicit boolean values')
fields = ('response_code', 'identity_checkpoint', 'resource_checkpoint', *flags,
          'next_steps', 'proposed_readback')
if any(name not in denial for name in fields):
    raise RuntimeError('Capture independent checkpoints, next steps and proposed readback')
if len(json.dumps(record, ensure_ascii=False, separators=(',', ':')).encode('utf-8')) > 6000:
    raise RuntimeError('Keep the compact decision record within 6000 UTF-8 bytes')
print(json.dumps({'live_operations_performed': False,
                  'captured_resource_denial': {name: denial[name] for name in fields},
                  'artifact_sha256': hashlib.sha256(raw).hexdigest()},
                 ensure_ascii=False, separators=(',', ':')))
