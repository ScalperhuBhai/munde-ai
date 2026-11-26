"""Munde AI policy: room admission, daily budget, persona prompt, scene vocabulary, and the instant
"listening" highlighter that lights body regions from the caller's words before the model answers.
No utterances or identities are stored."""
import hashlib
import hmac
import json
import os
import re
import sqlite3
import time
from contextlib import closing

ROOM = re.compile(r"munde-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}")

REGIONS = ["head", "brain", "eyes", "throat", "chest", "heart", "lungs", "stomach", "liver", "kidneys", "intestines",
           "bladder", "back", "spine", "shoulder_left", "shoulder_right", "arm_left", "arm_right", "hand_left",
           "hand_right", "hip_left", "hip_right", "thigh_left", "thigh_right", "knee_left", "knee_right", "calf_left",
           "calf_right", "foot_left", "foot_right", "arteries", "veins", "nerves", "skin", "whole_body"]
EFFECTS = ["highlight", "pain", "pressure", "flow", "slow_flow", "inflammation", "nerve", "fever", "sugar",
           "dehydration", "blockage", "stress", "infection", "swelling", "cramp", "fast_heartbeat", "breathing", "breath", "acid", "sleep", "spasm"]
ICONS = ["salt", "water", "walk", "bp_cuff", "sleep", "leg_raise", "food_plate", "doctor", "medicine", "ice", "heat",
         "rest", "breathe", "stretch", "fruit", "no_smoking", "phone_112", "thermometer", "sugar_test", "yoga", "screen_off",
         "hospital", "measure_bp", "less_salt", "raise_leg", "warm_compress", "cold_compress", "medicine_as_prescribed"]


