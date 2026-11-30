"""Serve the compiled studio and real demo API on loopback for the browser gate."""
import os
import sys
from pathlib import Path

from aiohttp import web

for key in ("DEEPSEEK_API_KEY", "SARVAM_API_KEY", "OPENAI_API_KEY"):
    os.environ.pop(key, None)
root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
from server.token_server import app

dist = root / "web/studio/dist"

async def index(request):
    return web.FileResponse(dist / "index.html")

app.router.add_get("/", index)
app.router.add_static("/", dist)
web.run_app(app, host="127.0.0.1", port=int(sys.argv[1]), access_log=None)
