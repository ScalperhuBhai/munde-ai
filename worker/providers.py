"""Speech and LLM providers for Munde. Sarvam for ears, voice and brain; DeepSeek as the brain's fallback."""
import os

from openai import AsyncOpenAI
from livekit.agents import llm
from livekit.plugins import openai, sarvam

TTS_MODEL = os.getenv("MUNDE_TTS_MODEL", "bulbul:v3")
SPEAKER = os.getenv("MUNDE_SPEAKER", "shubh")   # Default male voice.


LOCAL = os.getenv("MUNDE_ROOM_SPEECH") == "local"


def speech(lang):
    if LOCAL:
        from room_speech import speech as room_speech
        return room_speech(lang)
    mouth = sarvam.TTS(model=TTS_MODEL, speaker=SPEAKER, min_buffer_size=30,
                       target_language_code="en-IN" if lang == "en" else "hi-IN")
    ears = sarvam.STTRealtime(language="en-IN" if lang == "en" else "hi-IN", model="saaras:v4",
                              stream_type="fast", mode="transcribe", vad_min_silence_ms=240)
    return ears, mouth, mouth


def follow_language(tts, heard, chosen):
    """Speak back in the language the caller just used."""
    code = "en-IN" if heard.startswith("en") and chosen != "hinglish" else "hi-IN"
    try:
        tts.update_options(target_language_code=code)
    except Exception:
        pass


class _NoPrewarm(openai.LLM):
    async def _prewarm_impl(self):   # skip the model-catalogue request per room
        return


def brain():
    if LOCAL:
        client = AsyncOpenAI(base_url="https://api.deepseek.com", api_key=os.environ["DEEPSEEK_API_KEY"], max_retries=0, timeout=12)
        return _NoPrewarm(client=client, model=os.getenv("DEEPSEEK_MODEL", "deepseek-chat"), _strict_tool_schema=False,
                          extra_body={"max_tokens": 350, "thinking": {"type": "disabled"}}), [client]
    sarvam_client = AsyncOpenAI(base_url="https://api.sarvam.ai/v1", api_key=os.environ["SARVAM_API_KEY"],
                                max_retries=0, timeout=12)
    primary = _NoPrewarm(client=sarvam_client, model=os.getenv("MUNDE_LLM", "sarvam-105b-conversations"),
                         _strict_tool_schema=False, temperature=0.5, extra_body={"max_tokens": 320})
    models, clients = [primary], [sarvam_client]
    if os.getenv("DEEPSEEK_API_KEY"):
        ds_client = AsyncOpenAI(base_url="https://api.deepseek.com",
                                api_key=os.environ["DEEPSEEK_API_KEY"], max_retries=0, timeout=15)
        models.append(_NoPrewarm(client=ds_client, model=os.getenv("DEEPSEEK_MODEL", "deepseek-chat"),
                                 _strict_tool_schema=False, extra_body={"max_tokens": 320, "thinking": {"type": "disabled"}}))
        clients.append(ds_client)
    return (llm.FallbackAdapter(models) if len(models) > 1 else primary), clients
