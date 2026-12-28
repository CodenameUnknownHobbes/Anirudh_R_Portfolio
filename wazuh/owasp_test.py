#!/usr/bin/env python3
"""Send harmless OWASP Top 10 (2025) style requests to the staging site and record what the WAF did.

Only ever targets the staging host below. Results go to a JSON lines file that Wazuh reads,
and the same requests show up in Cloudflare's events, so Wazuh can confirm each block.
Standard library only.
"""
import argparse
import http.client
import json
import secrets
import sys
import time
from pathlib import Path

HOST = "stg.anirudhrebbapragada.com"
CASES = Path(__file__).with_name("owasp_cases.json")
PAUSE = 0.5  # Stays well under the rate limit, which would block everything and spoil the result.


def send(case, run):
    connection = http.client.HTTPSConnection(HOST, timeout=15)
    try:
        headers = {"User-Agent": f"portfolio-owasp-test run={run} case={case['case']}", **case.get("headers", {})}
        connection.request(case.get("method", "GET"), case["path"], headers=headers)
        return connection.getresponse().status
    finally:
        connection.close()


def judge(case, status):
    """Return (outcome, ok). ok is False when a case with a known answer got a different one."""
    if status == 429 or status >= 500:
        return "error", False
    blocked = status == 403
    if case.get("expect") == "allowed":
        return ("false_positive", False) if blocked else ("allowed", True)
    return ("blocked", True) if blocked else ("gap", case.get("expect") != "blocked")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--log", type=Path, default=Path("/var/log/cloudflare/owasp-test.json"))
    args = parser.parse_args()

    run = secrets.token_hex(4)
    failed = 0
    print(f"Run {run} against {HOST}")
    with args.log.open("a", encoding="utf-8") as log:
        for case in json.loads(CASES.read_text()):
            try:
                status = send(case, run)
            except OSError as error:
                sys.exit(f"Could not reach {HOST}: {error}")
            outcome, ok = judge(case, status)
            failed += not ok
            result = {"run": run, "case": case["case"], "category": case["category"], "status": status, "outcome": outcome, "as_expected": ok}
            log.write(json.dumps({"integration": "owasp-test", "owasp": result}) + "\n")
            print(f"{'ok  ' if ok else 'FAIL'} {status} {outcome:<14} {case['category']}: {case['case']}")
            time.sleep(PAUSE)
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
