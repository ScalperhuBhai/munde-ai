"""Local competition API. Voice admission stores timestamps and counts only."""
import hashlib
import hmac
import json
import os
import secrets
import sqlite3
import asyncio
import time
import uuid
from contextlib import closing

from aiohttp import web
from .demo_engine import reply
from .browser_turn import routes as browser_routes
from . import openai_live

URL = os.getenv("MUNDE_BROWSER_RTC", "ws://localhost:7880")
KEY = os.getenv("LIVEKIT_API_KEY", "devkey")
SECRET = os.getenv("LIVEKIT_API_SECRET", "secret")  # Public LiveKit dev mode only.
DB = os.getenv("MUNDE_ADMIT_DB", "/tmp/munde-admit.db")
ORIGINS = {"http://localhost:8080", "http://127.0.0.1:8080"}
DAILY_SECONDS = 60 * int(os.getenv("MUNDE_DAILY_MINUTES", "300"))
PER_HOUR = int(os.getenv("MUNDE_PER_IP_HOUR", "60"))
CALL_S = 600


def sign(value):
    return hmac.new(SECRET.encode(), value.encode(), hashlib.sha256).hexdigest()


def db():
    c = sqlite3.connect(DB, timeout=3)
    c.executescript("""CREATE TABLE IF NOT EXISTS calls(client TEXT, room TEXT, at REAL, ends REAL);
                       CREATE TABLE IF NOT EXISTS used(token TEXT PRIMARY KEY, at REAL);
                       CREATE TABLE IF NOT EXISTS alerts(day INTEGER PRIMARY KEY);""")
    return c


def client_of(req):
    ip = req.headers.get("X-Real-IP") or req.remote or "?"
    return sign("client:" + ip)[:32]


def cors(req, resp):
    o = req.headers.get("Origin")
    if o in ORIGINS:
        resp.headers["Access-Control-Allow-Origin"] = o
        resp.headers["Vary"] = "Origin"
    resp.headers["Cache-Control"] = "no-store"
    return resp


async def challenge(req):
    exp = int(time.time() * 1000) + 90_000
    part = f"{exp}.{secrets.token_hex(16)}"
    return cors(req, web.json_response({"token": part + "." + sign(part + "|" + client_of(req)), "difficulty": "000"}))


def proof_ok(req, token, solution):
    try:
        exp, nonce, mac = token.split(".")
        if int(exp) < time.time() * 1000 or not solution.isdigit() or len(solution) > 10:
            return False
        if not hmac.compare_digest(mac, sign(f"{exp}.{nonce}|{client_of(req)}")):
            return False
        return hashlib.sha256(f"{token}:{solution}".encode()).hexdigest().startswith("000")
    except (ValueError, AttributeError):
        return False


async def voice_available():
    key = "DEEPSEEK_API_KEY" if os.getenv("MUNDE_ROOM_SPEECH") == "local" else "SARVAM_API_KEY"
    if not os.getenv(key, "").strip():
        return False
    try:
        _, writer = await asyncio.wait_for(asyncio.open_connection("livekit", 7880), timeout=1)
        writer.close()
        await writer.wait_closed()
        return True
    except (OSError, asyncio.TimeoutError):
        return False


async def demo(req):
    try:
        data = await req.json()
        text, lang = data["text"], data.get("lang", "en")
        topic = data.get("topic")
        if topic is not None and not isinstance(topic, str):
            raise ValueError
        if not isinstance(text, str) or not 1 <= len(text.strip()) <= 400 or lang not in ("en", "hi", "hinglish"):
            raise ValueError
    except (ValueError, TypeError, KeyError, AttributeError):
        return web.json_response({"error": "Enter a health concern of up to 400 characters."}, status=400)
    return cors(req, web.json_response(reply(text.strip(), lang, topic)))


