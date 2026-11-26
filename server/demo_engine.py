"""Stateless, deterministic educational scenes. Check danger signs before selecting routine care."""
import re

from shared.triage import bp_reading, danger

# Each scenario contains a matcher, anatomy/effect, then English and Hindi copy.
CASES = {
    "headache": (
        r"headache|head ache|head.{0,10}hurt|pain in (?:my )?head|sir\s*(?:mein|me|ka)?\s*dard|sar\s*(?:mein|me|ka)?\s*dard|सिर\s*(?:में|मे|का)?\s*दर्द|सरदर्द",
        ["head", "brain"], "pain",
        ("Headache", "Missed meals or dehydration", "Missing meals or drinking too little can contribute to a headache. Drink water and eat regular meals. If it persists or gets worse, seek medical advice.",
         [("water", "Drink water"), ("food_plate", "Eat regular meals"), ("doctor", "Get help if worse")]),
        ("सिरदर्द", "पानी या भोजन की कमी", "कम पानी पीने या खाना छूटने से सिरदर्द हो सकता है। पानी पिएँ और समय पर खाएँ। दर्द बना रहे या बढ़े तो डॉक्टर से मिलें।",
         [("water", "पानी पिएँ"), ("food_plate", "समय पर खाएँ"), ("doctor", "दर्द बढ़े तो डॉक्टर")]),
    ),
    "fever": (
        r"fever|bukha?r|bukhaar|बुखार|बुख़ार|बुखार|तेज तापमान", ["whole_body", "head"], "fever",
        ("Fever", "Possible infection", "An infection can cause a fever. Check your temperature, rest and drink fluids. Seek medical advice if it gets worse.",
         [("thermometer", "Check temperature"), ("rest", "Rest"), ("water", "Drink fluids")]),
        ("बुखार", "संक्रमण हो सकता है", "संक्रमण से बुखार हो सकता है। तापमान नापें, आराम करें और पानी पिएँ। हालत बिगड़े तो डॉक्टर से मिलें।",
         [("thermometer", "तापमान नापें"), ("rest", "आराम करें"), ("water", "पानी पिएँ")]),
    ),
    "knee": (
        r"knee|ghutn|ghutney|घुटन", ["knee_left", "knee_right"], "pain",
        ("Knee pain", "Possible joint strain", "Strain is one possible cause. Reduce activities that hurt and use a cold pack wrapped in a towel. Get urgent medical advice if you cannot put weight on the knee.",
         [("rest", "Rest the knee"), ("ice", "Wrapped cold pack"), ("doctor", "Seek care if severe")]),
        ("घुटने का दर्द", "जोड़ में संभव खिंचाव", "घुटने में खिंचाव से दर्द हो सकता है। दर्द बढ़ाने वाली गतिविधि कम करें और कपड़े में लिपटी ठंडी पट्टी रखें। पैर पर वजन न रख सकें तो तुरंत डॉक्टर से मिलें।",
         [("rest", "घुटने को आराम दें"), ("ice", "ठंडी पट्टी रखें"), ("doctor", "तेज़ दर्द पर डॉक्टर")]),
    ),
}


def emergency(lang):
    message = ("Call 112 now or go to the nearest hospital immediately." if lang == "en"
               else "अभी 112 पर कॉल करें या तुरंत नज़दीकी अस्पताल जाएँ।")
    return {"speech": message, "events": [{"type": "red_flag", "message": message}]}


def reply(text, lang="en"):
    english = lang == "en"
    reading = bp_reading(text)
    if danger(text):
        return emergency(lang)
    if reading:
        systolic, _, diastolic = reading.partition("/")
        severe = int(systolic) >= 180 or (diastolic and int(diastolic) >= 120)
        if severe and re.search(r"headache|confus|vision|सिरदर्द|भ्रम", text, re.I):
            return emergency(lang)
        regions, effect = ["heart", "arteries"], "pressure"
        label = "Blood pressure" if english else "रक्तचाप"
        cause = "Readings can vary" if english else "रीडिंग बदल सकती है"
        steps = [("rest", "Sit quietly" if english else "शांत बैठें"),
                 ("bp_cuff", "Recheck BP" if english else "बीपी फिर नापें"),
                 ("doctor", "Contact a clinician" if english else "डॉक्टर से बात करें")]
        speech = (f"You reported a BP reading of {reading}. Sit quietly for five minutes, support your arm and recheck. Share repeated high readings with a clinician."
                  if english else f"आपने बीपी {reading} बताया। पाँच मिनट शांत बैठें, हाथ को सहारा देकर फिर नापें। बीपी ऊँचा बना रहे तो डॉक्टर से बात करें।")
        if severe:
            speech += (" Seek urgent medical advice if the repeat is still this high." if english else " फिर भी इतना ऊँचा हो तो तुरंत चिकित्सा सलाह लें।")
    else:
        for pattern, regions, effect, en, hi in CASES.values():
            if re.search(pattern, text, re.I):
                label, cause, speech, steps = en if english else hi
                if regions[0].startswith("knee"):
                    if re.search(r"right|daay|दाहिन|दाय", text, re.I):
                        regions = ["knee_right"]
                    elif re.search(r"left|baay|बाएं|बाय", text, re.I):
                        regions = ["knee_left"]
                break
        else:
            speech = ("This demo covers headache, fever, knee pain and blood pressure. For another concern, ask a clinician."
                      if english else "इस डेमो में सिरदर्द, बुखार, घुटने का दर्द और बीपी पूछ सकते हैं। किसी और तकलीफ़ के लिए डॉक्टर से सलाह लें।")
            return {"speech": speech, "events": [{"type": "clear"}]}
    scene = {"type": "scene", "regions": regions, "focus": regions[0], "effect": effect,
             "cause": {"label": cause}, "steps": [{"icon": icon, "label": name} for icon, name in steps]}
    if reading:
        scene.update(bp=reading, focus="whole_body")
    note = {"complaint": label, "regions": regions, "readings": {"bp": reading} if reading else {}}
    return {"speech": speech, "events": [scene, {"type": "remember", "note": note}]}
