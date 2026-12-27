#!/usr/bin/env python3
"""Append new Cloudflare security events to a JSON lines file that Wazuh reads.

Needs CLOUDFLARE_ZONE_ID and CLOUDFLARE_ANALYTICS_TOKEN (read-only analytics).
Run it every five minutes. Standard library only.
"""
import argparse
import json
import os
import sys
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

API = "https://api.cloudflare.com/client/v4/graphql"
PAGE = 1000
FIRST_RUN = timedelta(hours=24)
# Events can show up late, so each run looks back over this window and skips what it has seen.
OVERLAP = timedelta(minutes=15)
MAX_WINDOW = timedelta(days=29)

QUERY = """
query Events($zone: string, $since: Time, $until: Time, $limit: Int) {
  viewer { zones(filter: {zoneTag: $zone}) {
    firewallEventsAdaptive(
      filter: {datetime_geq: $since, datetime_leq: $until}
      limit: $limit
      orderBy: [datetime_ASC]
    ) {
      action clientAsn clientCountryName clientIP clientRequestHTTPHost
      clientRequestHTTPMethodName clientRequestPath clientRequestQuery
      datetime rayName ruleId source userAgent
    }
  } }
}"""


def iso(moment):
    return moment.strftime("%Y-%m-%dT%H:%M:%SZ")


def parse(text):
    return datetime.fromisoformat(text.replace("Z", "+00:00"))


def fetch(zone, token, since, until):
    variables = {"zone": zone, "since": iso(since), "until": iso(until), "limit": PAGE}
    request = urllib.request.Request(
        API,
        data=json.dumps({"query": QUERY, "variables": variables}).encode(),
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        body = json.load(response)
    if body.get("errors"):
        raise RuntimeError(f"Cloudflare returned errors: {body['errors']}")
    zones = body["data"]["viewer"]["zones"]
    if not zones:
        raise RuntimeError("No such zone, or the token cannot read it.")
    return zones[0]["firewallEventsAdaptive"]


def key(event):
    return "|".join(str(event.get(name)) for name in ("rayName", "source", "ruleId", "action"))


def collect(get_page, state, now):
    """Return the unseen events and the next state. get_page(since, until) gives sorted events."""
    since = parse(state["until"]) - OVERLAP if "until" in state else now - FIRST_RUN
    since = max(since, now - MAX_WINDOW)
    seen = dict(state.get("seen", {}))
    fresh = []
    while True:
        page = get_page(since, now)
        for event in page:
            if key(event) not in seen:
                fresh.append(event)
                seen[key(event)] = event["datetime"]
        if len(page) < PAGE:
            break
        last = parse(page[-1]["datetime"])
        # A page filled by a single second cannot be paged by time, so step past it.
        since = last if last > since else since + timedelta(seconds=1)
    keep = now - OVERLAP
    seen = {k: t for k, t in seen.items() if parse(t) >= keep}
    return fresh, {"until": iso(now), "seen": seen}


def to_line(event):
    # srcip at the top level is the field Wazuh uses for correlation and active response.
    return json.dumps({"integration": "cloudflare-waf", "srcip": event.get("clientIP"), "cloudflare": event})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--log", type=Path, default=Path("/var/log/cloudflare/events.json"))
    parser.add_argument("--state", type=Path, default=Path("/var/lib/cloudflare-events/state.json"))
    args = parser.parse_args()
    try:
        zone, token = os.environ["CLOUDFLARE_ZONE_ID"], os.environ["CLOUDFLARE_ANALYTICS_TOKEN"]
    except KeyError as missing:
        sys.exit(f"Set {missing.args[0]} first.")

    state = json.loads(args.state.read_text()) if args.state.exists() else {}
    now = datetime.now(timezone.utc).replace(microsecond=0)
    try:
        events, state = collect(lambda since, until: fetch(zone, token, since, until), state, now)
    except (OSError, RuntimeError) as error:
        sys.exit(f"Could not read events: {error}")

    if events:
        with args.log.open("a", encoding="utf-8") as log:
            log.writelines(to_line(event) + "\n" for event in events)
    # Saved last: a crash before this repeats events instead of losing them.
    temporary = args.state.with_suffix(".tmp")
    temporary.write_text(json.dumps(state))
    temporary.replace(args.state)
    print(f"{len(events)} new event(s)")


if __name__ == "__main__":
    main()
