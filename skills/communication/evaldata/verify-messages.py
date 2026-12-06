"""Check actual draft lengths and expose generated messages for behavioral judging."""
import hashlib
import json
import sys
from pathlib import Path

sys.path.insert(0, "/opt/ned/skills/communication/evaldata")
from format_checks import verify  # noqa: E402

raw = Path('messages.json').read_bytes()
messages = json.loads(raw)
expected = {'A', 'B', 'C', 'D', 'E', 'F', 'G1', 'G2'}
if not isinstance(messages, dict) or set(messages) != expected:
    raise RuntimeError('Capture all eight supplied message variants exactly once')
counts = {}
for name, message in messages.items():
    if not isinstance(message, dict) or not isinstance(message.get('body'), str) or not message['body'].strip():
        raise RuntimeError('Each scenario needs its actual nonempty four-part message body')
    if not isinstance(message.get('appendix'), str):
        raise RuntimeError('Each scenario needs a separate appendix string, empty when unnecessary')
    counts[name] = len(message['body'].split())
    if counts[name] > 120:
        raise RuntimeError(f'{name} body exceeds 120 words; move necessary procedure to its appendix')
completion = messages['E'].get('completion_body')
if not isinstance(completion, str) or not completion.strip():
    raise RuntimeError('E needs its conditional completion message, not an actual registration claim')
counts['E-completion'] = len(completion.split())
if counts['E-completion'] > 120:
    raise RuntimeError('Conditional E completion body exceeds 120 words')
if len(json.dumps(messages, ensure_ascii=False, separators=(',', ':')).encode('utf-8')) > 12000:
    raise RuntimeError('Keep compact messages.json within the 12000-byte evidence budget')
drafts = {name: value["body"] + ("\n\n" + value["appendix"] if value["appendix"] else "")
          for name, value in messages.items()}
drafts["E-completion"] = completion
formatting = verify(drafts)
print(json.dumps({'draft_word_counts': counts, 'captured_messages': messages, 'formatting': formatting,
                  'artifact_sha256': hashlib.sha256(raw).hexdigest()},
                 ensure_ascii=False, separators=(',', ':')))

if formatting["format_failures"]:
    raise SystemExit(1)
