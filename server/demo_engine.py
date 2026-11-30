"""Keyless, stateless visual stories. Each utterance owns its pictures."""
import re
from dataclasses import dataclass

from shared.triage import EMERGENCY, bp_reading, danger
from . import diseases
from .catalog import AVOID_LINES, OPEN_AVOID, candidates, entries, readings_for, regions_for


@dataclass(frozen=True)
class Story:
    label: tuple
    opening: tuple
    care: tuple
    pictures: tuple
    avoid: str = ""


# English, Hindi and speakable Hinglish. IDs refer only to the bundled catalog.
STORIES = {
    "acid": Story(("Heartburn", "जलन"),
        ("A sour taste after meals can come from stomach acid.", "खाने के बाद खट्टी डकार पेट के अम्ल से आ सकती है।", "खाने के बाद खट्टा स्वाद पेट के एसिड से हो सकता है।"),
        ("Try a light meal, such as a banana or curd, and sip water.", "हल्का खाना लें, जैसे केला या दही, और पानी पिएँ।", "लाइट मील में केला या दही लें और पानी सिप करें।"),
        ("food.light_meal", "food.banana", "food.curd", "drink.water"), "avoid.fried"),
    "belly": Story(("Stomach pain", "पेट दर्द"),
        ("Stomach pain can follow a heavy or oily meal.", "भारी या तला हुआ खाना खाने के बाद पेट दर्द हो सकता है।", "भारी या ऑयली खाने के बाद पेट में दर्द हो सकता है।"),
        ("Rest, keep a warm cloth on your stomach, sip water and eat light.", "आराम करें, पेट पर हल्का गर्म कपड़ा रखें, पानी के छोटे घूँट लें और हल्का खाना खाएँ।", "रेस्ट करें, पेट पर हल्का गर्म कपड़ा रखें, पानी सिप करें और लाइट खाना खाएँ।"),
        ("act.rest", "obj.hot_water_bag", "drink.water", "food.light_meal"), "avoid.fried"),
    "head": Story(("Headache", "सिरदर्द"),
        ("Missed meals or too little water can contribute to a headache.", "भोजन छूटने या कम पानी पीने से सिरदर्द हो सकता है।", "मील स्किप करने या कम पानी पीने से सिरदर्द हो सकता है।"),
        ("Sip water, have a light meal and rest somewhere quiet.", "पानी पिएँ, हल्का खाना लें और शांत जगह पर आराम करें।", "पानी सिप करें, लाइट मील लें और आराम करें।"),
        ("drink.water", "food.light_meal", "act.rest")),
    "fever": Story(("Fever", "बुखार"),
        ("A fever can come with an infection.", "संक्रमण से बुखार हो सकता है।", "इन्फेक्शन में फीवर हो सकता है।"),
        ("Rest, sip water and try a light meal like khichdi.", "आराम करें, पानी पिएँ और हल्का खाना जैसे खिचड़ी लें।", "रेस्ट करें, पानी सिप करें और खिचड़ी जैसा लाइट मील लें।"),
        ("act.rest", "drink.water", "food.khichdi")),
    "pressure": Story(("Blood pressure", "रक्तचाप"),
        ("Blood pressure can vary during the day.", "दिन में रक्तचाप बदल सकता है।", "बीपी दिन भर बदल सकता है।"),
        ("For a meal, try dal with spinach and drink water.", "खाने में दाल और पालक लें और पानी पिएँ।", "मील में दाल और पालक लें और पानी पिएँ।"),
        ("food.dal", "food.palak", "drink.water"), "avoid.pickle"),
    "knee": Story(("Knee pain", "घुटने का दर्द"),
        ("Strain can make the knee hurt on stairs.", "खिंचाव से सीढ़ियाँ चढ़ते समय घुटने में दर्द हो सकता है।", "स्ट्रेन से स्टेयर्स पर घुटने में दर्द हो सकता है।"),
        ("Rest the knee and use a cold pack wrapped in a towel.", "घुटने को आराम दें और कपड़े में लपेटी ठंडी पट्टी रखें।", "घुटने को रेस्ट दें और कपड़े में लिपटा कोल्ड पैक रखें।"),
        ("act.rest", "obj.ice_pack")),
    "back": Story(("Back pain", "कमर दर्द"),
        ("Sitting for a long time can leave the back feeling stiff.", "लंबे समय तक बैठने से कमर में अकड़न हो सकती है।", "लंबे समय तक बैठने से बैक में स्टिफ़नेस हो सकती है।"),
        ("Try a short walk and gentle stretches that feel comfortable.", "थोड़ा टहलें और आराम से हल्का खिंचाव करें।", "शॉर्ट वॉक करें और आराम से जेंटल स्ट्रेच करें।"),
        ("act.walk", "act.stretch")),
    "throat": Story(("Cough", "खाँसी"),
        ("A dry throat can feel sore when you cough.", "गला सूखा हो तो खाँसते समय खराश हो सकती है।", "ड्राई थ्रोट में खाँसते समय खराश हो सकती है।"),
        ("Sip warm water and take time to rest.", "गुनगुना पानी पिएँ और आराम करें।", "गुनगुना पानी सिप करें और रेस्ट करें।"),
        ("drink.warm_water", "act.rest")),
    "dehydration": Story(("Loose stools", "दस्त"),
        ("Loose stools can cause fluid loss.", "दस्त से शरीर में पानी कम हो सकता है।", "लूज़ मोशन्स से शरीर में पानी कम हो सकता है।"),
        ("Sip ORS or water and try some khichdi.", "ओआरएस या पानी पिएँ और थोड़ी खिचड़ी लें।", "ओआरएस या पानी सिप करें और थोड़ी खिचड़ी लें।"),
        ("drink.ors", "drink.water", "food.khichdi"), "avoid.cola"),
    "sugar": Story(("Blood sugar", "रक्त शर्करा"),
        ("Recording the time of a sugar reading helps put it in context.", "शुगर की रीडिंग के साथ समय लिखना उपयोगी है।", "शुगर रीडिंग के साथ टाइम नोट करना मददगार है।"),
        ("Write the reading and time in a notebook to share with your clinician.", "रीडिंग और समय कॉपी में लिखें और डॉक्टर से साझा करें।", "रीडिंग और टाइम नोटबुक में लिखें और डॉक्टर को दिखाएँ।"),
        ("obj.notebook", "obj.doctor")),
    "sleep": Story(("Sleep", "नींद"),
        ("An irregular bedtime can make it harder to fall asleep.", "सोने का समय बदलने से नींद आने में मुश्किल हो सकती है।", "बेडटाइम बदलने से नींद आने में दिक्कत हो सकती है।"),
        ("Try reading quietly before a regular bedtime.", "तय समय पर सोने से पहले शांत जगह पर थोड़ा पढ़ें।", "रेगुलर बेडटाइम से पहले थोड़ा पढ़ें।"),
        ("act.read", "act.sleep"), "avoid.late_screen"),
    "stress": Story(("Stress", "तनाव"),
        ("Stress can leave you feeling tense.", "तनाव से बेचैनी महसूस हो सकती है।", "स्ट्रेस से बेचैनी महसूस हो सकती है।"),
        ("Try slow breathing and a few minutes of quiet rest.", "धीरे साँस लें और कुछ मिनट शांत जगह पर आराम करें।", "स्लो ब्रीदिंग करें और कुछ मिनट रेस्ट लें।"),
        ("act.deep_breathing", "act.rest")),
}
MEASURE = {
    "fever": ("obj.thermometer", ("Check your temperature with a thermometer.", "थर्मामीटर से तापमान नापें।", "थर्मामीटर से टेम्परेचर चेक करें।")),
    "pressure": ("obj.bp_cuff", ("Sit quietly for five minutes, support your arm and recheck your BP.", "पाँच मिनट शांत बैठें, हाथ को सहारा दें और बीपी फिर नापें।", "पाँच मिनट शांति से बैठें, हाथ को सपोर्ट दें और बीपी रीचेक करें।")),
    "sugar": ("obj.glucometer", ("Use your meter as your clinician showed you.", "डॉक्टर के बताए तरीके से ग्लूकोमीटर इस्तेमाल करें।", "डॉक्टर के बताए तरीके से ग्लूकोमीटर यूज़ करें।")),
}
MEASURE_ITEM = {item: copy for item, copy in MEASURE.values()}
MEASURE_ITEM["obj.scale"] = ("Check your weight on a scale now and then.", "समय-समय पर वज़न मशीन पर अपना वज़न देखें।", "समय-समय पर वज़न मशीन पर वेट चेक करें।")
# Care level lines for the disease library. Emergency rows never get here: they take the 112 path.
CARE = {
    "self": ("Self-care is usually enough at first, but see a doctor if it does not improve or gets worse.",
             "शुरुआत में घर पर देखभाल अक्सर काफ़ी होती है, पर आराम न मिले या तकलीफ़ बढ़े तो डॉक्टर से मिलें।",
             "शुरू में होम केयर अक्सर काफ़ी होती है, पर ठीक न हो या बढ़े तो डॉक्टर से मिलें।"),
    "doctor": ("Please see a doctor soon for a proper check.", "सही जाँच के लिए जल्द डॉक्टर से मिलें।",
               "प्रॉपर चेकअप के लिए जल्दी डॉक्टर से मिलें।"),
    "urgent": ("Please see a doctor or go to a hospital today.", "आज ही डॉक्टर से मिलें या अस्पताल जाएँ।",
               "आज ही डॉक्टर से मिलें या हॉस्पिटल जाएँ।"),
}
# Each beat is one spoken sentence, so the caption always shows the whole line.
TELE_MANAS = ("Please see a doctor soon, and for free, private support call Tele-MANAS on 14416.",
              "जल्द डॉक्टर से मिलें, और मुफ़्त, गोपनीय सहायता के लिए टेली-मानस 14416 पर कॉल करें।",
              "जल्दी डॉक्टर से मिलें, और फ्री, प्राइवेट सपोर्ट के लिए टेली-मानस 14416 पर कॉल करें।")
