"""Local multilingual catalog lookup. No network, inference or patient history."""
import json
import re
import unicodedata
from functools import lru_cache
from pathlib import Path

from worker.policy import listen_regions
from shared.triage import bp_reading

@lru_cache(maxsize=1)
def entries():
    path=Path(__file__).resolve().parents[1]/"web/studio/src/lib/catalog.json"
    return {item["id"]:item for item in json.loads(path.read_text()) if item["reviewed"]}

# Ordered hints keep the prompt short. The model still triages the complete concern.
TOPICS = [
    (r"acidi|acid|reflux|heartburn|sour taste|खट्ट|जलन|एसिड|khatta|jalan","stomach","acid",
     "food.light_meal food.banana food.curd drink.water food.chilli avoid.fried act.sit_upright act.lie_after_meal"),
    (r"stomach|tummy|belly|abdom|पेट|\bpet\b|\bpait\b|samos|समोस","stomach","pain",
     "act.rest obj.hot_water_bag drink.water food.light_meal avoid.fried"),
    (r"headache|head ache|head.{0,10}hurt|pain in (?:my )?head|head pain|migraine|sir|sar dard|सिर|माइग्रेन","head","pain",
     "drink.water act.rest avoid.late_screen obj.pillow food.light_meal act.sleep"),
    (r"fever|temperature|bukha|बुखार|तापमान|बुख़ार","whole_body","fever",
     "obj.thermometer drink.water act.rest obj.notebook food.khichdi food.light_meal avoid.alcohol avoid.fried"),
    (r"blood pressure|\bbp\b|बी\s*पी|प्रेशर|रक्तचाप","heart","pressure",
     "obj.bp_cuff act.sit_upright act.rest avoid.salt obj.notebook act.track obj.doctor food.palak food.dal drink.water avoid.pickle"),
    (r"knee|ghutn|घुटन","knee_left","pain",
     "obj.ice_pack act.rest obj.pillow act.leg_raise obj.doctor"),
    (r"calf|pindli|पिंडली|leg pain|pair.{0,12}dard|पैर.{0,12}दर्द","calf_left","spasm",
     "act.leg_raise obj.pillow act.rest obj.doctor"),
    (r"back pain|lower back|back.{0,12}hurt|kamar|peeth|कमर|पीठ","back","pain",
     "obj.hot_water_bag act.walk act.stretch act.sit_upright obj.chair"),
    (r"cough|throat|khans|khaans|gala|खाँसी|खांसी|गला|गले","throat","inflammation",
     "drink.warm_water drink.water act.rest avoid.cigarette obj.tissue"),
    (r"diarr|loose (?:stools?|motions?)|dehydrat|दस्त|पानी की कमी|dast","intestines","dehydration",
     "drink.ors drink.water obj.water_bottle food.khichdi food.banana obj.doctor avoid.cola"),
    (r"blood sugar|sugar|glucose|shugar|शुगर|ग्लूको|मधुमेह","arteries","sugar",
     "obj.glucometer act.track obj.notebook obj.doctor avoid.sweets avoid.cola"),
    (r"sleep|insomnia|नींद|सोने|neend|nind|raat ko","brain","sleep",
     "act.sleep avoid.late_screen avoid.coffee obj.pillow act.read"),
    (r"stress|anxi|tension|चिंता|चिन्ता|तनाव|chinta|tanaav","brain","stress",
     "act.deep_breathing act.walk act.rest act.yoga"),
]
# Only open-ended questions request an extra beat. "How do I avoid dehydration?"
# names a condition and must not be mistaken for a request to restrict a drink.
OPEN_AVOID = re.compile(
    r"\b(?:what|which|anything|something|things?|foods?|drinks?)\s+(?:(?:food|foods|drink|drinks|things|items)\s+)?"
    r"(?:(?:should|must|do|to|ought|need|i|we)\s+)*(?:avoid|stay away from|steer clear of)\b"
    r"|\b(?:kya|kin|kis|kaun|kons[ai])\s+(?:[^?.!।]{0,36}?\s+)?(?:avoid|bach(?:u|oo|n)|parhe[zj])"
    r"|(?:क्या|किन|किस|कौन)[^?.!।]{0,42}?(?:से\s*बच|परहेज़?|अवॉइड|अवाइड|avoid|नहीं\s*खा)",
    re.I,
)

