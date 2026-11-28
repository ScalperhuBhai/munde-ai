import unittest
from pathlib import Path

from server.catalog import AVOID_LINES, entries
from server.demo_engine import reply
from shared.triage import DOSE, EMERGENCY

ROOT = Path(__file__).resolve().parents[1]


class VisualBeats(unittest.TestCase):
    def test_multilingual_scenarios(self):
        rows = (ROOT / "tests/scenarios.tsv").read_text().splitlines()
        for row in rows:
            if not row or row.startswith("#"):
                continue
            case, lang, text, regions, pictures = row.split("|")
            with self.subTest(case=case):
                result = reply(text, lang)
                self.assertEqual(result["v"], 2)
                self.assertNotRegex(result["speech"], DOSE)
                if regions == "112":
                    self.assertEqual(result["action"], "red_flag")
                    self.assertEqual(result["beats"], [])
                    self.assertEqual(result["speech"], EMERGENCY[lang])
                    self.assertEqual(result["events"], [{"type":"red_flag", "message":EMERGENCY[lang]}])
                    continue
                self.assertEqual(result["action"], "scene")
                beats = result["beats"]
                self.assertTrue(2 <= len(beats) <= 6)
                body, = beats[0]["show"]
                self.assertEqual(body["t"], "body")
                self.assertIn(body["region"], regions.split(","))
                seen, crossed = set(), []
                for beat in beats[1:]:
                    arrow, cards = beat["show"]
                    self.assertEqual(arrow, {"t":"arrow", "from":"region:"+body["region"], "to":"cards"})
                    self.assertEqual(cards["t"], "cards")
                    self.assertTrue(cards["items"])
                    for item in cards["items"]:
                        self.assertIn(item, entries())
                        seen.add(item)
                        if cards["mode"] == "avoid":
                            crossed.append(item)
                            self.assertIn(item, AVOID_LINES)
                            self.assertEqual(beat["say"], AVOID_LINES[item][lang != "en"])
                self.assertTrue(seen.intersection(pictures.split(",")))
                if case.startswith("avoid-open"):
                    self.assertEqual(crossed, [pictures])

    def test_avoid_followup(self):
        for lang, concern, followup, expected in [
            ("en", "I have heartburn", "What should I avoid?", "avoid.fried"),
            ("hi", "मेरा बीपी 160 है", "किन चीज़ों से बचूँ?", "avoid.pickle"),
            ("hinglish", "Loose motions hain", "Kya avoid karoon?", "avoid.cola"),
            ("en", "", "What should I avoid?", "avoid.tobacco"),
        ]:
            with self.subTest(lang=lang, concern=concern):
                topic = reply(concern, lang).get("topic")
                result = reply(followup, lang, topic)
                avoid = [(beat["say"], cmd["items"]) for beat in result["beats"]
                         for cmd in beat["show"] if cmd.get("mode") == "avoid"]
                self.assertEqual(avoid, [(AVOID_LINES[expected][lang != "en"], [expected])])

    def test_catalog_attribution_and_files(self):
        assets = ROOT / "web/studio/public"
        notice = (assets / "NOTICE.txt").read_text()
        self.assertGreaterEqual(len(entries()), 124)
        for item, entry in entries().items():
            with self.subTest(item=item):
                self.assertTrue(entry["file"].startswith("lib/"))
                self.assertTrue((assets / entry["file"]).is_file())
                self.assertIn(item + " | ", notice)