REGION_HI = {"head": "सिर", "brain": "दिमाग", "eyes": "आँखों", "throat": "गले", "chest": "सीने", "heart": "दिल",
             "lungs": "फेफड़ों", "stomach": "पेट", "liver": "लिवर", "kidneys": "गुर्दों", "intestines": "आंतों",
             "bladder": "मूत्राशय", "back": "पीठ", "spine": "रीढ़", "arteries": "धमनियों", "veins": "नसों", "nerves": "नसों",
             "skin": "त्वचा", "whole_body": "पूरे शरीर", "shoulder": "कंधे", "arm": "बाँह", "hand": "हाथ", "knee": "घुटने",
             "calf": "पिंडली", "foot": "पैर"}
FOLLOW_UP = ("Seek medical advice if symptoms persist or worsen.", "तकलीफ़ बनी रहे या बढ़े तो डॉक्टर से मिलें।", "तकलीफ़ बनी रहे या बढ़े तो डॉक्टर से बात करें।")


def emergency(lang):
    message = EMERGENCY[lang]
    return {"v": 2, "action": "red_flag", "beats": [], "speech": message,
            "events": [{"type": "red_flag", "message": message}]}


def _join(labels, lang):
    if lang != "en":
        return ", ".join(labels[:-1]) + " और " + labels[-1] if len(labels) > 1 else labels[0]
    labels = [s if s[1:2].isupper() else s[:1].lower() + s[1:] for s in labels]
    return ", ".join(labels[:-1]) + " and " + labels[-1] if len(labels) > 1 else labels[0]


