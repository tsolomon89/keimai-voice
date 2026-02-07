# Architecture Overview

For implementation status and known bugs, see [CURRENT_STATE.md](./CURRENT_STATE.md).
For API reference and debugging, see [DEVELOPER_GUIDE.md](./DEVELOPER_GUIDE.md).

---

## System Components

```
┌─────────────────────────────────────────────────────────────────┐
│                         TAURI SHELL                              │
│  apps/desktop/src-tauri/src/main.rs                             │
│  - Spawns Python engine as sidecar                              │
│  - Captures stdout/stderr for logging                           │
│  - Emits engine events to frontend                              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Sidecar Process
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      PYTHON ENGINE                               │
│  packages/engine/src/main.py                                    │
│  Port: 16543                                                    │
│                                                                 │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐             │
│  │   routes.py │  │   tts.py    │  │  voice.py   │             │
│  │  (FastAPI)  │  │ (Synthesis) │  │ (Training)  │             │
│  └─────────────┘  └─────────────┘  └─────────────┘             │
│         │                │                │                     │
│         └────────────────┼────────────────┘                     │
│                          ▼                                      │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  jobs.py - WebSocket broadcast + in-memory job storage  │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ HTTP + WebSocket
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        REACT UI                                  │
│  apps/desktop/src/                                              │
│  Port: 16544 (dev) / embedded (prod)                            │
│                                                                 │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐            │
│  │ Synthesize   │ │   Voices     │ │   Dataset    │            │
│  │   (/)        │ │  (/voices)   │ │ (/voices/new)│            │
│  └──────────────┘ └──────────────┘ └──────────────┘            │
│                          │                                      │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  api/client.ts - HTTP client + WebSocket connection     │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

### 1. The Shell (Tauri)
- **Role**: Application entry point, window management, and process supervisor.
- **Location**: `apps/desktop/src-tauri/src/main.rs`
- **Responsibility**: Spawns the Python engine as a "sidecar" subprocess on startup.
- **Communication**: Captures stdout/stderr from the engine, emits to frontend window.

### 2. The Engine (Python/FastAPI)
- **Role**: The core logic provider.
- **Location**: `packages/engine/src/`
- **Port**: `16543` (Fixed for local communication).
- **Tech Stack**: FastAPI, Uvicorn, Chatterbox (TTS), pydub (audio), PyTorch.
- **Key Endpoints**:
  - `POST /tts/synthesize`: Text -> Audio
  - `POST /voices/create`: Create voice from samples
  - `WS /jobs/stream`: Real-time job progress
- **Storage**: Manages `user_data/voices` and `user_data/outputs`.

### 3. The UI (React/Vite)
- **Role**: User interface.
- **Location**: `apps/desktop/src/`
- **Port**: `16544` (Dev), Embedded (Prod).
- **Communication**: HTTP/WebSocket to `localhost:16543`.
- **Routing**: HashRouter (required for Tauri file:// protocol)

---

## Engine Modes

The TTS engine can operate in two modes:

```
┌─────────────────────────────────────────────────────────────────┐
│                      REAL MODE                                   │
│  - Chatterbox library loaded successfully                       │
│  - Uses neural TTS for natural speech                           │
│  - Generates real speaker embeddings                            │
│  - /engine/status returns "ready"                               │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                      DUMMY MODE                                  │
│  - Chatterbox import failed (missing dependencies)              │
│  - Generates sine wave audio (440Hz + 554Hz)                    │
│  - Creates zero tensor for embeddings                           │
│  - /engine/status returns "dummy"                               │
│  - Useful for UI development without ML setup                   │
└─────────────────────────────────────────────────────────────────┘
```

---

## Data Flows

### Flow 1: TTS Synthesis

```
User types text      POST /tts/synthesize       Background Task
     │                       │                        │
     ▼                       ▼                        ▼
┌─────────┐           ┌───────────┐           ┌─────────────┐
│ Frontend│──────────▶│  routes   │──────────▶│   tts.py    │
│ (React) │           │   .py     │           │ run_synthesis│
└─────────┘           └───────────┘           └─────────────┘
     │                       │                        │
     │                       │ Return Job ID          │ Update progress
     │◀──────────────────────┘                        │
     │                                                ▼
     │    WebSocket /jobs/stream              ┌─────────────┐
     │◀───────────────────────────────────────│  jobs.py    │
     │    { status, progress }                │  broadcast  │
     │                                        └─────────────┘
     │                                                │
     │    On completed: { filename }                  │ Write WAV
     │◀───────────────────────────────────────────────│
     │                                                ▼
     │    GET /outputs/{filename}             ┌─────────────┐
     │───────────────────────────────────────▶│ StaticFiles │
     │◀──────────────────────────────────────│ (WAV bytes) │
     ▼                                        └─────────────┘
Display waveform + audio player
```

### Flow 2: Voice Creation

```
User uploads files   POST /voices/import (each)   Temp Storage
     │                       │                        │
     ▼                       ▼                        ▼
┌─────────┐           ┌───────────┐           ┌─────────────┐
│ Frontend│──────────▶│  routes   │──────────▶│ temp folder │
│ (React) │           │   .py     │           │  (system)   │
└─────────┘           └───────────┘           └─────────────┘
     │                       │
     │  { tempPath }         │
     │◀──────────────────────┘
     │
     ▼
User clicks "Build"  POST /voices/create
     │                       │
     ▼                       ▼
┌─────────┐           ┌───────────┐           ┌─────────────┐
│ Frontend│──────────▶│  voice.py │──────────▶│ Normalize   │
└─────────┘           │           │           │ (pydub)     │
                      │           │           └─────────────┘
                      │           │                  │
                      │           ▼                  ▼
                      │    ┌─────────────┐    ┌─────────────┐
                      │    │  tts.py     │───▶│ spk_emb.pt  │
                      │    │ embedding   │    │ (tensor)    │
                      │    └─────────────┘    └─────────────┘
                      │           │
                      │           ▼
                      │    ┌─────────────┐
                      │───▶│manifest.json│
                      │    └─────────────┘
                      │
Navigate to /voices ◀─┘
```

---

## Storage Layout

```
user_data/
├── voices/
│   └── {uuid}/                    # Voice pack directory
│       ├── manifest.json          # Metadata (name, samples, etc.)
│       ├── dataset/               # Normalized audio samples
│       │   ├── sample_0.wav       # 22050Hz, mono, 16-bit
│       │   ├── sample_1.wav
│       │   └── ...
│       └── spk_emb.pt             # Speaker embedding (PyTorch tensor)
│
├── outputs/                       # Generated TTS audio
│   ├── output_abc123.wav
│   └── ...
│
└── models/                        # Cached ML models
    └── chatterbox/                # Downloaded from HuggingFace
```

---

## Packaging Strategy

```
┌─────────────────────────────────────────────────────────────────┐
│  1. PYTHON COMPILATION (packages/engine/build.py)               │
│     pyinstaller → engine.exe                                    │
│     Bundles: Python interpreter + site-packages + src/          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  2. SIDECAR EMBEDDING                                           │
│     engine.exe → apps/desktop/src-tauri/binaries/               │
│     Tauri.conf.json references the sidecar                      │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  3. DISTRIBUTION                                                │
│     pnpm tauri build → Windows Installer (.msi or .exe)         │
│     Contains: React UI + Tauri shell + engine.exe               │
└─────────────────────────────────────────────────────────────────┘
```

Build commands:
```bash
# 1. Build Python engine
pnpm build:engine

# 2. Build full desktop app
pnpm tauri build
```
