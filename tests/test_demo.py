import unittest

from server.demo_engine import reply
from shared.triage import DOSE, danger, safe_speech


class DemoTests(unittest.TestCase):
    def test_routine_scenes(self):
        for text, lang, region, effect in [
            ("I have a headache", "en", "head", "pain"),
            ("मेरे सिर में दर्द है", "hi", "head", "pain"),
            ("Mere sir mein dard hai", "hinglish", "head", "pain"),
            ("I have a fever", "en", "whole_body", "fever"),
            ("मेरे घुटने में दर्द है", "hi", "knee_left", "pain"),
            ("My right knee hurts", "en", "knee_right", "pain"),
            ("My BP is 160", "en", "heart", "pressure"),
        ]:
            with self.subTest(text=text):
                result = reply(text, lang)
                scene, memory = result["events"]
                self.assertEqual(scene["type"], "scene")
                self.assertIn(region, scene["regions"])
                self.assertEqual(scene["effect"], effect)
                self.assertTrue(scene["cause"]["label"])
                self.assertGreaterEqual(len(scene["steps"]), 3)
                self.assertEqual(memory["type"], "remember")
                self.assertNotRegex(result["speech"], DOSE)
                if lang != "en":
                    self.assertRegex(result["speech"], "[अ-ह]")

    def test_gauge_uses_only_reported_values(self):
        for text, expected in [("My BP is 160", "160"), ("BP was 160/95", "160/95"), ("मेरा बीपी एक सौ साठ है", "160")]:
            scene, memory = reply(text)["events"]
            self.assertEqual(scene["bp"], expected)
            self.assertEqual(memory["note"]["readings"]["bp"], expected)

    def test_danger_interrupts_routine_advice(self):
        cases = [
            "My throat is swollen", "I have fever and feel confused",
            "Pain spreading to my jaw", "Fever and chest pain", "My speech is slurred", "My face is drooping",
            "One side of my body feels weak", "I can't breathe", "I passed out",
            "I have heavy bleeding", "I want to end my life",
            "I'm pregnant and have severe abdominal pain", "Bleeding and pregnant",
            "मेरे सीने में दर्द है", "साँस लेने में दिक्कत है", "मैं बेहोश हो गया",
            "बहुत खून बह रहा है", "मुझे आत्महत्या का ख्याल आता है", "गर्भवती हूँ और खून आ रहा है",
            "seene mein dard hai", "saans nahi aa rahi", "BP 185/125 with headache",
        ]
        for case in cases:
            with self.subTest(case=case):
                for lang, first in [("en", "Call 112 now"), ("hi", "अभी 112"), ("hinglish", "अभी 112")]:
                    result = reply(case, lang)
                    self.assertTrue(result["speech"].startswith(first))
                    self.assertEqual(result["events"], [{"type":"red_flag", "message":result["speech"]}])

    def test_denial_does_not_hide_another_danger_sign(self):
        self.assertFalse(danger("No chest pain"))
        self.assertFalse(danger("seene mein dard nahi hai"))
        self.assertTrue(danger("No chest pain but I passed out"))

    def test_other_concerns_have_no_scene_or_dose(self):
        result = reply("How many tablets should I take?")
        self.assertEqual(result["events"], [{"type":"clear"}])
        self.assertNotRegex(result["speech"], DOSE)
        self.assertNotEqual(safe_speech("Take 200 mg", "en"), "Take 200 mg")


if __name__ == "__main__":
    unittest.main()
