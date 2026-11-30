"""Named-disease library for the keyless demo (English, Hindi, Hinglish).

Local and deterministic: no network, no model, no stored text. Each row in
diseases.json names one condition, its body region and effect, and the catalog
pictures for possible cause, measure, care and avoid cards. Danger signs in
shared/triage.py are always checked before this library is consulted.
"""
import json
import re
import unicodedata
from functools import lru_cache
from pathlib import Path

CARE = ("self", "doctor", "urgent", "emergency")
MENTAL = {"depression", "anxiety"}


def fold(text):
    """Casefold and drop nukta/chandrabindu differences so ज़/ज and आँ/आं spell the same."""
    text = unicodedata.normalize("NFKC", text).casefold()
    text = unicodedata.normalize("NFD", text).replace("़", "").replace("ँ", "ं")
    return unicodedata.normalize("NFC", re.sub(r"[’'`]", "", text))


@lru_cache(maxsize=1)
def table():
    rows = json.loads(Path(__file__).with_name("diseases.json").read_text(encoding="utf-8"))
    patterns = []
    for row in rows:
        # Typed demo text is matched on reviewed names only. The live voice path's
        # misheard-speech guesses ("heard") would cause false positives here.
        names = sorted({fold(a) for a in row["aliases"] + [row["en"].split(" (")[0]]}, key=len, reverse=True)
        # Typed English plurals count for longer names ("migraines"), never for short ones ("hiv" vs "hives").
        body = "|".join(re.escape(n).replace(r"\ ", r"[\s-]*") + ("(?:e?s)?" if re.fullmatch(r"[a-z]{4,}(?: [a-z]+)*", n) else "")
                        for n in names)
        # Word edges that also respect Devanagari vowel signs after a match.
        patterns.append((row, re.compile(r"(?<![\wऀ-ॿ])(?:" + body + r")(?![\wऀ-ॿ])")))
    return rows, patterns


def rows():
    return table()[0]


def by_id(key):
    return next((row for row in rows() if row["id"] == key), None)


def find(text, limit=2):
    """Diseases named in text, in the order spoken. A longer name wins over one inside it (gallstones over stones)."""
    folded = fold(text)
    hits = []
    for row, pattern in table()[1]:
        for m in pattern.finditer(folded):
            hits.append((m.start(), m.end(), row))
    hits = [h for h in hits if not any(o[0] <= h[0] and h[1] <= o[1] and (o[1] - o[0]) > (h[1] - h[0]) for o in hits)]
    hits.sort(key=lambda h: (h[0], -(h[1] - h[0])))
    result, seen = [], set()
    for _, _, row in hits:
        if row["id"] not in seen:
            seen.add(row["id"])
            result.append(row)
    return result[:limit]


def emergency(text):
    """True when the caller names a condition that is itself an emergency (heart attack, snake bite, meningitis…)."""
    return any(d["care"] == "emergency" for d in find(text, limit=4))


def pictures(disease):
    return [*disease["cause"], *disease["measure"], *disease["do"], *disease["avoid"]]
