import unittest
from pathlib import Path

from server import diseases
from server.catalog import AVOID_LINES, entries
from server.demo_engine import reply
from shared.triage import DOSE, EMERGENCY, danger

ROOT = Path(__file__).resolve().parents[1]
REGIONS = set("head brain eyes throat chest heart lungs stomach liver kidneys intestines bladder back spine arteries veins "
              "nerves skin whole_body shoulder_left arm_left hand_left knee_left calf_left foot_left".split())
EFFECTS = set("pain inflammation infection swelling nerve blockage slow_flow fever breathing dehydration pressure cramp "
              "fast_heartbeat acid stress spasm sugar sleep highlight".split())
SAMPLE = [
    # id, English, Hindi, Hinglish
    ("dengue", "I have dengue", "मुझे डेंगू है", "dengue ho gaya hai"),
    ("malaria", "I think I have malaria", "मुझे मलेरिया है", "malaria hua hai"),
    ("typhoid", "Doctor said typhoid", "मुझे टाइफाइड है", "typhoid ho gaya"),
    ("kidney_stone", "I have kidney stones", "मुझे पथरी है", "pathri hai"),
    ("diabetes", "I have diabetes", "मुझे डायबिटीज़ है", "sugar ki bimari diabetes hai"),
    ("asthma", "I have asthma", "मुझे दमा है", "asthma hai mujhe"),
    ("jaundice", "My son has jaundice", "बेटे को पीलिया है", "piliya ho gaya"),
    ("tuberculosis", "I have tuberculosis", "मुझे टीबी है", "TB hai"),
    ("chickenpox", "My child has chickenpox", "बच्चे को चिकनपॉक्स है", "chickenpox hua hai"),
    ("migraine", "I get migraines", "मुझे माइग्रेन है", "migraine hai"),
    ("anaemia", "I have anaemia", "मुझे खून की कमी है", "anemia hai"),
    ("pneumonia", "My father has pneumonia", "पिताजी को निमोनिया है", "nimonia ho gaya"),
    ("piles", "I have piles", "मुझे बवासीर है", "piles ki problem hai"),
    ("gout", "I have gout", "मुझे गाउट है", "gout hai"),
    ("conjunctivitis", "I have conjunctivitis", "मेरी आँख आई है, आँख आना", "conjunctivitis ho gaya"),
    ("psoriasis", "I have psoriasis", "मुझे सोरायसिस है", "psoriasis hai"),
    ("sciatica", "I have sciatica", "मुझे साइटिका है", "sciatica hai"),
    ("fatty_liver", "I have fatty liver", "मुझे फैटी लिवर है", "fatty liver hai"),
    ("hypothyroid", "I have hypothyroidism", "मुझे थायराइड है", "hypothyroid hai"),
    ("depression", "I have depression", "मुझे डिप्रेशन है", "depression hai"),
    ("scabies", "I have scabies", "मुझे खाज है", "scabies hai"),
    ("uti", "I have a UTI", "मुझे पेशाब का इन्फेक्शन है", "UTI hai"),
    ("dog_bite", "A dog bit me, dog bite", "कुत्ते ने काटा", "kutte ne kaata"),
]


def beats_ok(test, result, lang, row):
    test.assertEqual(result["v"], 2)
    test.assertEqual(result["action"], "scene")
    test.assertEqual(result["disease"], row["id"])
    test.assertEqual(result["topic"], "disease:" + row["id"])
    test.assertNotRegex(result["speech"], DOSE)
    if lang != "en":
        test.assertRegex(result["speech"], "[अ-ह]")
    beats = result["beats"]
    test.assertTrue(2 <= len(beats) <= 6)
    for beat in beats:
        # The studio caption shows the last complete sentence, so each beat is exactly one.
        test.assertRegex(beat["say"], r"[.।]$")
        test.assertNotRegex(beat["say"][:-1], r"[.!?।](?=\s)")
    body, = beats[0]["show"]
    test.assertEqual(body, {"t": "body", "region": row["region"], "effect": row["effect"], "camera": "focus"})
    modes = []
    for beat in beats[1:]:
        arrow, cards = beat["show"]
        test.assertEqual(arrow, {"t": "arrow", "from": "region:" + row["region"], "to": "cards"})
        test.assertTrue(cards["items"])
        modes.append(cards["mode"])
        for item in cards["items"]:
            test.assertIn(item, entries())
            if cards["mode"] == "avoid":
                test.assertIn(item, AVOID_LINES)
                test.assertEqual(beat["say"], AVOID_LINES[item][lang != "en"])
            if cards["mode"] == "cause":
                test.assertIn(item, row["cause"])
    if row["cause"]:
        test.assertEqual(modes[0], "cause")
    # The care level is always the last, spoken beat, with a doctor or hospital card.
    test.assertEqual(modes[-1], "do")
    test.assertIn(beats[-1]["show"][1]["items"], (["obj.doctor"], ["obj.hospital"]))
    scene, memory = result["events"]
    test.assertEqual(scene["regions"], [row["region"]])
    test.assertEqual(scene["care"], row["care"])
    test.assertEqual(memory["type"], "remember")


