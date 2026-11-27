"""Fetch pinned recognition models for the browser. Run at build time."""
import hashlib
from pathlib import Path
import shutil
import sys
import tarfile
import tempfile
import urllib.request
import zipfile

dest = Path(sys.argv[1])
dest.mkdir(exist_ok=True, parents=True)

def download(url, expected, output):
    with urllib.request.urlopen(url, timeout=100) as src, output.open('wb') as sink:
        shutil.copyfileobj(src, sink)
    if hashlib.sha256(output.read_bytes()).hexdigest() != expected:
        raise RuntimeError(f'Model checksum mismatch for {url}')

with tempfile.TemporaryDirectory() as tmp:
    work = Path(tmp)
    download('https://ccoreilly.github.io/vosk-browser/models/vosk-model-small-en-us-0.15.tar.gz',
             'f0b24bb92a48ca575b6a96500d6b543f0f079c573dfe85bbe16001fc0404e1d8', work/'en.model')
    shutil.copyfile(work/'en.model', dest/'english.model')
    download('https://alphacephei.com/vosk/models/vosk-model-small-hi-0.22.zip',
             '7c50a10866889f0ac21d912c20537a055a597ed09fc1d3e5bcd798f9f0017e48', work/'hi.zip')
    with zipfile.ZipFile(work/'hi.zip') as archive:
        archive.extractall(work)
    with tarfile.open(dest/'hindi.model','w:gz') as archive:
        archive.add(work/'vosk-model-small-hi-0.22',arcname='vosk-model-small-hi-0.22')
