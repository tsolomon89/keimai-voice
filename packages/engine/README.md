# Keimai Voice Engine

Python FastAPI backend for TTS synthesis and voice conditioning.

## Quick Reference

| Item | Value |
|------|-------|
| **Port** | 16543 |
| **Health Check** | `GET /` |
| **Engine Status** | `GET /engine/status` |
| **WebSocket** | `WS /jobs/stream` |
| **Data Directory** | `../../user_data/` (relative to engine root) |

---

## Setup

```bash
# Create and activate virtual environment
python -m venv .venv

# Windows
.venv\Scripts\activate

# Linux/Mac
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

## Run (Development)

```bash
# Standard port for this project
uvicorn src.main:app --host 127.0.0.1 --port 16543 --reload
```

---

## API Endpoints

### Health & Status

| Endpoint | Method | Response |
|----------|--------|----------|
| `/` | GET | `{"status": "ok", "service": "Keimai Voice Engine"}` |
| `/engine/status` | GET | `{"status": "ready" \| "dummy" \| "loading"}` |

### Voice Management

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/voices` | GET | List all voice packs |
| `/voices/import` | POST | Upload audio file (FormData) |
| `/voices/create` | POST | Create voice from uploaded files |
| `/voices/{id}` | PUT | Update voice metadata |
| `/voices/{id}` | DELETE | Delete voice pack |

### TTS Synthesis

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/tts/synthesize` | POST | Start synthesis job |
| `/jobs/stream` | WebSocket | Receive job progress updates |

### Output Files

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/outputs` | GET | List output filenames |
| `/outputs/{filename}` | GET | Serve audio file |
| `/outputs/{filename}` | DELETE | Delete output file |

---

## Engine Modes

The engine operates in two modes:

### REAL Mode
- Chatterbox TTS library loaded successfully
- Neural synthesis produces natural speech
- Status: `{"status": "ready"}`

### DUMMY Mode
- Chatterbox import failed
- Generates sine wave audio (440Hz + 554Hz chords)
- Useful for UI development without ML setup
- Status: `{"status": "dummy"}`

Check mode:
```bash
curl http://127.0.0.1:16543/engine/status
```

---

## Directory Structure

```
packages/engine/
├── src/
│   ├── main.py              # FastAPI app, CORS, static mounts
│   ├── api/
│   │   ├── routes.py        # All API endpoints
│   │   └── models.py        # Pydantic request/response models
│   ├── services/
│   │   ├── tts.py           # TTS synthesis (REAL or DUMMY)
│   │   ├── voice.py         # Voice pack creation
│   │   ├── jobs.py          # Job management + WebSocket
│   │   └── progress.py      # Progress tracking (experimental)
│   └── core/
│       ├── config.py        # Paths and settings
│       ├── audio.py         # Audio normalization (pydub)
│       └── filesystem.py    # File operations
├── requirements.txt
└── build.py                 # PyInstaller build script
```

---

## Data Storage

All data stored in `user_data/` relative to working directory:

```
user_data/
├── voices/{uuid}/
│   ├── manifest.json        # Voice metadata
│   ├── dataset/             # Normalized samples (22050Hz mono WAV)
│   └── spk_emb.pt           # Speaker embedding tensor
├── outputs/                 # Generated TTS audio
└── models/                  # Cached Chatterbox models
```

---

## WebSocket Protocol

Connect to `ws://127.0.0.1:16543/jobs/stream`

**Message Format (JSON)**:
```json
{
  "id": "uuid-string",
  "type": "synthesize",
  "status": "pending|processing|completed|failed",
  "progress": 0-100,
  "result": {"filename": "output_xyz.wav"},
  "error": "Error message if failed"
}
```

---

## Troubleshooting

| Issue | Cause | Solution |
|-------|-------|----------|
| "dummy" mode | Chatterbox not installed | Check requirements.txt, vendor directory |
| Audio normalization fails | pydub/ffmpeg issue | Install ffmpeg system-wide |
| WebSocket disconnects | Client timeout | Reconnect in frontend |
| Progress stuck | Async/thread issue | Check tts.py logs |

---

## Building for Production

```bash
# From packages/engine directory
python build.py
```

Output: `../../apps/desktop/src-tauri/binaries/engine.exe`
