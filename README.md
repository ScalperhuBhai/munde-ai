# Munde AI — your first health partner

Talk about a health worry in Hindi, English or Hinglish. Munde explains possible causes with simple animations and shows safe next steps.

Live app: [Talk to Munde](https://vixitai.com/munde-ai/)

🎥 Demo video · [YouTube link — owner fills]

## Run it (one command, no keys)

With Git and Docker Compose installed, clone the repository.

```sh
git clone https://github.com/ScalperhuBhai/munde-ai && cd munde-ai
```

Start the app from that directory.

```sh
docker compose up --build
```

Open **http://localhost:8080**. The first build needs internet access to download dependencies. The typed demo runs locally and needs no account, API key or `.env`. Stop it with `docker compose down`.

## The problem

When a health worry is hard to describe, a written explanation in an unfamiliar language can be hard to act on. Munde pairs short answers in the user’s chosen language with a visual explanation and a few practical steps.

## What it does

Choose a language and type a concern. Try these examples.

| Try | What to look for |
| --- | --- |
| “My head hurts” or “मेरे सिर में दर्द है” | The head lights up. Water and regular meals appear in the care steps. |
| “I have a fever” | A thermometer appears beside the body, followed by temperature, rest and fluid reminders. |
| “My right knee hurts” | The view follows the right knee and shows ways to reduce strain. |
| “My BP is 160” | The gauge shows the reported reading. The cards explain how to recheck it. |
| “I have chest pain” | The current scene stops, and the first instruction is to call 112 or go to hospital immediately. |

The hosted microphone opens a dedicated Munde LiveKit room. The worker recognizes English or Hindi as you speak, sends interim body highlights and streams its spoken response. Synchronized captions drive animated diagrams for concepts such as stress, hydration, sleep and temperature, plus illustrated care steps. Hinglish uses the Hindi recognizer. Mixed-language recognition varies.

The keyless local demo uses an on-device speech model if you select the microphone. Typed examples run without this download.

## Safety

Munde provides health information, not a diagnosis. It gives no medicine doses. The local demo recognizes a limited set of phrases. A missed phrase does not establish that a symptom is safe. For a suspected emergency in India, call **112** or go to the nearest hospital immediately.

Recognized chest pain, stroke signs, breathing trouble, fainting, heavy bleeding, suicidal talk and pregnancy emergencies interrupt routine advice. The emergency button opens the phone dialer.

Demo requests are processed in memory. Munde stores the last scene and short notes in this browser’s local storage. **Forget** clears both. In optional live voice mode, the browser can send recent notes to the current call to resume the conversation. The app keeps no server-side audio, transcripts or health notes.

## Screenshots

| Home | English voice reply | Hindi voice reply |
| --- | --- | --- |
| <img src="docs/screenshots/studio-home.png" width="240" alt="Mobile home with interactive anatomy and microphone"> | <img src="docs/screenshots/studio-english.png" width="240" alt="English voice conversation and body diagram"> | <img src="docs/screenshots/studio-hindi.png" width="240" alt="Hindi voice conversation and body diagram"> |

## Tech stack

The ZIP-derived React Native Web interface is in `web/studio/`. It renders an interactive SVG and runs Vosk recognition in a browser worker. The Python API provides the keyless demo. Set only `DEEPSEEK_API_KEY` on the server for conversational answers. The hosted version uses the LiveKit worker with server-side Vosk and Piper. Only text goes to DeepSeek. The original LiveKit and Sarvam profile is also available.

## Architecture

Both modes use the same scene renderer. See the request paths, service boundaries and storage details in the [architecture diagram](docs/architecture.md).

## Voice mode with your own keys

1. Copy `.env.example` to `.env`.
2. For the hosted architecture, set `MUNDE_ROOM_SPEECH=local` and supply `DEEPSEEK_API_KEY`. The worker build downloads pinned speech models. For the Sarvam variant, use `MUNDE_ROOM_SPEECH=sarvam` and supply `SARVAM_API_KEY`.
3. Run `docker compose --profile voice up --build`. Open **http://localhost:8080** on the Docker host and allow microphone access. If the mic is unavailable, use the in-call keyboard.
4. Stop all four services with `docker compose --profile voice down`.

Voice mode adds a worker and a local LiveKit development server. The worker image downloads speech models during its first build. Browser and API ports bind to loopback. LiveKit’s built-in development credentials are `devkey` and `secret`. They are public values for local development only. Real voice uses the configured external providers and may incur charges.

## Tests

Run the demo and danger-sign unit tests from the repository root with Python 3.

```sh
python3 -m unittest discover -s tests -v
```

## Team

[Owner fills]