class DiseaseLibrary(unittest.TestCase):
    def test_every_row_is_complete_and_uses_catalog_pictures(self):
        rows = diseases.rows()
        self.assertEqual(len(rows), 126)
        self.assertEqual(len({r["id"] for r in rows}), 126)
        catalog = entries()
        notice = (ROOT / "web/studio/public/NOTICE.txt").read_text()
        for row in rows:
            with self.subTest(disease=row["id"]):
                self.assertTrue(row["en"] and row["hi"] and row["aliases"])
                self.assertIn(row["region"], REGIONS)
                self.assertIn(row["effect"], EFFECTS)
                self.assertIn(row["care"], diseases.CARE)
                self.assertTrue(row["do"])
                for item in diseases.pictures(row):
                    self.assertIn(item, catalog, item)
                    self.assertTrue((ROOT / "web/studio/public" / catalog[item]["file"]).is_file())
                    self.assertIn(item + " | ", notice)
                for item in row["cause"]:
                    self.assertTrue(item.startswith("cause."))

    def test_every_row_produces_beats_or_112(self):
        for row in diseases.rows():
            for lang, key in (("en", "en"), ("hi", "hi"), ("hinglish", "hi")):
                with self.subTest(disease=row["id"], lang=lang):
                    result = reply(row[key].split(" (")[0], lang)
                    if row["care"] == "emergency" or danger(row[key]):
                        self.assertEqual(result["action"], "red_flag")
                        self.assertEqual(result["speech"], EMERGENCY[lang])
                    else:
                        beats_ok(self, result, lang, row)

    def test_sample_in_english_hindi_and_hinglish(self):
        for key, en, hi, mix in SAMPLE:
            row = diseases.by_id(key)
            for lang, text in (("en", en), ("hi", hi), ("hinglish", mix)):
                with self.subTest(disease=key, lang=lang, text=text):
                    beats_ok(self, reply(text, lang), lang, row)

    def test_emergency_rows_take_the_112_path_first(self):
        emergencies = [r for r in diseases.rows() if r["care"] == "emergency"]
        self.assertEqual({r["id"] for r in emergencies},
                         {"meningitis", "heart_attack", "stroke", "heat_stroke", "snake_bite"})
        cases = ["I think it is meningitis", "My father had a heart attack", "dil ka daura pada", "लकवा मार गया",
                 "He has heat stroke", "saanp ne kata", "साँप ने काटा", "I have dengue and a heart attack"]
        for row in emergencies:
            cases.extend(row["aliases"])
        for text in cases:
            for lang in ("en", "hi", "hinglish"):
                with self.subTest(text=text, lang=lang):
                    result = reply(text, lang)
                    self.assertEqual(result["action"], "red_flag")
                    self.assertEqual(result["beats"], [])
                    self.assertEqual(result["speech"], EMERGENCY[lang])
                    self.assertEqual(result["events"], [{"type": "red_flag", "message": EMERGENCY[lang]}])

    def test_danger_signs_win_over_a_named_disease(self):
        for text in ["I have dengue and chest pain", "Typhoid and I can't breathe", "मुझे पथरी है और मैं बेहोश हो गया"]:
            with self.subTest(text=text):
                self.assertEqual(reply(text)["action"], "red_flag")

    def test_care_levels_and_support_lines(self):
        self.assertIn("hospital today", reply("I have pneumonia")["beats"][-1]["say"])
        self.assertIn("14416", reply("I have depression")["speech"])
        self.assertIn("14416", reply("मुझे डिप्रेशन है", "hi")["speech"])
        self.assertIn("Self-care", reply("I have a common cold")["beats"][-1]["say"])

    def test_avoid_follow_up_keeps_the_disease(self):
        topic = reply("मुझे पथरी है", "hi")["topic"]
        result = reply("किन चीज़ों से बचूँ?", "hi", topic)
        self.assertEqual(result["disease"], "kidney_stone")
        crossed = [c["items"] for b in result["beats"] for c in b["show"] if c.get("mode") == "avoid"]
        self.assertEqual(len(crossed), 1)

    def test_longer_name_wins_and_plain_words_do_not_match(self):
        self.assertEqual(diseases.find("I have gallstones")[0]["id"], "gallstones")
        for text in ["I feel tired", "My knee hurts", "hello", "any me", "half full"]:
            with self.subTest(text=text):
                self.assertEqual(diseases.find(text), [])


if __name__ == "__main__":
    unittest.main()
