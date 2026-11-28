# How a question becomes a visual answer

```mermaid
flowchart LR
  B[Studio in the browser] --> N[nginx]
  N -->|/api/demo| A[Python API]
  A --> T[Shared danger checks]
  T -->|Danger| E[112 message]
  T -->|Routine| D[Local rules and reviewed catalog]
  D -->|Sentences and picture IDs| B
  E -->|Interrupt current reply| B
  B --> S[Browser speech and captions]
  S -->|Utterance starts| V[Anatomy, arrow and care pictures]
  B <-->|Optional voice profile| L[LiveKit]
  L <--> W[Voice worker]
  W <--> P[Configured speech and model providers]
```

## Keyless mode

The browser reads the local health endpoint, then sends a typed or recognized question and its language to the demo API. A follow-up can carry a topic ID. The server loads a local catalog and returns ordered v2 beats. Each beat contains one sentence and its visual instructions. For an emergency it returns only the emergency instruction.

The studio starts each beat from the browser utterance’s start event. If no matching voice is installed, a timer advances the captions and pictures. Submitting another question or ending the call cancels pending speech. The emergency dialog takes focus immediately. The anatomy renderer loads on demand. Reduced motion, limited graphics memory or an unavailable WebGL context select the SVG body.

The API stores no demo conversation. The browser keeps up to six recent care notes. Forget clears them. Optional voice admission and budget databases store timestamps and quotas.

## Optional voice

The voice profile adds a LiveKit room and worker. The local speech variant uses worker-side Vosk and Piper with DeepSeek for replies. The Sarvam variant uses the configured provider for voice. With DeepSeek configured but no voice worker, the browser can use its speech APIs and send text to the model through the Python API.

## Browser gate

Use Python with the pinned server requirements, Node with Playwright Core available to the gate, and Chromium. Build the studio with `cd web/studio && npm ci && npm run build`. From the repository root run `python3 tests/serve_studio.py 18481`. In another shell run `node tests/demo_browser.cjs`. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` if Chromium is installed outside Playwright’s cache.

The gate types English and Hindi questions at both judge viewport sizes. A controllable speech fixture lets it inspect the screen before and after each utterance starts. A separate case exercises silent playback and the reduced-motion body. Pass `--screenshots` to refresh the README pictures.
