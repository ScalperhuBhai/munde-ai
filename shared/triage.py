"""Fast affirmative danger signs. The live worker also checks the complete turn with its model."""
import re

CHEST = r"(?:chest|seene?|seena|chaati|छाती|सीन[ेा]|चेस्ट)"
PAIN = r"(?:pain|hurts?|pressure|tightness|dard|dabav|दर्द|दबाव|जकड़न|पेन)"
DANGER = re.compile(
    rf"{CHEST}.{{0,24}}?{PAIN}|{PAIN}.{{0,20}}?{CHEST}"
    r"|(?:cannot|can't|can’t|struggling to) breathe|short(?:ness)? of breath|breath(?:ing trouble|less)"
    r"|(?:सांस|साँस|saans).{0,20}(?:phool|फूल|दिक्कत|तकलीफ|नहीं आ)"
    r"|face droop|slurred speech|one.sided weakness|चेहरा.{0,12}टेढ़ा"
    r"|faint(?:ed|ing)|passed out|बेहोश|heavy bleeding|bleeding heavily|बहुत खून"
    r"|kill myself|end my life|suicid(?:al|e)|आत्महत्या|खुदकुशी"
    r"|(?:pregnan\w*|गर्भवती).{0,30}(?:bleeding|खून)", re.I)
# Common alternate descriptions in English, Hindi and romanised Hindi.
URGENT = re.compile(
    r"speech.{0,10}slurred|face.{0,12}droop|stroke|चेहरे.{0,16}लटक|बोली.{0,14}लड़खड़ा|बोलने में (?:दिक्कत|परेशानी)|"
    r"(?:one side|one arm|one leg|एक तरफ|एक हाथ).{0,25}(?:weak|numb|कमजोर|सुन्न)|"
    r"(?:weakness|numbness).{0,22}one side|(?:hard|difficult|unable) to breathe|trouble breathing|difficulty (?:in )?breathing|can.t catch my breath|"
    r"(?:saans|sans|सांस|साँस).{0,22}(?:nahi|nahin|तकलीफ|मुश्किल)|"
    r"बेहोशी|behosh|behos|bleeding (?:a lot|won.t stop)|खून.{0,16}नहीं रुक|(?:bahut|zyada).{0,8}khoon|"
    r"want to die|hurt myself|self[- ]harm|खुद को.{0,12}(?:मार|नुकसान)|मरना चाह|marna chaht|jaan dena|"
    r"(?:pregnan\w*|गर्भावस्था|गर्भवती|pregnancy).{0,55}(?:severe (?:abdominal |stomach |belly )?pain|तेज दर्द|तेज़ दर्द|khoon|bleed|खून|no movement|not moving)|"
    r"(?:bleed\w*|खून).{0,35}(?:pregnan\w*|गर्भवती)|pregnancy emergency|"
    r"seizure|दौरा पड़|worst.{0,20}headache|अचानक.{0,10}तेज सिरदर्द|"
    r"vomit\w*.{0,10}blood|blood in (?:my )?stool|stiff neck.{0,30}fever|fever.{0,30}stiff neck|"
    r"(?:pain|दर्द).{0,12}(?:spread|radiat|फैल).{0,20}(?:arm|jaw|बाँह|जबड़)|"
    r"blood in (?:my )?vomit|(?:fever.{0,30}confus|confus.{0,30}fever)|"
    r"(?:tongue|throat|lips?).{0,16}(?:swell|swollen)|(?:swollen|swelling).{0,10}(?:tongue|throat|lips?)|"
    r"bleeding (?:very )?badly|mujhe.{0,10}marna hai|khud ko.{0,15}(?:maar|marna)|"
    r"poisoning|(?:chest|seene|छाती|सीने).{0,12}(?:ache|heavin|दबाव)|सीने में जलन के साथ दर्द", re.I)
NEGATIVE = re.compile(r"(?:\bno\b|\bwithout\b|\bdeny\b|\bdenies\b|\bnot (?:having|experiencing)\b)\s*(?:any\s+)?$",re.I)
DENIED_AFTER = re.compile(r"^\s*(?:bilkul\s+|बिल्कुल\s+)?(?:nahi\w*|nahin|नहीं|नही|मतलब नहीं)",re.I)
EMERGENCY = {
    "en": "Call 112 now or go to the nearest hospital immediately.",
    "hi": "अभी 112 पर कॉल कीजिए या तुरंत अस्पताल जाइए।",
    "hinglish": "अभी 112 पर कॉल कीजिए या तुरंत हॉस्पिटल जाइए।",
}


