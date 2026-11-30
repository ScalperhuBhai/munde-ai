"""Live realtime voice ("Nira").

With no key on this machine, calls go through Munde's own server (MUNDE_CLOUD_VOICE, default
https://vixitai.com/munde-ai/api). That server holds the OpenAI key and creates the call session; this
server only relays the browser's WebRTC offer and returns the answer, so no key ever ships in the repo,
the image or the browser. Audio flows browser <-> OpenAI directly. Set MUNDE_CLOUD_VOICE=off to disable.
With your own OPENAI_API_KEY the call is created locally instead.

Without a key every route answers with clean JSON ("key not set") and no
network call is made; the keyless demo voice keeps working. With a key the
server admits short WebRTC calls under per-call, daily and concurrency caps and
stores only lease timestamps in a local sqlite file (no audio, no transcripts).
Care questions the voice model delegates back are answered by the same keyless
demo engine, so danger signs still lead to 112 first.
"""
import asyncio
import hashlib
import json
import os
import re
import sqlite3
import time
import uuid
from contextlib import closing
from urllib.parse import quote

import aiohttp
from aiohttp import web

API = "https://api.openai.com/v1/live/sessions"
SIDEBAND = "wss://api.openai.com/v1/live/sessions/"
LANGUAGES = {"en": "English", "hi": "Hindi", "hinglish": "Hinglish"}
SERVER_EVENTS = ["session.started", "session.closed", "session.input_transcript.delta",
                 "session.output_transcript.delta", "session.delegation.created", "error"]
KEY_NOT_SET = "OpenAI voice: key not set — using the free demo voice."
CLOUD_DEFAULT = "https://vixitai.com/munde-ai/api"
CLOUD_ORIGIN = "https://vixitai.com"


def key():
    return os.getenv("OPENAI_API_KEY", "").strip()


def cloud():
    """Munde's own voice server, or "" when turned off. Used only when this machine has no key."""
    value = os.getenv("MUNDE_CLOUD_VOICE", CLOUD_DEFAULT).strip()
    if value.lower() in ("", "off", "0", "false", "no", "none") or not value.startswith("https://"):
        return ""
    return value.rstrip("/")


def available():
    return bool(key() or cloud())


def status():
    if key():
        return {"available": True, "provider": "openai"}
    if cloud():
        return {"available": True, "provider": "openai", "via": "cloud",
                "message": "Live voice through Munde's own server — no key needed on this machine."}
    return {"available": False, "reason": "key_not_set", "message": KEY_NOT_SET}


def solve(token, difficulty):
    """The same small proof of work the website's browser solves (difficulty "000" is ~4k hashes)."""
    if not isinstance(difficulty, str) or not re.fullmatch(r"0{1,5}", difficulty):
        raise ValueError()
    for n in range(10_000_000):
        if hashlib.sha256(f"{token}:{n}".encode()).hexdigest().startswith(difficulty):
            return str(n)
    raise ValueError()


async def cloud_call(path, payload=None):
    """POST to Munde's voice server (GET when payload is None). Returns (status, json)."""
    timeout = aiohttp.ClientTimeout(total=20)
    headers = {"Origin": CLOUD_ORIGIN, "User-Agent": "munde-ai-docker"}
    async with aiohttp.ClientSession(timeout=timeout, headers=headers) as session:
        if payload is None:
            async with session.get(cloud() + path) as response:
                return response.status, await response.json(content_type=None)
        async with session.post(cloud() + path, json=payload) as response:
            return response.status, await response.json(content_type=None)


async def cloud_start(lang, sdp):
    code, challenge = await cloud_call("/challenge")
    if code != 200:
        return 503, {"error": "Munde live voice is unavailable right now."}
    token = challenge["token"]
    solution = await asyncio.get_running_loop().run_in_executor(None, solve, token, challenge.get("difficulty", "000"))
    code, result = await cloud_call("/openai-live", {"lang": lang, "sdp": sdp, "token": token, "solution": solution})
    if code in (200, 201) and isinstance(result.get("sdp"), str) and result["sdp"].startswith("v=0") \
            and isinstance(result.get("room"), str) and re.fullmatch(r"openai-[0-9a-f]{32}", result["room"]):
        return 201, {"sdp": result["sdp"], "room": result["room"], "deadline": int(result.get("deadline", 0))}
    if code in (429, 503):
        return 503, {"error": "Munde live voice is busy or has reached today's limit."}
    return 503, {"error": "Munde live voice is unavailable right now."}


