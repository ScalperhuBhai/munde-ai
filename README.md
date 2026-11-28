# Munde AI — your first health partner

Try it live: [https://vixitai.com/munde-ai/](https://vixitai.com/munde-ai/) (real voice, 10 calls at once).

Ask a health question in English, Hindi or Hinglish. As Munde answers, the body highlights the affected area and an arrow leads to pictures of the next step. A crossed picture marks something to avoid.

🎥 Demo video · [YouTube link — owner fills]

Pitch deck · [PDF link — owner fills]

## Run it locally

From a checkout, start the keyless demo with one command.

```sh
docker compose up --build
```

Open [localhost:8080](http://localhost:8080). The first build downloads dependencies. The demo needs no account, keys or .env file. Stop it with `docker compose down`.

## Try a conversation

Choose a language and select **Type instead**. The microphone also accepts questions in browsers with speech recognition. Type to keep input on your machine. Browser recognition may use your browser vendor’s service.

| Type this | Watch for |
| --- | --- |
| I have heartburn after meals. What should I avoid? | The stomach lights up. An arrow points to food and water, then fried food appears crossed out as Munde names it. |
| मुझे बुखार है। | The body shows fever. A thermometer appears, followed by rest, water and khichdi. |
| Mera BP 160 hai | The heart highlights. The cuff card shows your reported 160, followed by pictures of food and a salty pickle to limit. |
| My right knee hurts | The model focuses on the right knee and shows rest and a wrapped cold pack. |
| I have chest pain | The current explanation stops. The red screen and first spoken instruction direct you to call 112 now. |

Each picture appears when its sentence starts. Browsers without a matching voice show timed captions and pictures. Reduced motion and devices without supported 3D graphics use the illustrated body.

## Screenshots from the keyless demo

![English desktop showing heartburn, the stomach and an arrow to food and water](docs/screenshots/demo-heartburn-desktop.png)

| Fever advice in Hindi | The item to avoid |
| --- | --- |
| <img src="docs/screenshots/demo-fever-phone.png" width="290" alt="Hindi fever scene with an arrow to rest, water and khichdi"> | <img src="docs/screenshots/demo-avoid-phone.png" width="290" alt="Phone showing a stomach and a crossed fried-food picture"> |

## Safety and memory

Munde provides health information, not a diagnosis. It gives no medicine doses. Danger signs such as chest pain, stroke symptoms or breathing trouble interrupt routine advice. The emergency number shown is 112 in India. The numbers on measurement cards come from the caller.

Recent care notes stay in browser storage. Select **Forget** to clear them. The keyless server keeps no questions, recordings or health history.

## How it works

A Python API checks danger signs, selects a local rule and returns sentences paired with body movements and picture IDs. React renders the body with lazy-loaded three.js or SVG. Images ship with the app and include source and license information in the [asset notice](web/studio/public/NOTICE.txt). See the [architecture diagram](docs/architecture.md).

## Optional live voice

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

[Owner fills]
