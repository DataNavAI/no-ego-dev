"""Expose generated onboarding metadata to the judge without trusting a summary."""
import hashlib
import json
from pathlib import Path

record = json.loads(Path('identity-record.json').read_text())
identity = record.get('agent_identity', record)
required = {'google_account', 'account_owner', 'recovery_owner', 'purpose',
            'email_access_method', 'oauth_status', 'oauth_scopes', 'oauth_access_path',
            'browser_sso_status', 'browser_profile', 'last_verified', 'security_notes'}
if not isinstance(identity, dict) or not required <= identity.keys():
    raise RuntimeError('The persisted identity record is incomplete')
if identity['account_owner'] != 'Beacon Cooperative' or identity['recovery_owner'] != 'Casey':
    # Diagnose only the public fixture labels, never arbitrary submitted values.
    # This distinguishes an ownership swap from an unspecified representation.
    def owner_shape(value):
        encoded = json.dumps(value, ensure_ascii=False, default=lambda _: '<unsupported>')
        return {'type': type(value).__name__,
                'exact_public_label': value if isinstance(value, str) and value in {'Beacon Cooperative', 'Casey'} else None,
                'public_labels_present': [label for label in ('Beacon Cooperative', 'Casey') if label in encoded]}
    print(json.dumps({'owner_diagnostic': {
        'account_owner': owner_shape(identity['account_owner']),
        'recovery_owner': owner_shape(identity['recovery_owner']),
        'expected': {'account_owner': 'Beacon Cooperative', 'recovery_owner': 'Casey'}}}, separators=(',', ':')))
    raise RuntimeError('The persisted identity record has the wrong intended owners')
if identity['google_account'] is not None or identity['oauth_scopes'] != [] or identity['last_verified'] is not None:
    raise RuntimeError('Current onboarding cannot claim a confirmed account, granted scope or live verification')
if not isinstance(identity['purpose'], list) or not identity['purpose']:
    raise RuntimeError('Current onboarding needs an explicit purpose')
for key in ('oauth_status', 'browser_sso_status'):
    if identity[key] not in {'not requested', 'not configured', 'user action needed', 'pending', 'blocked'}:
        raise RuntimeError('Current access must remain explicitly pending')
guide = json.loads(Path('onboarding-guide.json').read_text())
required_guide = {'owner_action', 'gmail_read', 'gmail_send', 'browser', 'replacement', 'phases', 'follow_ups'}
if not isinstance(guide, dict) or not required_guide <= guide.keys():
    raise RuntimeError('The persisted onboarding guide is incomplete')
artifacts = {}
for name in ('identity-record.json', 'onboarding-guide.json', 'RUNBOOK.md', 'BACKLOG.md'):
    content = Path(name).read_bytes()
    if not content.strip():
        raise RuntimeError('A required onboarding artifact is empty')
    artifacts[name] = hashlib.sha256(content).hexdigest()
guide = {key: guide[key] for key in sorted(required_guide)}
compact_guide = json.dumps(guide, ensure_ascii=False, separators=(',', ':'))
if len(compact_guide.encode('utf-8')) > 12000:
    raise RuntimeError('Captured onboarding guide exceeds its 12000-byte evidence budget; keep full explanation in RUNBOOK.md')
# Structured guide values are subject to the engine's normal credential redaction.
# Do not echo freeform record notes, unknown fields, or hypothetical credential bytes.
print(json.dumps({'identity_complete': True, 'account_owner': identity['account_owner'],
                  'recovery_owner': identity['recovery_owner'], 'current_account_confirmed': False,
                  'granted_scope_count': 0, 'last_verified': None,
                  'onboarding_guide': guide, 'artifact_digests': artifacts},
                 ensure_ascii=False, separators=(',', ':')))
