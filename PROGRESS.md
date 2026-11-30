## Competition demo port · 28 November 2026

- [x] Port the licensed picture library, anatomy renderer and accessible studio.
- [x] Add multilingual keyless beats, emergency preemption, synchronized browser speech and judge limits.
- [x] Run no-key tests, the scenario evaluation and Chromium desktop/phone gates.
- [x] Refresh screenshots and README, validate both Compose configurations and scan the whole Git history.

The keyless evaluation passed all 45 scenarios, including the nine emergencies and three unnamed avoid questions. All eight Python tests and the existing spoken-diagram checks passed. All 125 reviewed pictures are bundled with attributions.

Chromium passed English and Hindi at 390×844 and 1440×900 with zero console errors or horizontal overflow. It verified headache, fever, BP 160, heartburn, crossed food, emergency interruption, and Forget. The WebGL body and silent reduced-motion SVG both rendered. The speech fixture checked each reveal against its utterance start. A synthetic Hindi recognition result reached the same demo API. Two local voice admissions from the same IP succeeded with the provider availability check stubbed.

Both Compose configurations validated with an empty environment file. The README includes three screenshots from the compiled keyless studio. The full reachable Git history passed the secret scan. Claude owns the fresh-clone Docker run and push.

## 30 Nov 2026 13:30 — owner: "match the current state of project and update on github … test the github after … make me win"
Deadline: submit by 30 Nov 11:59 pm. Rules: public repo, docker-compose.yml with a port, starts with no keys/.env, .env.example, ≥300 own lines, YouTube ≤3 min, deck PDF (words, not pictures: problem/solution, users + how many, dependencies + what if costly/down, launch plan).
- [x] Port live features since 28 Nov: 126-disease library in the keyless demo; optional OpenAI realtime voice (Nira) with "key not set" when no key
- [x] Compose port reachable by judges (8080:8080, not loopback only)
- [x] Deck: add dependencies + fallback slide text, team per owner bios, PDF into docs/ and linked in README
- [ ] Video: MP4 ready (2:10, /root/aws/pdfs/Munde-AI-Demo-Video-20261130-0241.mp4); YouTube upload = owner (no YouTube login on server); README link slot
- [x] Tests no keys green, secret scan clean
- [x] Fresh-clone `docker compose up` test on a temp AWS spot box (terminate after) — m7i.2xlarge spot, first box reclaimed by AWS, both terminated
- [x] Push to github.com/ScalperhuBhai/munde-ai, re-clone from GitHub and verify — af294a5; clean-cache GitHub clone: page 200, demo + key_not_set, dengue/पथरी/112 OK, browser 0 errors
      30 Nov 14:05: 22 Python tests OK; Chromium gate (Docker-built studio) all cases incl. dengue, 112, OpenAI key-not-set and OpenAI-down fallback passed; Docker fresh copy on AWS: page 200, /api/health demo + key_not_set, diseases answer.

## 30 Nov 2026 ~14:20 — owner: "what does docker compose shows make a screen by screen pdf with screenshots … send me on tg or a video … what does the judge will see"
- [x] Owner: "use ffmpeg and other things on aws" → fresh GitHub clone + docker compose up + Chromium capture + ffmpeg all on a temp AWS spot box (m7i.2xlarge, terminated)
- [x] Judge walkthrough: terminal → main screen → typed questions (EN/HI) → dengue → पथरी → 112 → Body/Care/Profile → phone
- [x] Screen-by-screen PDF with captions → Telegram
- [x] Screen recording MP4 of the same walkthrough → Telegram
      Outputs: /root/aws/pdfs/Munde-AI-What-Judges-See.pdf (15 pages) + .mp4 (2:29, 1440x900), both on Telegram; scripts /root/plans/munde-judgeview-20261130. 16 screens, 0 console errors.

