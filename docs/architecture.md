# How a concern becomes a scene

```mermaid
flowchart LR
  B[Browser] --> N[nginx]
  N -->|/api| A[Python API]
  A -->|Demo| D[Danger checks and local rules]
  D -->|Speech text and scene events| A
  B -->|On-device transcript and recent turns| A
  A -->|Optional browser voice mode| M[DeepSeek responses and scene instructions]
  A -->|Voice admission| L[Local LiveKit server]
  B <-->|Optional voice and scene events| L
  L <--> W[Voice worker]
  W <--> S[Sarvam]
  W <-.->|Optional model fallback| F[DeepSeek]
```

## Keyless demo

The browser asks the API which mode is available. With the default services it posts the current concern and language to `/api/demo`. The API checks danger signs first. A recognized emergency returns one alert event. A routine case returns a body scene, a possible explanation, care steps and a short note for the browser. Unrecognized concerns receive a scope message.

The browser updates the SVG body, reveals the care cards and displays the complete reply. Vosk runs recognition on the device. An installed local voice or bundled eSpeak NG reads replies. Typed input needs neither. No provider call is made by the demo API.

## Optional live voice

With the voice profile and a Sarvam key, the API issues a short-lived room token. The browser connects to LiveKit on the Docker host. A worker accepts a signed dispatch for the new Munde room. It streams audio through Sarvam for recognition and synthesis, plans the response and sends scene events back over LiveKit. DeepSeek can serve as the model fallback if configured.

## Storage

Recent scene data and short health notes live in browser local storage. Forget erases both. Live voice may use the notes during the current conversation. The API and worker keep only call-admission and budget metadata in local SQLite databases. App access logging and voice session recording are disabled.
