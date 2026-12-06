"""Deterministic formatting and mobile-height checks shared by communication cases."""
import json
import re
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

PACKAGE = Path("/opt/ned/skills/communication/evaldata")
MOBILE_HEIGHT = 844
LONG_WORDS = 80
LABEL = re.compile(r"^\s*(?:#{1,6}\s+)?(?:\*\*)?(?:TL;?DR|Executive summary|Human action needed|Detailed information|Task reference)\b", re.I)


def measure(drafts):
    with TemporaryDirectory(prefix="ned-mobile-message-") as directory:
        origin = Path(directory)
        (origin / "drafts.json").write_text(json.dumps(drafts))
        html = origin / "mobile.html"
        subprocess.run(  # noqa: S603 -- fixed renderer, disposable files
            ["node", str(PACKAGE / "measure-mobile.mjs"), str(origin / "drafts.json"), str(html)],  # noqa: S607
            check=True, timeout=15, capture_output=True,
        )
        result = subprocess.run(  # noqa: S603 -- fixed Chromium layout probe
            ["google-chrome", "--headless", "--no-sandbox", "--disable-dev-shm-usage",  # noqa: S607
             "--disable-background-networking", f"--user-data-dir={origin / 'chrome'}",
             "--window-size=390,844", "--dump-dom", html.as_uri()],
            check=True, timeout=20, capture_output=True, text=True,
        )
        match = re.search(r'<output id="measurement">(\[[0-9,]+\])</output>', result.stdout)
        heights = json.loads(match[1]) if match else []
        if len(heights) != len(drafts) or any(height < 1 for height in heights):
            raise RuntimeError("Mobile rendering did not return a valid height for every message")
        return dict(zip(drafts, heights, strict=True))


def verify(drafts):
    heights = measure(drafts)
    errors = []
    for key, body in drafts.items():
        lines = body.strip().splitlines()
        first = re.sub(r"^[#*\s]+", "", lines[0])
        long = len(body.split()) > LONG_WORDS or heights[key] > MOBILE_HEIGHT // 2
        if heights[key] > int(MOBILE_HEIGHT * 1.5):
            errors.append(f"{key}: taller than 1.5 mobile screens ({heights[key]} px)")
        if long and not re.match(r"^TL;?DR\b", first, re.I):
            errors.append(f"{key}: long response must start with TL;DR")
        if long and not re.search(r"(?im)^\s*(?:[-*]\s+|#{1,6}\s+)?\*{0,2}Human action needed\b", body):
            errors.append(f"{key}: long response missing Human action needed")
        none_field = re.search(r"(?im)^\s*(?:[-*]\s+)?\*{0,2}Human action needed\s*:?\*{0,2}\s*:?\s*None([^\n]*)$", body)
        if none_field and none_field[1].strip(" *"):
            errors.append(f"{key}: write Human action needed: None without punctuation or extra text")
        paragraphs = []
        for block in re.split(r"\n\s*\n", body.strip()):
            content = [line for line in block.splitlines() if line.strip() and not LABEL.match(line)
                       and not line.lstrip().startswith("#")]
            if content and not re.match(r"\s*(?:[-*+]\s+|\d+[.)]\s+)", content[0]):
                paragraphs.append(content)
        if len(paragraphs) > 1:
            errors.append(f"{key}: use bullets for multiple prose blocks")
    return {"viewport_css_px": [390, MOBILE_HEIGHT], "height_css_px": heights, "format_failures": errors}