async def token(req):
    if not await voice_available():
        return web.json_response({"error": "Voice mode is offline."}, status=503)
    from livekit import api
    if req.headers.get("Origin") not in ORIGINS:
        return web.json_response({"error": "origin"}, status=403)
    try:
        body = await req.json()
        lang, tok, sol = body["lang"], str(body["token"]), str(body.get("solution", ""))
        if lang not in ("hi", "en", "hinglish"):
            raise ValueError("invalid language")
    except Exception:
        return cors(req, web.json_response({"error": "Invalid request"}, status=400))
    if not proof_ok(req, tok, sol):
        return cors(req, web.json_response({"error": "Check failed. Try again."}, status=403))
    now, client = time.time(), client_of(req)
    with closing(db()) as c, c:
        c.execute("BEGIN IMMEDIATE")
        c.execute("DELETE FROM used WHERE at < ?", (now - 100,))
        c.execute("DELETE FROM calls WHERE at < ?", (now - 2 * 86400,))
        if not c.execute("INSERT OR IGNORE INTO used VALUES(?,?)", (hashlib.sha256(tok.encode()).hexdigest(), now)).rowcount:
            return cors(req, web.json_response({"error": "Check already used"}, status=403))
        today = int(now // 86400) * 86400
        if resting(c, today):
            return cors(req, web.json_response({"error": "Munde is resting, try later."}, status=429))
        limit = PER_HOUR
        if c.execute("SELECT count(*) FROM calls WHERE client=? AND at >= ?", (client, now - 3600)).fetchone()[0] >= limit:
            return cors(req, web.json_response({"error": "Call limit reached for now. Try again in an hour."}, status=429))
        room = "munde-" + str(uuid.uuid4())
        deadline = int((now + CALL_S) * 1000)
        c.execute("INSERT INTO calls VALUES(?,?,?,?)", (client, room, now, now + CALL_S))
    meta = json.dumps({"room": room, "lang": lang, "deadline": deadline, "mac": sign(f"{room}|{lang}|{deadline}")})
    jwt = (api.AccessToken(KEY, SECRET).with_identity("guest-" + uuid.uuid4().hex[:12]).with_ttl(__import__("datetime").timedelta(seconds=CALL_S))
           .with_grants(api.VideoGrants(room_join=True, room=room, can_publish=True, can_publish_data=True, can_subscribe=True,
                                        can_publish_sources=["microphone"]))
           .with_room_config(api.RoomConfiguration(max_participants=2, empty_timeout=30, departure_timeout=10,
                                                   agents=[api.RoomAgentDispatch(agent_name="munde", metadata=meta)])))
    return cors(req, web.json_response({"url": URL, "room":room, "token": jwt.to_jwt(), "deadline": deadline}))


async def done(req):
    """Return unused reserved voice minutes when the browser ends a call."""
    try:
        room = (await req.json())["room"]
    except Exception:
        return web.json_response({}, status=400)
    with closing(db()) as c, c:
        c.execute("UPDATE calls SET ends=min(ends,?) WHERE room=? AND client=?", (time.time(), str(room)[:60], client_of(req)))
    return cors(req, web.json_response({"ok": True}))


async def options(req):
    r = cors(req, web.Response(status=204))
    r.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    r.headers["Access-Control-Allow-Headers"] = "Content-Type"
    return r


def resting(c, today):
    used = c.execute("SELECT coalesce(sum(max(0,min(ends-at,600))),0) FROM calls WHERE at>=?", (today,)).fetchone()[0]
    return used + CALL_S > DAILY_SECONDS


async def health(req):
    if not await voice_available():
        mode = "browser" if os.getenv("DEEPSEEK_API_KEY") else "demo"
        return cors(req, web.json_response({"ok": True, "mode": mode, "openai": openai_live.status()}))
    with closing(db()) as c:
        return cors(req, web.json_response({"ok":True,"mode":"voice","resting":resting(c, int(time.time()//86400)*86400),
                                            "openai": openai_live.status()}))


app = web.Application(client_max_size=4096)
app.add_routes([web.post("/api/demo", demo), web.get("/api/challenge", challenge), web.post("/api/token", token),
                web.post("/api/done", done), web.options("/api/{x}", options),
                web.get("/api/health", health)])

openai_live.routes(app, "/api", proof_ok, db, client_of, cors, ORIGINS, PER_HOUR)

if os.getenv("DEEPSEEK_API_KEY"):
    browser_routes(app,"/api",proof_ok,db,client_of,cors,DAILY_SECONDS // 15,PER_HOUR * 12)

if __name__ == "__main__":
    os.makedirs(os.path.dirname(DB), exist_ok=True)
    web.run_app(app, host=os.getenv("MUNDE_BIND","127.0.0.1"), port=int(os.getenv("MUNDE_TOKEN_PORT", "8000")), access_log=None)
