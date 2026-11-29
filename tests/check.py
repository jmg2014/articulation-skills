#!/usr/bin/env python3
"""Run the app's automated checks in headless Chrome:

    python3 tests/check.py

tests/unit.html checks the analysis (pitch on synthetic tones, pitch range, rising/falling endings, pauses, word matching,
fillers, bland words), makes ~12,000 exercises from every skill and level and checks they are well formed, and plays a
round of every skill and level with a pretend microphone, tapping the real buttons.
Needs Google Chrome.
"""
import html
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent

def main():
    url = (ROOT / "tests" / "unit.html").as_uri()
    res = subprocess.run(
        ["google-chrome", "--headless=new", "--disable-gpu", "--no-sandbox", "--allow-file-access-from-files",
         "--autoplay-policy=no-user-gesture-required", "--virtual-time-budget=120000", "--dump-dom", url],
        capture_output=True, text=True, timeout=300)
    m = re.search(r'<pre id="log">(.*?)</pre>', res.stdout, re.S)
    if not m or not m.group(1).strip():
        print("Could not read the test results.", res.stderr[-2000:])
        return 1
    log = html.unescape(m.group(1)).strip()
    print(log)
    return 0 if log.startswith("RESULT: all") else 1

if __name__ == "__main__":
    sys.exit(main())