def danger(text):
    for m in (*DANGER.finditer(text), *URGENT.finditer(text)):
        before = text[max(0, m.start()-32):m.start()]
        if NEGATIVE.search(before) or DENIED_AFTER.match(text[m.end():]):
            continue
        return True
    return False


def bp_reading(text):
    text = re.sub(r"एक\s*सौ\s*साठ|one (?:hundred (?:and )?)?sixty", "160", text, flags=re.I)
    match = re.search(r"(?:\bb\.?\s*p\.?\b|blood pressure|ब्लड प्रेशर|बी\s*पी)[^\d।.!?]{0,22}(\d{2,3})(?:\s*/\s*(\d{2,3}))?", text, re.I)
    if match:
        return "/".join(str(int(x)) for x in match.groups() if x)
    return None

def pressure_plan(reading, calf, lang):
    english = lang == "en"
    side = "right" if calf == "calf_right" else "left"
    side_hi = "दाहिनी" if side == "right" else "बाईं"
    labels = (["Rest five minutes, recheck", "Less salt", "Raise the leg", "See a doctor"] if english else
              ["पाँच मिनट बैठकर बीपी नापें", "नमक कम करें", "पैर ऊँचा रखें", "डॉक्टर से मिलें"])
    steps = [dict(icon=icon, label=label) for icon, label in zip(["bp_cuff", "salt", "leg_raise", "doctor"], labels)]
    scene = dict(type="scene", regions=["heart", "arteries", calf], focus="whole_body", effect="pressure",
                 bp=reading, intensity=.75, cause=dict(effect="spasm", label="Possible muscle strain" if english else "मांसपेशी में संभव खिंचाव"), steps=steps)
    speech = (f"Your BP is {reading}, and the calf pain could be muscle strain. Sit quietly for five minutes and recheck with your arm supported, use less salt, raise the leg and see a doctor if the pressure stays high. Do you have chest pain or shortness of breath?"
              if english else f"बीपी {reading} है और पिंडली में खिंचाव हो सकता है। पाँच मिनट बैठकर हाथ टिकाकर बीपी फिर नापें, नमक कम करें, पैर ऊँचा रखें और बीपी ऊँचा रहे तो डॉक्टर से मिलें। सीने में दर्द या साँस फूलना तो नहीं?")
    note = dict(complaint=f"{side} calf pain" if english else f"{side_hi} पिंडली में दर्द", readings={"bp":reading},
                regions=[calf], steps=labels, effect="pressure")
    return scene, note, speech

# Only chosen after the model classifies the complete statement as routine.
# Each opening supplies health information while the personalised continuation is synthesised.
OPENINGS = {
    "fever": {"en":"A thermometer can help you track a fever.", "hi":"थर्मामीटर से बुखार का सही अंदाज़ा मिलता है।"},
    "headache": {"en":"Missing meals or losing fluids can contribute to a headache.", "hi":"पानी कम पीने या खाना छूटने से सिरदर्द हो सकता है।"},
    "knee": {"en":"Stairs can put extra strain on a sore knee.", "hi":"सीढ़ियाँ चढ़ने से घुटने पर ज़्यादा ज़ोर पड़ सकता है।"},
    "bp_calf": {"en":"Muscle strain is one possible cause of calf pain.", "hi":"पिंडली के दर्द की एक वजह मांसपेशी का खिंचाव हो सकती है।"},
}

DOSE = re.compile(
    r"(?:\d+(?:\.\d+)?|one|two|half|एक|दो|आधी)\s*(?:mg\b(?!\s*/)|mcg\b|milligrams?\b|micrograms?\b|"
    r"tablets?\b|capsules?\b|मिलीग्राम|मिलिग्राम|गोली|गोलियां|गोलियाँ|कैप्सूल)", re.I)


def safe_speech(text, lang):
    if not DOSE.search(text):
        return text
    return ("Ask your clinician or pharmacist about your prescription." if lang == "en" else
            "अपनी दवा के बारे में डॉक्टर या फ़ार्मासिस्ट से पूछिए।")
