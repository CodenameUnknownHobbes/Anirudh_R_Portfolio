import json
import unittest
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from pathlib import Path

import cloudflare_events as events
import owasp_test

NOW = datetime(2026, 12, 27, 12, 0, tzinfo=timezone.utc)


def event(ray, minutes_ago):
    moment = events.iso(NOW - timedelta(minutes=minutes_ago))
    return {"rayName": ray, "source": "firewallCustom", "ruleId": "r", "action": "block", "datetime": moment, "clientIP": "192.0.2.1"}


class Collector(unittest.TestCase):
    def test_overlap_catches_late_events_without_repeats(self):
        first, state = events.collect(lambda *_: [event("a", 5)], {}, NOW)
        later = NOW + timedelta(minutes=5)
        second, _ = events.collect(lambda *_: [event("late", 7), event("a", 5)], state, later)
        self.assertEqual([e["rayName"] for e in first + second], ["a", "late"])

    def test_pages_until_done(self):
        everything = [event(str(n), 100 - n) for n in range(7)]
        size, events.PAGE = events.PAGE, 3
        self.addCleanup(setattr, events, "PAGE", size)
        page = lambda since, _: [e for e in everything if events.parse(e["datetime"]) >= since][:3]
        fresh, _ = events.collect(page, {}, NOW)
        self.assertEqual(len(fresh), 7)

    def test_one_line_per_event(self):
        line = events.to_line({**event("a", 1), "userAgent": "x\ny"})
        self.assertNotIn("\n", line)
        self.assertEqual(json.loads(line)["srcip"], "192.0.2.1")


class Owasp(unittest.TestCase):
    def test_outcomes(self):
        self.assertEqual(owasp_test.judge({"expect": "blocked"}, 403), ("blocked", True))
        self.assertEqual(owasp_test.judge({"expect": "blocked"}, 302), ("gap", False))
        self.assertEqual(owasp_test.judge({}, 200), ("gap", True))
        self.assertEqual(owasp_test.judge({"expect": "allowed"}, 403), ("false_positive", False))
        self.assertEqual(owasp_test.judge({}, 429), ("error", False))

    def test_cases_are_unique(self):
        names = [case["case"] for case in json.loads(owasp_test.CASES.read_text())]
        self.assertEqual(len(names), len(set(names)))


class Rules(unittest.TestCase):
    def test_rules_parse_with_unique_ids(self):
        text = Path(__file__).with_name("cloudflare_rules.xml").read_text()
        ids = [rule.get("id") for rule in ET.fromstring(f"<rules>{text}</rules>").iter("rule")]
        self.assertEqual(len(ids), len(set(ids)))


if __name__ == "__main__":
    unittest.main()