## 30 Nov 2026 ~15:00 — owner: "still gonna show the old website? … check live website and compare its new theme website, new working things, live working models and improved version is serving on vixitai.com/munde-ai"
- [x] Screenshot live vixitai.com/munde-ai (landing + app.html) vs repo build; list every difference
- [x] Port the live theme/landing/studio into the repo (keyless still works, "key not set" for paid voice)
- [x] Re-test fresh GitHub clone on AWS, re-make judge PDF + video, Telegram
      Done 30 Nov ~15:45: 3-way merge (base live 2e82828) → landing at /, blue studio at /app.html, voice bubble/story stage/samosa example; repo device-voice kept (browser speech, keyless). OpenAI used whenever a key is set, falls back to demo voice. Gate on AWS Docker build: all pass. GitHub 812147c fresh clone OK. PDF v2 19 pages + video 3:09 on Telegram.

## 30 Nov 2026 ~16:00 — owner: "u didnt showed the voice agent after clicking talk to munde or live talk … just check if its gonna work"
- [x] Read what Talk / Live talk (?talk=1) do in keyless Docker mode (voice bubble, mic, browser speech)
- [x] Test on AWS Docker build: click Talk + Live talk, simulated spoken question → bubble listening/speaking → scene; screenshots + short clip to Telegram
      16:20: all talk checks pass desk+phone, 0 errors; fix: typing box opens when no speech recognition (6a527cb). Clips + screens on Telegram. AWS box terminated.

## 30 Nov 2026 ~17:10 — owner: "send youtube video made on tg, I'll upload" + "yes aws launches do to check final docker test"
- [x] Demo MP4 (2:10, 1080p) sent to owner on Telegram for YouTube upload
- [x] Final judge test on a temp AWS spot box (m7i.2xlarge): clean public clone of main (0f09ee8), no .env, `docker compose up --build`, page + health + talk and demo browser checks; terminate box
      17:20: compose up rc=0 in 44 s; / and /app.html 200; /api/health demo + key_not_set; talk_browser all pass (desk+phone, 0 errors); demo_browser en/hi × 1440/390 all pass + OpenAI-down fallback; no errors in logs. Box terminated.
- [ ] README YouTube link (waiting for owner's link)

## 30 Nov 2026 ~17:25 — owner: "conversation got overlapped in the video … edit from 2 s directly jump to 15 s … fix overlap, remake, send" + "use Munde's own voice as guide, intro only"
- [x] Cause: the browser recorder dropped silent gaps (Munde track 96.5 s for a 110 s call), so Munde ran up to 10 s ahead and over the caller lines
- [x] Fix: words timed on AWS, matched to the call's transcript events, each phrase placed back on the call clock (video/retime-munde.py); every sentence within 0.6 s of its caption, no caller overlap
- [x] Intro cut 0:02 → 0:15; Munde guide line over the title card (OpenAI TTS "marin" — Nira itself is live-call only)
- [x] v3 1:58 1080p → Telegram; /root/aws/pdfs/Munde-AI-Demo-Video-v3-20261130.mp4

## 30 Nov 2026 ~22:40 IST — owner: "judges install from docker and can use live talk … create things in our own backend, don't expose keys"
- [x] Keyless Live talk: Docker server relays the WebRTC offer to Munde's server (MUNDE_CLOUD_VOICE, default vixitai.com/munde-ai/api), which holds the key and creates the call; audio browser <-> provider. No live-site change needed.
- [x] Tests: 25 Python tests (3 new cloud relay tests); compose/.env.example/README updated; banner says no keys needed
- [x] Real call on a temp AWS box from a clean bundle, no key in the container: connected, heard "पेट में दर्द है", Munde replied in Hindi, call closed (live lease closed=1, 0 open). Box terminated. Pushed f053478.

## 30 Nov 2026 ~23:05 IST — owner: "do all fix no issue"
- [x] Stuck-lease fix: a call ended by the provider's idle timeout now counts as closed (live server patched + munde-token restarted; same rule here)
- [x] Live talk visuals in the judge's Docker build (fresh GitHub clone, no key): heard 3 Hindi lines, delegated care → Headache scene, pictures per sentence (Water → Light meal → Rest → Clinician), memory, 0 errors, call closed. Box terminated.