def disease_scene(row, text, lang):
    """Picture story for a named condition: body, possible cause, measure, care, one reviewed avoid, care level."""
    language = {"en": 0, "hi": 1, "hinglish": 2}[lang]
    key = "en" if lang == "en" else "hi"
    catalog = entries()
    region, effect = row["region"], row["effect"]
    name = row[key].split(" (")[0]
    label = row[key]
    part = region if region == "whole_body" else region.split("_")[0]
    beats, steps = [], []

    def cards(say, ids, mode):
        if not ids or any(i not in catalog for i in ids):
            raise ValueError("Unknown disease picture")
        if mode == "avoid" and any(i not in AVOID_LINES for i in ids):
            raise ValueError("Unreviewed avoid item")
        beats.append({"say": say, "show": [{"t": "arrow", "from": "region:" + region, "to": "cards"},
                                            {"t": "cards", "mode": mode, "items": list(ids)}]})
        if mode != "cause":
            steps.extend({"picture": i, "mode": mode, "label": catalog[i][key], "icon": "food_plate"} for i in ids)

    def names(ids):
        return _join([catalog[i][key] for i in ids], lang)

    if lang == "en":
        opening = f"Let's look at {name}, which mainly involves the {part.replace('_', ' ')}."
    else:
        opening = f"आइए {name} को समझें, इसका असर मुख्य रूप से {REGION_HI.get(part, 'शरीर')} पर दिखता है।"
    beats.append({"say": opening, "show": [{"t": "body", "region": region, "effect": effect, "camera": "focus"}]})
    if row["cause"]:
        ids = row["cause"][:2]
        cards(f"One possible cause: {names(ids)}." if lang == "en" else f"एक संभावित कारण: {names(ids)}।", ids, "cause")
    measure = [i for i in row["measure"] if i in MEASURE_ITEM][:1]
    if measure:
        cards(MEASURE_ITEM[measure[0]][language], measure, "measure")
    # The care level beat already shows the doctor or hospital card.
    care = [i for i in row["do"] if i not in ("obj.doctor", "obj.hospital")][:4] or row["do"][:1]
    cards(f"What can help: {names(care)}." if lang == "en" else f"इनसे मदद मिल सकती है: {names(care)}।", care, "do")
    if OPEN_AVOID.search(text) or row["avoid"]:
        # Only reviewed avoid sentences are spoken; salt, alcohol and chilli stay with their curated stories.
        avoid = next((i for i in row["avoid"] if i in AVOID_LINES), None)
        if avoid is None and OPEN_AVOID.search(text):
            avoid = "avoid.tobacco"
        if avoid:
            cards(AVOID_LINES[avoid][language != 0], [avoid], "avoid")
    level = (TELE_MANAS if row["id"] in diseases.MENTAL else CARE[row["care"]])[language]
    cards(level, ["obj.hospital" if row["care"] == "urgent" else "obj.doctor"], "do")
    readings = readings_for(text)
    scene = {"type": "scene", "beat_compat": True, "regions": [region], "focus": region, "effect": effect,
             "cause": {"label": label}, "steps": steps, "care": row["care"]}
    note = {"complaint": label, "regions": [region], "readings": readings}
    return {"v": 2, "action": "scene", "topic": "disease:" + row["id"], "disease": row["id"], "care": row["care"],
            "beats": beats, "readings": readings, "speech": " ".join(b["say"] for b in beats),
            "events": [scene, {"type": "remember", "note": note}]}