def _int(name, default, low, high):
    try:
        return max(low, min(high, int(os.getenv(name, str(default)))))
    except ValueError:
        return default


def limits():
    """Per-call seconds, daily seconds and simultaneous calls, clamped to safe ranges."""
    return (_int("MUNDE_OPENAI_LIVE_CALL_SECONDS", 120, 30, 300),
            _int("MUNDE_OPENAI_LIVE_DAILY_MINUTES", 12, 0, 60) * 60,
            _int("MUNDE_OPENAI_LIVE_MAX_OPEN", 2, 1, 5))


def session_config(lang):
    voice = "nira" if lang in ("hi", "hinglish") else "gleam"
    instructions = (
        f"You are Munde, a voice health information companion. Speak in {LANGUAGES[lang]}. "
        "Speak warmly and candidly, with a light, conversational rhythm. "
        "For distress or urgent concerns, speak calmly and directly. "
        "When referring to yourself in Hindi, use feminine forms where appropriate. "
        "For Hindi or Hinglish, accept natural switching between Hindi and English and mirror the caller. "
        "Listen through pauses and stop when interrupted. Keep responses brief. Correct your understanding "
        "when the caller corrects you. Confirm uncertain words, numbers, negations and body side. "
        "Delegate symptoms, triage, medical questions, corrections and follow-up answers to the application. "
        "Listen quietly while a care check runs. When its result arrives, speak the guidance once. "
        "Skip hold announcements. Do not improvise medical advice. "
        "Never diagnose, prescribe, give doses or suggest an on-screen illustration proves a cause. "
        "For present chest pain, breathing difficulty, stroke signs, severe bleeding, fainting, immediate danger "
        "or pregnancy emergencies, direct the caller to call 112 or go to the nearest hospital immediately "
        "and delegate urgently. Ask one short follow-up at a time. Never claim to have examined the caller."
    )
    return {"model": os.getenv("MUNDE_OPENAI_LIVE_MODEL", "gpt-live-1.1"), "instructions": instructions,
            "store": False, "audio": {"output": {"voice": voice}},
            "delegation": {"type": "client"}, "wake_policy": {"type": "speech"}, "idle_timeout_s": 10,
            "client": {"data_channel": {"allowed_client_events": ["session.close", "session.commentary.append"],
                                        "allowed_server_events": [{"type": event} for event in SERVER_EVENTS]}}}


def tables(c):
    c.execute("""CREATE TABLE IF NOT EXISTS openai_live_leases(
      room TEXT PRIMARY KEY, client TEXT NOT NULL, issued REAL NOT NULL, due REAL NOT NULL,
      seconds INTEGER NOT NULL, remote TEXT, closed INTEGER NOT NULL DEFAULT 0,
      next_try REAL NOT NULL DEFAULT 0)""")


def reserve(db, client, token, hourly):
    """Consume the challenge and reserve one call within every cap. Returns ((room, due), 201) or (None, status)."""
    seconds, daily, concurrent = limits()
    now = time.time()
    with closing(db()) as c, c:
        c.execute("BEGIN IMMEDIATE")
        tables(c)
        c.execute("DELETE FROM openai_live_leases WHERE closed=1 AND issued<?", (now - 172800,))
        c.execute("DELETE FROM used WHERE at<?", (now - 100,))
        digest = hashlib.sha256(token.encode()).hexdigest()
        if not c.execute("INSERT OR IGNORE INTO used VALUES(?,?)", (digest, now)).rowcount:
            return None, 403
        open_now = c.execute("SELECT count(*) FROM openai_live_leases WHERE closed=0 AND due>?", (now,)).fetchone()[0]
        spent = c.execute("SELECT coalesce(sum(seconds),0) FROM openai_live_leases WHERE issued>=?",
                          (now - 86400,)).fetchone()[0]
        mine = c.execute("SELECT count(*) FROM openai_live_leases WHERE client=? AND issued>=?",
                         (client, now - 3600)).fetchone()[0]
        if open_now >= concurrent or spent + seconds > daily or mine >= hourly:
            return None, 429
        room = "openai-" + uuid.uuid4().hex
        due = now + seconds
        c.execute("INSERT INTO openai_live_leases(room,client,issued,due,seconds) VALUES(?,?,?,?,?)",
                  (room, client, now, due, seconds))
        return (room, due), 201


