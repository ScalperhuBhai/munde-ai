"""Optional OpenAI voice: without OPENAI_API_KEY every route answers cleanly and nothing leaves the box."""
import importlib
import os
import tempfile
import unittest
from unittest import mock

try:
    import aiohttp
    from aiohttp.test_utils import TestClient, TestServer
except ImportError:  # The demo engine tests need no third-party packages.
    aiohttp = None

DB = os.path.join(tempfile.mkdtemp(prefix="munde-openai-test-"), "admit.db")
ORIGIN = {"Origin": "http://localhost:8080"}
OFFER = "v=0\r\no=- 1 2 IN IP4 127.0.0.1\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n"


def no_network(*args, **kwargs):
    raise AssertionError("network call attempted without a key")


@unittest.skipUnless(aiohttp, "aiohttp is not installed (pip install -r server/requirements.txt)")
class OpenAIVoice(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.env = mock.patch.dict(os.environ, {"MUNDE_ADMIT_DB": DB, "MUNDE_CLOUD_VOICE": "off"}, clear=False)
        self.env.start()
        os.environ.pop("OPENAI_API_KEY", None)
        os.environ.pop("SARVAM_API_KEY", None)
        os.environ.pop("DEEPSEEK_API_KEY", None)
        import server.token_server as token_server
        self.server = importlib.reload(token_server)
        self.live = self.server.openai_live
        self.guard = mock.patch.object(aiohttp, "ClientSession", side_effect=no_network)
        self.guard.start()
        self.client = TestClient(TestServer(self.server.app))
        await self.client.start_server()

    async def asyncTearDown(self):
        await self.client.close()
        self.guard.stop()
        self.env.stop()

    def test_status_without_key(self):
        self.assertFalse(self.live.available())
        self.assertEqual(self.live.status(), {"available": False, "reason": "key_not_set",
                                              "message": "OpenAI voice: key not set — using the free demo voice."})
        with mock.patch.dict(os.environ, {"OPENAI_API_KEY": "   "}):
            self.assertFalse(self.live.available())

    async def test_routes_without_key_return_clean_json(self):
        r = await self.client.get("/api/openai-live")
        self.assertEqual(r.status, 200)
        self.assertEqual((await r.json())["reason"], "key_not_set")
        for body in ({"lang": "en", "sdp": OFFER, "token": "x", "solution": "1"}, {}, None):
            r = await self.client.post("/api/openai-live", json=body, headers=ORIGIN)
            self.assertEqual(r.status, 503)
            data = await r.json()
            self.assertFalse(data["available"])
            self.assertIn("key not set", data["error"])
        r = await self.client.post("/api/openai-live", data="not json", headers=ORIGIN)
        self.assertEqual(r.status, 503)
        r = await self.client.post("/api/openai-live-close", json={"room": "openai-" + "0" * 32}, headers=ORIGIN)
        self.assertEqual(r.status, 202)

    async def test_health_reports_demo_mode_and_voice_state(self):
        r = await self.client.get("/api/health")
        data = await r.json()
        self.assertEqual(data["mode"], "demo")
        self.assertFalse(data["openai"]["available"])
        r = await self.client.post("/api/demo", json={"text": "I have dengue", "lang": "en"})
        self.assertEqual((await r.json())["disease"], "dengue")

    def test_limits_have_safe_defaults_and_clamps(self):
        for name in ("MUNDE_OPENAI_LIVE_CALL_SECONDS", "MUNDE_OPENAI_LIVE_DAILY_MINUTES", "MUNDE_OPENAI_LIVE_MAX_OPEN"):
            os.environ.pop(name, None)
        self.assertEqual(self.live.limits(), (120, 720, 2))
        with mock.patch.dict(os.environ, {"MUNDE_OPENAI_LIVE_CALL_SECONDS": "9999", "MUNDE_OPENAI_LIVE_DAILY_MINUTES": "oops",
                                          "MUNDE_OPENAI_LIVE_MAX_OPEN": "0"}):
            self.assertEqual(self.live.limits(), (300, 720, 1))

    def test_offer_validation(self):
        self.assertTrue(self.live.valid_offer(OFFER))
        for bad in ("", "v=1", OFFER.replace("m=application", "m=video"), 5, "v=0\x00" + OFFER):
            self.assertFalse(self.live.valid_offer(bad))

    async def test_caps_with_a_key_and_a_failing_provider(self):
        with mock.patch.dict(os.environ, {"OPENAI_API_KEY": "test-placeholder", "MUNDE_OPENAI_LIVE_MAX_OPEN": "1"}):
            self.assertTrue(self.live.available())
            with mock.patch.object(self.live, "provider_create", mock.AsyncMock(return_value=(401, None))), \
                 mock.patch.object(self.server, "proof_ok", return_value=True):
                app = aiohttp.web.Application(client_max_size=4096)
                self.live.routes(app, "/api", lambda *a: True, self.server.db, self.server.client_of,
                                 self.server.cors, self.server.ORIGINS, 60)
                client = TestClient(TestServer(app))
                await client.start_server()
                try:
                    body = {"lang": "hi", "sdp": OFFER + "a=" + "x" * 6000 + "\r\n", "token": "t1", "solution": "1"}
                    r = await client.post("/api/openai-live", json=body, headers=ORIGIN)
                    self.assertEqual(r.status, 503)
                    self.assertEqual((await r.json())["error"], "OpenAI voice connection unavailable.")
                    # A rejected provider call frees the lease, and a used challenge cannot be replayed.
                    r = await client.post("/api/openai-live", json=body, headers=ORIGIN)
                    self.assertEqual(r.status, 403)
                    r = await client.post("/api/openai-live", json={**body, "token": "t2"},
                                          headers={"Origin": "https://example.com"})
                    self.assertEqual(r.status, 403)
                finally:
                    await client.close()
            grant, code = self.live.reserve(self.server.db, "c", "t3", 60)
            self.assertEqual(code, 201)
            self.assertEqual(self.live.reserve(self.server.db, "c", "t4", 60), (None, 429))
            self.live.end_lease(self.server.db, grant[0])
            self.assertEqual(self.live.reserve(self.server.db, "c", "t5", 60)[1], 201)


if __name__ == "__main__":
    unittest.main()


@unittest.skipUnless(aiohttp, "aiohttp is not installed (pip install -r server/requirements.txt)")
class CloudVoice(unittest.IsolatedAsyncioTestCase):
    """No key on this machine: calls are created by Munde's own server; no key is sent or needed here."""
    async def asyncSetUp(self):
        self.env = mock.patch.dict(os.environ, {"MUNDE_ADMIT_DB": DB}, clear=False)
        self.env.start()
        for name in ("OPENAI_API_KEY", "MUNDE_CLOUD_VOICE"):
            os.environ.pop(name, None)
        import server.token_server as token_server
        self.server = importlib.reload(token_server)
        self.live = self.server.openai_live
        self.sent = []

        async def fake_cloud(path, payload=None):
            self.sent.append((path, payload))
            if path == "/challenge":
                return 200, {"token": "123.abc.mac", "difficulty": "00"}
            if path == "/openai-live":
                return 201, {"sdp": "v=0\r\nanswer", "room": "openai-" + "a" * 32, "deadline": 99}
            return 202, {"ok": True}
        self.fake = mock.patch.object(self.live, "cloud_call", side_effect=fake_cloud)
        self.fake.start()
        self.client = TestClient(TestServer(self.server.app))
        await self.client.start_server()

    async def asyncTearDown(self):
        await self.client.close()
        self.fake.stop()
        self.env.stop()

    def test_status_uses_munde_server_by_default(self):
        self.assertEqual(self.live.cloud(), "https://vixitai.com/munde-ai/api")
        self.assertTrue(self.live.available())
        self.assertEqual(self.live.status()["via"], "cloud")
        for off in ("off", "0", "", "http://insecure.example"):
            with mock.patch.dict(os.environ, {"MUNDE_CLOUD_VOICE": off}):
                self.assertFalse(self.live.available())

    async def test_call_is_relayed_without_any_key(self):
        ch = await (await self.client.get("/api/challenge")).json()
        body = {"lang": "hi", "sdp": OFFER, "token": ch["token"], "solution": self.live.solve(ch["token"], ch["difficulty"])}
        r = await self.client.post("/api/openai-live", json=body, headers=ORIGIN)
        self.assertEqual(r.status, 201)
        self.assertEqual(await r.json(), {"sdp": "v=0\r\nanswer", "room": "openai-" + "a" * 32, "deadline": 99})
        path, sent = self.sent[1]
        self.assertEqual(path, "/openai-live")
        self.assertEqual((sent["lang"], sent["sdp"]), ("hi", OFFER))
        self.assertTrue(__import__("hashlib").sha256(f"{sent['token']}:{sent['solution']}".encode()).hexdigest().startswith("00"))
        self.assertNotIn("key", str(self.sent).lower().replace("token", ""))
        r = await self.client.post("/api/openai-live-close", json={"room": "openai-" + "a" * 32}, headers=ORIGIN)
        self.assertEqual(r.status, 202)
        self.assertEqual(self.sent[-1], ("/openai-live-close", {"room": "openai-" + "a" * 32}))

    async def test_busy_munde_server_falls_back_cleanly(self):
        async def busy(path, payload=None):
            return (200, {"token": "1.2.3", "difficulty": "0"}) if path == "/challenge" else (429, {"error": "x"})
        self.fake.stop()
        with mock.patch.object(self.live, "cloud_call", side_effect=busy):
            ch = await (await self.client.get("/api/challenge")).json()
            body = {"lang": "en", "sdp": OFFER, "token": ch["token"], "solution": self.live.solve(ch["token"], ch["difficulty"])}
            r = await self.client.post("/api/openai-live", json=body, headers=ORIGIN)
            self.assertEqual(r.status, 503)
            self.assertIn("busy", (await r.json())["error"])
        self.fake.start()