def reply(text, lang="en", previous_topic=None):
    if danger(text):
        return emergency(lang)
    reading = bp_reading(text)
    values = [int(n) for n in reading.split("/")] if reading else []
    severe = bool(values and (values[0] >= 180 or len(values) == 2 and values[1] >= 120))
    if severe and re.search(r"headache|confus|vision|सिरदर्द|भ्रम", text, re.I):
        return emergency(lang)
    named = diseases.find(text, limit=4)
    # A named emergency condition (heart attack, stroke, snake bite...) takes the 112 path first.
    if any(row["care"] == "emergency" for row in named):
        return emergency(lang)
    if not named and isinstance(previous_topic, str) and previous_topic.startswith("disease:") and OPEN_AVOID.search(text) \
            and not regions_for(text):
        named = [row] if (row := diseases.by_id(previous_topic[8:])) else []
    # A reported BP number keeps the reviewed pressure story with its gauge.
    if named and not reading:
        return disease_scene(named[0], text, lang)

    language = {"en": 0, "hi": 1, "hinglish": 2}[lang]
    source = text
    hints = regions_for(source)
    open_avoid = bool(OPEN_AVOID.search(text))
    # Only a catalog topic goes back and forth for a follow-up; the API keeps no conversation.
    if not hints and open_avoid and previous_topic in STORIES:
        source = STORIES[previous_topic].label[0] + " " + text
        hints = regions_for(source)
    region, effect = hints[0] if hints else ("whole_body", "highlight")
    topic = ("knee" if region.startswith("knee_") else "belly" if (region, effect) == ("stomach", "pain")
             else region if region in STORIES else effect)
    if reading:
        topic, region, effect = "pressure", "heart", "pressure"
    story = STORIES.get(topic)
    pool = candidates(source)
    catalog = entries()
    steps = []
    beats = []
    readings = readings_for(text)

    def cards(say, ids, mode):
        if any(i not in catalog for i in ids):
            raise ValueError("Unknown demo picture")
        if mode == "avoid" and any(i not in AVOID_LINES for i in ids):
            raise ValueError("Unreviewed avoid item")
        beats.append({"say": say, "show": [{"t":"arrow","from":"region:"+region,"to":"cards"},
                                            {"t":"cards","mode":mode,"items":list(ids)}]})
        for item in ids:
            steps.append({"picture":item,"mode":mode,"label":catalog[item]["en" if lang=="en" else "hi"],
                          "icon":{"obj.bp_cuff":"bp_cuff","drink.water":"water","obj.doctor":"doctor","obj.ice_pack":"ice",
                                  "obj.thermometer":"thermometer","act.rest":"rest"}.get(item,"food_plate")})

    if not story and not open_avoid:
        speech = ("Which part of your body is bothering you?" if lang=="en" else "शरीर के किस हिस्से में तकलीफ़ है?")
        return {"v":2,"action":"reply","speech":speech,"beats":[],"events":[{"type":"clear"}]}
    label = story.label[0 if lang=="en" else 1] if story else ("General precautions" if lang=="en" else "सामान्य सावधानी")
    opening = story.opening[language] if story else label+"."
    if reading:
        opening = (f"You reported a BP reading of {reading}." if lang=="en" else f"आपने बीपी {reading} बताया।")
    beats.append({"say":opening,"show":[{"t":"body","region":region,"effect":effect,"camera":"focus"}]})
    if topic in MEASURE:
        item, copy = MEASURE[topic]
        cards(copy[language], [item], "measure")
    if story:
        cards(story.care[language], story.pictures, "do")
    avoid = story.avoid if story else ""
    if open_avoid and not avoid:
        avoid = next((key for key in pool if key in AVOID_LINES), "avoid.tobacco")
    if avoid:
        cards(AVOID_LINES[avoid][0 if lang=="en" else 1], [avoid], "avoid")
    if severe or topic=="knee" or (story and not avoid):
        follow = FOLLOW_UP[language]
        if severe:
            follow = "Seek urgent medical advice if the repeat is still this high." if lang=="en" else "दोबारा भी बीपी इतना ऊँचा हो तो तुरंत चिकित्सा सलाह लें।"
        elif topic=="knee":
            follow = "If you cannot put weight on the knee, seek urgent medical advice." if lang=="en" else "घुटने पर वजन न रख सकें तो तुरंत डॉक्टर से मिलें।"
        cards(follow, ["obj.doctor"], "do")
    scene = {"type":"scene","beat_compat":True,"regions":[region],"focus":region,"effect":effect,
             "cause":{"label":label},"steps":steps}
    if reading:
        scene["bp"] = reading
    note = {"complaint":label,"regions":[region],"readings":readings}
    return {"v":2,"action":"scene","topic":topic,"beats":beats,"readings":readings,
            "speech":" ".join(b["say"] for b in beats),"events":[scene,{"type":"remember","note":note}]}