def valid_offer(sdp):
    if not isinstance(sdp, str) or len(sdp) > 60000 or "\x00" in sdp:
        return False
    lines = sdp.splitlines()
    media = [line.split(" ", 1)[0] for line in lines if line.startswith("m=")]
    return bool(lines and lines[0] == "v=0" and sorted(media) == ["m=application", "m=audio"])


def end_lease(db, room):
    with closing(db()) as c, c:
        tables(c)
        c.execute("UPDATE openai_live_leases SET closed=1, due=min(due,?) WHERE room=?", (time.time(), room))


async def provider_create(lang, sdp):
    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=12)) as http:
        async with http.post(API, headers={"Authorization": "Bearer " + key()}, allow_redirects=False,
                             json={"session": session_config(lang), "transport": {"type": "webrtc", "sdp": sdp}}) as response:
            if response.status not in (200, 201):
                return response.status, None
            return response.status, await response.json()


async def provider_close(remote):
    url = SIDEBAND + quote(remote, safe="") + "/attach"
    try:
        async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=5)) as http:
            async with http.ws_connect(url, headers={"Authorization": "Bearer " + key()}) as ws:
                await ws.send_json({"type": "session.close"})
                async for message in ws:
                    if message.type == aiohttp.WSMsgType.TEXT:
                        event = json.loads(message.data)
                        if isinstance(event, dict) and event.get("type") == "session.closed":
                            return True
    except aiohttp.WSServerHandshakeError as error:
        # A session that cannot be attached (expired, removed, or ended by the provider's idle timeout) has
        # nothing left to close. Key problems (401/403) and rate limits (429) keep the lease for retry.
        return 400 <= error.status < 500 and error.status not in (401, 403, 429)
    except (aiohttp.ClientError, asyncio.TimeoutError, ValueError, TypeError):
        pass
    return False


