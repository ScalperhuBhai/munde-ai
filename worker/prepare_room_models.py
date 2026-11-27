"""Install pinned public speech assets for a CPU LiveKit worker."""
import hashlib
import shutil
import sys
import tarfile
import tempfile
import urllib.request
import zipfile
from pathlib import Path

target = Path(sys.argv[1])
target.mkdir(parents=True, exist_ok=True)
base = "https://huggingface.co/rhasspy/piper-voices/resolve/5ec43b186ef915a195d3ddbcfd9916e76c503c3f/"
assets = [
    ("en/en_GB/alan/medium/en_GB-alan-medium", "0a309668932205e762801f1efc2736cd4b0120329622adf62be09e56339d3330", "c0f0d124e5895c00e7c03b35dcc8287f319a6998a365b182deb5c8e752ee8c1e"),
    ("hi/hi_IN/rohan/medium/hi_IN-rohan-medium", "b65dc80fb34d9dcd1cf684cb297966a34983bbc93bb1696fe207f32b0b33a091", "07b9ae19bd0bac7fbbc99f7ee69c91245eb5470e926632c31fc0c50ba653c817"),
]

def fetch(url, dest, checksum=None):
    with urllib.request.urlopen(url, timeout=120) as source, dest.open("wb") as out:
        shutil.copyfileobj(source, out)
    with dest.open("rb") as data:
        if checksum and hashlib.file_digest(data,"sha256").hexdigest() != checksum:
            raise ValueError("Asset failed verification")

with tempfile.TemporaryDirectory() as tmp:
    archive = Path(tmp) / "model"
    fetch("https://ccoreilly.github.io/vosk-browser/models/vosk-model-small-en-us-0.15.tar.gz", archive, "f0b24bb92a48ca575b6a96500d6b543f0f079c573dfe85bbe16001fc0404e1d8")
    with tarfile.open(archive) as src:
        src.extractall(target, filter="data", members=(m for m in src if not Path(m.name).name.startswith("._")))
    fetch("https://alphacephei.com/vosk/models/vosk-model-small-hi-0.22.zip", archive, "7c50a10866889f0ac21d912c20537a055a597ed09fc1d3e5bcd798f9f0017e48")
    with zipfile.ZipFile(archive) as src:
        src.extractall(target)
for name, model_hash, config_hash in assets:
    for suffix, digest in [(".onnx", model_hash), (".onnx.json", config_hash)]:
        fetch(base + name + suffix, target / (Path(name).name + suffix), digest)
    fetch(base + name.rsplit("/", 1)[0] + "/MODEL_CARD", target / (Path(name).name + "-MODEL_CARD"))