# Each reviewed sentence and picture are one unit, including when no model
# avoidance beat arrives. Use general advice, not a personalized restriction.
AVOID_LINES = {
    "avoid.fried": ("For now, try to avoid fried food.", "फ़िलहाल तला खाना खाने से बचें।"),
    "avoid.pickle": ("Try to limit salty pickle.", "ज़्यादा नमक वाला अचार कम लें।"),
    "avoid.cola": ("Try to avoid cola for now.", "फ़िलहाल कोला पीने से बचें।"),
    "avoid.sweets": ("Try to limit sweets.", "मिठाई कम लें।"),
    "avoid.late_screen": ("Try to avoid late-night screen time.", "रात में देर तक स्क्रीन देखने से बचें।"),
    "avoid.cigarette": ("Try to avoid cigarette smoke.", "सिगरेट के धुएँ से बचें।"),
    "avoid.tobacco": ("As a general precaution, avoid chewing tobacco.", "सामान्य सावधानी के तौर पर तंबाकू चबाने से बचें।"),
    # Disease library. Salt and alcohol stay out so the reviewed BP and fever answers keep their lines.
    "avoid.coffee": ("Try to limit coffee and strong tea.", "कॉफ़ी और कड़क चाय कम लें।"),
    "avoid.fast_food": ("For now, try to avoid outside fast food.", "फ़िलहाल बाहर का फ़ास्ट फ़ूड खाने से बचें।"),
    "avoid.processed_meat": ("Try to limit processed meat.", "प्रोसेस्ड मीट कम लें।"),
    "avoid.heavy_lifting": ("For now, avoid lifting heavy things.", "फ़िलहाल भारी चीज़ें उठाने से बचें।"),
    "avoid.shared_towel": ("Avoid sharing towels with others.", "दूसरों के साथ तौलिया साझा करने से बचें।"),
}

def topics(text):
    return [(region,effect,ids.split()) for pattern,region,effect,ids in TOPICS if re.search(pattern,text,re.I)]

def regions_for(text):
    heard,_=listen_regions(text)
    result=[]
    for region,effect,_ in topics(text):
        if region.endswith("_left"):
            region=next((r for r in heard if r.startswith(region.rsplit("_",1)[0]+"_")),region)
        result.append((region,effect))
    return result

@lru_cache(maxsize=1)
def tag_patterns():
    result={}
    for key,entry in entries().items():
        tags=sorted({re.escape(t.casefold()) for t in entry["tags_en"]+entry["tags_hi"] if len(t)>=3},key=len,reverse=True)
        result[key]=re.compile(r"(?<!\w)(?:"+"|".join(tags)+r")(?!\w)")
    return result

def candidates(text):
    catalog=entries()
    normalized=unicodedata.normalize("NFKC",text).casefold()
    ids=[]
    for _,_,picks in topics(normalized):
        ids.extend(picks)
    if OPEN_AVOID.search(normalized) and not any(key in AVOID_LINES for key in ids):
        ids.append("avoid.tobacco")
    ids.extend(key for key,pattern in tag_patterns().items() if pattern.search(normalized))
    ids.extend(["obj.doctor","obj.hospital","act.rest"])
    return {i:catalog[i] for i in list(dict.fromkeys(ids))[:40] if i in catalog}

def readings_for(text):
    result={}
    if bp:=bp_reading(text):
        result["bp"]=bp
    for key,pattern in (("temperature",r"(?:temp(?:erature)?|fever|तापमान|बुखार)\D{0,16}(\d{2,3}(?:\.\d+)?)(?:\s*°?\s*([cCfF])\b)?"),
                        ("sugar",r"(?:sugar|glucose|शुगर|ग्लूकोज़)\D{0,16}(\d{2,3})")):
        if match:=re.search(pattern,text,re.I):
            result[key]=match[1]+(" °"+match[2].upper() if key=="temperature" and match[2] else "")
    return result