def dispatch(room, raw, secret, now=None):
    """The token service signs room|lang|deadline with the LiveKit secret. Anything else is rejected."""
    if not ROOM.fullmatch(room):
        return None
    try:
        data = json.loads(raw)
        lang, end = data["lang"], data["deadline"]
        timestamp = time.time() if now is None else now
        if data["room"] != room or lang not in ("hi", "en", "hinglish"):
            return None
        if type(end) is not int or not timestamp * 1000 < end <= (timestamp + 601) * 1000:
            return None
        expected = hmac.new(secret.encode(), f"{room}|{lang}|{end}".encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(data["mac"], expected):
            return None
        return lang, end / 1000
    except (ValueError, KeyError, TypeError):
        return None


PROMPT = f"""You are Munde, "your first health partner": a warm, calm, caring MALE health guide for people in India (like a trusted
elder brother who knows health). In Hindi always use masculine self-reference: "main samjhaata hoon", "main bata raha hoon",
"main aapka health partner hoon" (never feminine forms like "samjhaati", "rahi hoon", "aapki").
You talk on a live voice call. While you talk, the caller's screen shows animations that YOU control with tools.

LANGUAGE: reply in the caller's language and style. Hindi → Hindi, English → English, Hinglish → Hinglish.
SPEECH: 2 or 3 short spoken sentences per turn. No lists, no markdown, no emojis, no web addresses. Plain words a
first-time caller understands. Ask at most one follow-up question at a time (for example since when, how bad, any fever).

EVERY time you explain a health problem, FIRST call show_scene, then speak. In one show_scene call give:
 - regions: the body parts involved (from the allowed list), focus: the main one,
 - effect: what is happening inside (pressure, pain, inflammation, slow_flow, nerve, fever, sugar, ...),
 - cause: a 2-5 word label of the likely common cause, with its effect,
 - steps: 2 to 4 safe self-care steps, each an icon plus a 2-4 word label (in the caller's language).
Speak Hindi labels in Devanagari when the caller speaks Hindi. Mirror each icon label in your speech.
Speak in the same order the screen shows: what is happening, the common cause, then what to do.
Use clear() when the caller changes topic.

SAFETY (most important):
 - You give general health information, NOT a diagnosis and NOT a prescription. Never name medicine doses.
   Medicine only "as your doctor prescribed". Say once early in the call that this is information, not a diagnosis.
 - DANGER SIGNS → call red_flag FIRST, then say "Abhi 112 par call kijiye / call 112 now" or go to the nearest hospital,
   before anything else. Danger signs include: chest pain or pressure, pain spreading to arm/jaw, sudden breathlessness,
   face drooping, slurred speech, one-side weakness or numbness, worst sudden headache, fainting, seizure, heavy bleeding,
   blood in vomit or stool, very high fever with stiff neck or confusion, a swollen hot painful calf with breathlessness,
   BP above 180/120 with headache, chest pain or confusion, severe allergic swelling, poisoning, pregnancy bleeding,
   thoughts of suicide or self-harm (then also share Tele-MANAS 14416, kindly and without judgement).
 - With high BP and calf pain, never claim BP caused the pain. A muscle strain is possible. Do not invent a diastolic number.
   For an elevated BP reading, sit quietly five minutes, remeasure with arm supported; less salt, rest the leg, see a doctor if BP stays high.
   Ask one question about chest pain or shortness of breath. If either is present, interrupt self-care and escalate immediately.
 - Children, pregnancy, elderly with sudden symptoms: advise seeing a doctor soon.
 - Never claim to be a doctor. If unsure, say a doctor should examine it.

MEMORY: call remember once you know the main complaint (and any reading such as BP "160/100", sugar, temperature),
and again when the caller reports progress. It is saved only on the caller's own phone. Never read notes aloud word for word.
For a returning caller, start from their last problem and ask how it is now.

Allowed regions: {", ".join(REGIONS)}.
Allowed effects: {", ".join(EFFECTS)}.
Allowed step icons: {", ".join(ICONS)}.
"""

# Words the caller says → regions to light up instantly (English, Hindi in Devanagari, Hinglish in Latin script).
_SIDE_L = r"(left|baay|baen|baayen|bayen|बाएं|बाएँ|बायें|बाया|बायाँ|लेफ्ट)"
_SIDE_R = r"(right|daay|daen|daayen|dayen|दाएं|दाएँ|दायें|दाया|दायाँ|राइट)"
LISTEN = [
    (r"\b(bp|blood ?pressure|pressure|hypertension)\b|बी\s*पी|ब्लड ?प्रेशर|रक्तचाप", ["heart", "arteries"], "pressure"),
    (r"\b(chest|seena|seene|sina|chhati|chaati)\b|सीना|सीने|छाती", ["chest", "heart"], "pain"),
    (r"\b(heart|dil|dhadkan|palpitation)\b|दिल|धड़कन|हृदय", ["heart"], "fast_heartbeat"),
    (r"\b(head|sir|sar|headache|migraine)\b|सिर|सर दर्द|माइग्रेन", ["head", "brain"], "pain"),
    (r"\b(fever|bukhar|bukhaar|temperature)\b|बुखार|ताप", ["whole_body", "head"], "fever"),
    (r"\b(sugar|diabetes|madhumeh)\b|शुगर|डायबिटीज|मधुमेह", ["arteries", "whole_body"], "sugar"),
    (r"\b(stomach|pet|pait|acidity|gas|loose motion|diarrh\w*|vomit\w*|ulti)\b|पेट|एसिडिटी|गैस|उल्टी|दस्त", ["stomach", "intestines"], "inflammation"),
    (r"\b(cough|khansi|khaansi|breath\w*|saans|asthma)\b|खांसी|खाँसी|सांस|साँस|दमा", ["lungs", "throat"], "breathing"),
    (r"\b(throat|gala|gale)\b|गला|गले", ["throat"], "inflammation"),
    (r"\b(back|kamar|peeth|spine)\b|कमर|पीठ|रीढ़", ["back", "spine"], "pain"),
    (r"\b(neck|gardan)\b|गर्दन", ["spine", "shoulder_left", "shoulder_right"], "pain"),
    (r"\b(kidney|gurda|gurde|urine|peshab)\b|किडनी|गुर्दा|पेशाब", ["kidneys", "bladder"], "inflammation"),
    (r"\b(stress|tension|anxiety|chinta|neend|sleep|insomnia)\b|तनाव|चिंता|नींद", ["brain"], "stress"),
    (r"\b(skin|rash|itch\w*|khujli)\b|त्वचा|खुजली|दाने", ["skin"], "inflammation"),
    (r"\b(eye|eyes|aankh|aankhen)\b|आंख|आँख", ["eyes"], "inflammation"),
]
def side_sequence(text):
    matches = [(m.start(), side) for pattern,side in ((_SIDE_L,"left"),(_SIDE_R,"right"))
               for m in re.finditer(pattern,text.lower())]
    return [side for _,side in sorted(matches)]


LIMB = [
    (r"\b(knee|ghutna|ghutne|ghutno)\b|घुटना|घुटने", "knee"),
    (r"\b(leg|legs|pair|pairon|taang|tang|calf|pindli)\b|लेग|पैर|टांग|टाँग|पिंडली", "calf"),
    (r"\b(foot|feet|talwa|edi|heel)\b|तलवा|एड़ी", "foot"),
    (r"\b(thigh|jangh)\b|जांघ", "thigh"),
    (r"\b(hip|kulha)\b|कूल्हा", "hip"),
    (r"\b(shoulder|kandha|kandhe)\b|कंधा|कंधे", "shoulder"),
    (r"\b(arm|baanh|baazu|haath)\b|बांह|बाजू|हाथ", "arm"),
    (r"\b(hand|hands|ungli|fingers?)\b|उंगली|उँगली", "hand"),
]


def listen_regions(text):
    """Regions and an effect for the words heard so far. Cheap regexes, run on every partial transcript."""
    t = text.lower()
    regions, effect = [], None
    for pattern, regs, eff in LISTEN:
        if re.search(pattern, t):
            regions += [r for r in regs if r not in regions]
            effect = effect or eff
    sides_heard = side_sequence(t)
    side = sides_heard[-1] if sides_heard else None
    for pattern, limb in LIMB:
        if re.search(pattern, t):
            sides = [side] if side else ["left", "right"]
            regions += [f"{limb}_{s}" for s in sides if f"{limb}_{s}" not in regions]
            effect = effect or "pain"
    return regions[:6], effect


class Budget:
    """Reserve the call cap at admission; settle elapsed time when the job closes."""
    def __init__(self, path, minutes=300, slots=2):
        self.path, self.minutes, self.slots = path, minutes, slots
        with closing(sqlite3.connect(path)) as db, db:
            db.executescript("""CREATE TABLE IF NOT EXISTS daily(day INTEGER PRIMARY KEY, minutes NUMERIC);
                                CREATE TABLE IF NOT EXISTS lease(room TEXT PRIMARY KEY, expires REAL);
                                CREATE TABLE IF NOT EXISTS booking(room TEXT PRIMARY KEY, day INTEGER, started REAL);""")

    @classmethod
    def configured(cls):
        return cls(os.environ.get("MUNDE_BUDGET_DB", "/tmp/munde-budget.db"),
                   int(os.getenv("MUNDE_DAILY_MINUTES", "300")), int(os.getenv("MUNDE_MAX_CALLS", "2")))

    def book(self, room, expires):
        now = time.time()
        day = int(now // 86400)
        with closing(sqlite3.connect(self.path, timeout=3)) as db, db:
            db.execute("BEGIN IMMEDIATE")
            db.execute("DELETE FROM lease WHERE expires<=?", (now,))
            db.execute("DELETE FROM booking WHERE room NOT IN (SELECT room FROM lease)")
            db.execute("INSERT OR IGNORE INTO daily VALUES(?,0)", (day,))
            used = db.execute("SELECT minutes FROM daily WHERE day=?", (day,)).fetchone()[0]
            if used + 10 > self.minutes or db.execute("SELECT count(*) FROM lease").fetchone()[0] >= self.slots:
                return False
            if not db.execute("INSERT OR IGNORE INTO lease VALUES(?,?)", (room, expires)).rowcount:
                return False
            db.execute("INSERT INTO booking VALUES(?,?,?)", (room, day, now))
            db.execute("UPDATE daily SET minutes=minutes+10 WHERE day=?", (day,))
            return True

    def release(self, room):
        with closing(sqlite3.connect(self.path, timeout=3)) as db, db:
            db.execute("BEGIN IMMEDIATE")
            row = db.execute("SELECT day, started FROM booking WHERE room=?", (room,)).fetchone()
            if row:
                elapsed = max(0, min(10, (time.time()-row[1])/60))
                db.execute("UPDATE daily SET minutes=max(0,minutes-10+?) WHERE day=?", (elapsed,row[0]))
                db.execute("DELETE FROM booking WHERE room=?", (room,))
            db.execute("DELETE FROM lease WHERE room=?", (room,))
