# Munde AI — your first health partner

**Say it in your own language. See it on your body.** Munde is a voice health companion. You tell it a health worry in English, Hindi or Hinglish. As Munde answers, the body highlights the affected area and an arrow leads to pictures of what to eat, do and avoid. Danger signs come first: chest pain stops everything and shows "Call 112".

- **Live app:** [vixitai.com/munde-ai](https://vixitai.com/munde-ai/) (real voice calls)
- **Demo video:** [Watch on YouTube (1:58)](https://youtu.be/4kqaFYlD_3g)
- **Pitch deck:** [docs/Munde-AI-Pitch-Deck.pdf](docs/Munde-AI-Pitch-Deck.pdf)

| In this repo | |
| --- | --- |
| Starts with one command, no keys | `docker compose up` → [localhost:8080](http://localhost:8080) |
| Disease library | 126 named diseases (dengue, typhoid, kidney stone / पथरी …) in English, Hindi and Hinglish |
| Pictures | 169 reviewed, licensed pictures, each shown as its sentence is spoken |
| Body | 3D body with 35 regions (three.js), illustrated fallback |
| Safety | Danger-sign rules run before any answer; 112 screen first |
| Live talk | Realtime voice works out of the box, **no key needed**: calls are created by Munde's own server, which keeps the API key private. Falls back to the free browser voice |

## Run it locally

From a checkout, start the keyless demo with one command.

```sh
git clone https://github.com/ScalperhuBhai/munde-ai.git
cd munde-ai
docker compose up
```

Open [localhost:8080](http://localhost:8080). You land on the Munde AI home page (the same one as [vixitai.com/munde-ai](https://vixitai.com/munde-ai/)). Select **Start a conversation** or open [localhost:8080/app.html](http://localhost:8080/app.html) for the studio. The first start builds the images (a few minutes). The demo needs no account, keys or `.env` file. Live talk works with no key too (see [Live talk](#live-talk-realtime-voice-without-any-key)); if it is unavailable, the free demo voice takes over. Stop it with `docker compose down`.

## Try a conversation

Choose a language and select **Type instead**. The microphone also accepts questions in browsers with speech recognition. Type to keep input on your machine. Browser recognition may use your browser vendor’s service.

| Type this | Watch for |
| --- | --- |
| I have heartburn after meals. What should I avoid? | The stomach lights up. An arrow points to food and water, then fried food appears crossed out as Munde names it. |
| मुझे बुखार है। | The body shows fever. A thermometer appears, followed by rest, water and khichdi. |
| Mera BP 160 hai | The heart highlights. The cuff card shows your reported 160, followed by pictures of food and a salty pickle to limit. |
| My right knee hurts | The model focuses on the right knee and shows rest and a wrapped cold pack. |
| I think I have dengue | The whole body shows fever. A mosquito card shows the possible cause, then a thermometer and care pictures such as a mosquito net and water. |
| मुझे पथरी है | The kidneys light up with the Hindi answer and the care pictures for kidney stones. |
| I have chest pain | The current explanation stops. The red screen and first spoken instruction direct you to call 112 now. |

Each picture appears when its sentence starts. Browsers without a matching voice show timed captions and pictures. Reduced motion and devices without supported 3D graphics use the illustrated body.

## Screenshots from the keyless demo

Taken from `docker compose up` on a clean machine with no keys.

![Munde AI home page at localhost:8080](docs/screenshots/landing-desktop.png)

![Studio: dengue scene with the whole body, an arrow and the mosquito cause card](docs/screenshots/demo-dengue-desktop.png)

| Dengue on a phone | The item to avoid | Built-in samosa example |
| --- | --- | --- |
| <img src="docs/screenshots/demo-dengue-phone.png" width="240" alt="Phone dengue scene"> | <img src="docs/screenshots/demo-avoid-phone.png" width="240" alt="Phone heartburn scene with crossed fried food"> | <img src="docs/screenshots/samosa-example.png" width="360" alt="Samosa example: two samosas counted on screen"> |

## Safety and memory

Munde provides health information, not a diagnosis. It gives no medicine doses. Danger signs such as chest pain, stroke symptoms or breathing trouble interrupt routine advice. The emergency number shown is 112 in India. The numbers on measurement cards come from the caller.

Recent care notes stay in browser storage. Select **Forget** to clear them. The keyless server keeps no questions, recordings or health history.

## How it works

A Python API checks danger signs, selects a local rule and returns sentences paired with body movements and picture IDs. React renders the body with lazy-loaded three.js or SVG. Images ship with the app and include source and license information in the [asset notice](web/studio/public/NOTICE.txt). See the [architecture diagram](docs/architecture.md).

## Live talk (realtime voice) without any key

**Talk to Munde** works with realtime voice straight after `docker compose up`, with no `.env` and no key. Like any
production app, the API key never ships in the repo, the image or the browser:

1. Your browser makes a WebRTC offer and sends it to this app's server (`/api/openai-live`).
2. This server passes the offer to Munde's own server (`MUNDE_CLOUD_VOICE`, default `https://vixitai.com/munde-ai/api`),
   using the same admission check as the website. Munde's server holds the key, creates the call and returns only the answer.
3. Audio then flows directly between your browser and the voice provider. Munde's rules still choose the body parts,
   pictures and danger signs, using this app's own engine.

Calls are capped by Munde's server (minutes per call and per day). If it is busy or unreachable, Talk falls back to the
free browser voice and everything else keeps working. The microphone needs `http://localhost:8080` (or https) in Chrome or Edge.
Set `MUNDE_CLOUD_VOICE=off` to stay fully local, or set your own `OPENAI_API_KEY` in `.env` to create calls on this
machine instead (capped by `MUNDE_OPENAI_LIVE_*`).

## Optional LiveKit voice

Copy `.env.example` to `.env`. For the local speech worker, set `MUNDE_ROOM_SPEECH=local` and provide your own `DEEPSEEK_API_KEY`. For Sarvam speech, set `MUNDE_ROOM_SPEECH=sarvam` and provide your own `SARVAM_API_KEY`. Configured external providers may charge for use.

```sh
docker compose --profile voice up --build
```

Open the same localhost URL on the Docker host. The voice profile adds a worker and a local LiveKit server. Its public development credentials are `devkey` and `secret`. Ports bind to loopback. The default per-IP allowance is 60 voice admissions per hour and multiple tabs can share an IP. The keyless demo uses no room or voice minutes. Stop the profile with `docker compose --profile voice down`.

## Tests

Run the keyless evaluation and safety tests from the repository root.

```sh
python3 -m unittest discover -s tests -v
```

The Chromium gate in `tests/demo_browser.cjs` runs against a built studio and the real demo API. See the [browser test instructions](docs/architecture.md#browser-gate).

## Team

VixitAI Labs, Ranchi, India.

- **Shreshtha Kumar** — business and operations. IIT Patna graduate. Director of Business Operations at Propbase at 22.
- **Yash Kumar** — product and engineering. Builds the VixitAI Clinic EMR that runs a hospital and two clinics.