def routes(app, prefix, proof_ok, db, client_id, cors, origins, hourly):
    close_requested = asyncio.Event()

    def answer(req, payload, code=200):
        return cors(req, web.json_response(payload, status=code))

    async def info(req):
        return answer(req, status())

    async def start(req):
        if not available():
            return answer(req, {**status(), "error": KEY_NOT_SET}, 503)
        if req.headers.get("Origin") not in origins:
            return answer(req, {"error": "Origin rejected."}, 403)
        try:
            # A WebRTC offer is larger than the API's default 4 KB body limit.
            body = await req.clone(client_max_size=65536).json()
            lang, sdp, token, solution = body["lang"], body["sdp"], body["token"], body["solution"]
            if not valid_offer(sdp) or lang not in LANGUAGES or not isinstance(token, str) or not isinstance(solution, str):
                raise ValueError()
        except (ValueError, TypeError, KeyError, web.HTTPRequestEntityTooLarge):
            return answer(req, {"error": "Invalid voice offer."}, 400)
        if not proof_ok(req, token, solution):
            return answer(req, {"error": "Admission check failed. Try again."}, 403)
        if not key():
            try:
                code, payload = await cloud_start(lang, sdp)
            except (aiohttp.ClientError, asyncio.TimeoutError, ValueError, KeyError, TypeError, AttributeError):
                code, payload = 503, {"error": "Munde live voice is unavailable right now."}
            return answer(req, payload, code)
        grant, code = reserve(db, client_id(req), token, hourly)
        if not grant:
            return answer(req, {"error": "OpenAI voice is busy or has reached today's limit."}, code)
        room, due = grant
        try:
            code, result = await provider_create(lang, sdp)
            if code not in (200, 201):
                end_lease(db, room)
                return answer(req, {"error": "OpenAI voice connection unavailable."}, 503)
            remote = result["session"]["id"]
            if not isinstance(remote, str) or not remote or len(remote) > 256:
                raise ValueError()
            with closing(db()) as c, c:
                c.execute("UPDATE openai_live_leases SET remote=? WHERE room=?", (remote, room))
            transport = result["transport"]
            if transport["type"] != "webrtc" or not isinstance(transport["sdp"], str) or not transport["sdp"].startswith("v=0"):
                raise ValueError()
            return answer(req, {"sdp": transport["sdp"], "room": room, "deadline": int(due * 1000)}, 201)
        except (aiohttp.ClientError, asyncio.TimeoutError, ValueError, KeyError, TypeError):
            # Keep the reservation until the reaper can close any provider session.
            with closing(db()) as c, c:
                c.execute("UPDATE openai_live_leases SET due=? WHERE room=?", (time.time(), room))
            return answer(req, {"error": "OpenAI voice connection unavailable."}, 503)

    async def close(req):
        if req.headers.get("Origin") not in origins:
            return answer(req, {"error": "Origin rejected."}, 403)
        try:
            room = (await req.json())["room"]
            if not isinstance(room, str) or not re.fullmatch(r"openai-[0-9a-f]{32}", room):
                raise ValueError()
        except (ValueError, TypeError, KeyError, web.HTTPRequestEntityTooLarge):
            return answer(req, {"error": "Invalid voice session."}, 400)
        if not key():
            if cloud():
                try:
                    await cloud_call("/openai-live-close", {"room": room})
                except (aiohttp.ClientError, asyncio.TimeoutError, ValueError):
                    pass  # Munde's server closes the call at its deadline anyway.
            return answer(req, {"ok": True}, 202)
        with closing(db()) as c, c:
            tables(c)
            changed = c.execute("UPDATE openai_live_leases SET due=min(due,?) WHERE client=? AND room=? AND closed=0",
                                (time.time(), client_id(req), room)).rowcount
        if changed:
            close_requested.set()
        return answer(req, {"ok": True}, 202)

    async def reap(all_sessions=False):
        """Close provider sessions that are past their deadline. Never runs without a key."""
        if not key():
            return
        now = time.time()
        with closing(db()) as c, c:
            tables(c)
            if all_sessions:
                c.execute("UPDATE openai_live_leases SET due=min(due,?),next_try=0 WHERE closed=0", (now,))
            due = c.execute("SELECT room,remote FROM openai_live_leases WHERE closed=0 AND due<=? AND next_try<=? LIMIT 5",
                            (now, now)).fetchall()
            c.executemany("UPDATE openai_live_leases SET next_try=?+min(300,max(6,(?-due)/6)) WHERE room=?",
                          [(now, now, room) for room, _ in due])

        async def finish(room, remote):
            if not remote or await provider_close(remote):
                end_lease(db, room)
        await asyncio.gather(*(finish(room, remote) for room, remote in due))

    async def lifecycle(application):
        if not key():
            yield
            return

        async def run():
            while True:
                close_requested.clear()
                try:
                    await reap()
                except sqlite3.OperationalError:
                    pass
                try:
                    await asyncio.wait_for(close_requested.wait(), 1)
                except asyncio.TimeoutError:
                    pass
        task = asyncio.create_task(run())
        try:
            yield
        finally:
            task.cancel()
            await asyncio.gather(task, return_exceptions=True)
            await reap(all_sessions=True)

    app.cleanup_ctx.append(lifecycle)
    app.router.add_get(prefix + "/openai-live", info)
    app.router.add_post(prefix + "/openai-live", start)
    app.router.add_post(prefix + "/openai-live-close", close)
