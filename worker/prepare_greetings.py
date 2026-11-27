"""Precompute Munde's standard spoken greetings once per deployment."""
import ast
import wave
from pathlib import Path
from room_speech import voice_model

root = Path(__file__).parent
tree = ast.parse((root / "worker.py").read_text())
greetings = next(ast.literal_eval(n.value) for n in tree.body if isinstance(n, ast.Assign) and getattr(n.targets[0], "id", "") == "GREET")
(root / "prompts").mkdir(exist_ok=True)
for language, text in greetings.items():
    voice = voice_model("en" if language == "en" else "hi")
    with wave.open(str(root / "prompts" / f"room-greeting-{language}.wav"), "wb") as output:
        voice.synthesize_wav(text, output)
