"""CPU-bounded speech adapters for Munde's LiveKit room. No audio is persisted."""
import asyncio
import json
import os
import threading
from functools import lru_cache
from pathlib import Path
from uuid import uuid4

import onnxruntime as ort
from livekit import rtc
from livekit.agents import stt, tts
from livekit.agents.types import DEFAULT_API_CONNECT_OPTIONS
from piper.config import PiperConfig
from piper.voice import PiperVoice
from vosk import KaldiRecognizer, Model, SetLogLevel

ROOT = Path(os.getenv("MUNDE_SPEECH_MODELS", "/opt/munde-ai/models/speech"))
MODEL = {"en": "vosk-model-small-en-us-0.15", "hi": "vosk-model-small-hi-0.22"}
VOICE = {"en": "en_GB-alan-medium", "hi": "hi_IN-rohan-medium"}
SetLogLevel(-1)
synthesis_lock = threading.Lock()


@lru_cache(maxsize=1)
def recognition_model(lang):
    return Model(str(ROOT / MODEL[lang]))


@lru_cache(maxsize=1)
def voice_model(lang):
    model = ROOT / (VOICE[lang] + ".onnx")
    options = ort.SessionOptions()
    options.intra_op_num_threads = options.inter_op_num_threads = 1
    options.enable_cpu_mem_arena = False
    session = ort.InferenceSession(str(model), sess_options=options, providers=["CPUExecutionProvider"])
    return PiperVoice(session, PiperConfig.from_dict(json.loads(Path(str(model) + ".json").read_text())))


class Recognition(stt.STT):
    def __init__(self, lang):
        super().__init__(capabilities=stt.STTCapabilities(streaming=True, interim_results=True, offline_recognize=False, manual_flush=True))
        self.lang = lang

    async def _recognize_impl(self, *args, **kwargs):
        raise NotImplementedError("This adapter accepts live microphone streams")

    def stream(self, *, language=None, conn_options=DEFAULT_API_CONNECT_OPTIONS):
        return RecognitionStream(stt=self, conn_options=conn_options, sample_rate=16000)


class RecognitionStream(stt.RecognizeStream):
    async def _run(self):
        lang = self._stt.lang
        recognizer = await asyncio.to_thread(lambda: KaldiRecognizer(recognition_model(lang), 16000))
        previous = ""
        buffer = bytearray()

        def decode(data, flush):
            final = bool(recognizer.AcceptWaveform(data)) if data else False
            if final:
                return json.loads(recognizer.Result()).get("text", ""), True
            if flush:
                text = json.loads(recognizer.FinalResult()).get("text", "")
                recognizer.Reset()
                return text, True
            return json.loads(recognizer.PartialResult()).get("partial", ""), False

        async for frame in self._input_ch:
            flush = not isinstance(frame, rtc.AudioFrame)
            if not flush:
                buffer.extend(frame.data.cast("B"))
                if len(buffer) < 3200:
                    continue
            text, final = await asyncio.to_thread(decode, bytes(buffer), flush)
            buffer.clear()
            if text and (final or text != previous):
                kind = stt.SpeechEventType.FINAL_TRANSCRIPT if final else stt.SpeechEventType.INTERIM_TRANSCRIPT
                self._event_ch.send_nowait(stt.SpeechEvent(type=kind, alternatives=[stt.SpeechData(language=lang, text=text)]))
            previous = "" if final else text


class Voice(tts.TTS):
    def __init__(self, lang):
        super().__init__(capabilities=tts.TTSCapabilities(streaming=False), sample_rate=22050, num_channels=1)
        self.lang = lang

    def synthesize(self, text, *, conn_options=DEFAULT_API_CONNECT_OPTIONS):
        return VoiceStream(tts=self, input_text=text, conn_options=conn_options)


class VoiceStream(tts.ChunkedStream):
    async def _run(self, output_emitter):
        def render():
            with synthesis_lock:
                return b"".join(chunk.audio_int16_bytes for chunk in voice_model(self._tts.lang).synthesize(self._input_text))

        pcm = await asyncio.to_thread(render)
        output_emitter.initialize(request_id=uuid4().hex, sample_rate=22050, num_channels=1, mime_type="audio/pcm", frame_size_ms=20)
        if pcm:
            output_emitter.push(pcm)


def speech(lang):
    code = "en" if lang == "en" else "hi"
    return Recognition(code), tts.StreamAdapter(tts=Voice(code)), None
