# Developer Guide & Agent Context

This document helps developers and AI agents understand the **Keimai Voice Studio** codebase. For current implementation status and known bugs, see [CURRENT_STATE.md](./CURRENT_STATE.md).

## Quick Reference

| Item | Value |
|------|-------|
| **Backend URL** | `http://127.0.0.1:16543` |
| **Frontend Dev Port** | `16544` |
| **WebSocket Endpoint** | `ws://127.0.0.1:16543/jobs/stream` |
| **Data Directory** | `./user_data/` |
| **Engine Mode** | REAL (Chatterbox) or DUMMY (sine waves) |

---

## 1. Project Structure

The project is a Monorepo using `pnpm` workspaces.

### Complete File Tree

```
keimai-voice/
├── apps/desktop/                 # Tauri desktop app
│   ├── src/                      # React frontend
│   │   ├── App.tsx              # HashRouter setup
│   │   ├── main.tsx             # Entry point
│   │   ├── api/client.ts        # HTTP + WebSocket client
│   │   ├── pages/
│   │   │   ├── Synthesize.tsx   # Main TTS page (route: /)
│   │   │   ├── Voices.tsx       # Voice library (route: /voices)
│   │   │   ├── Dataset.tsx      # Voice wizard (route: /voices/new)
│   │   │   └── Library.tsx      # Output browser (route: /library)
│   │   └── components/
│   │       ├── Layout.tsx       # Sidebar + outlet
│   │       └── EngineStatusBadge.tsx
│   └── src-tauri/
│       ├── src/main.rs          # Sidecar launcher
│       └── binaries/            # engine.exe (production)
│
├── packages/
│   ├── engine/                   # Python FastAPI backend
│   │   └── src/
│   │       ├── main.py          # App setup, CORS, static mounts
│   │       ├── api/
│   │       │   ├── routes.py    # All API endpoints
│   │       │   └── models.py    # Pydantic/Job models
│   │       ├── services/
│   │       │   ├── tts.py       # TTS synthesis (REAL or DUMMY mode)
│   │       │   ├── voice.py     # Voice pack creation
│   │       │   ├── jobs.py      # Job management + WebSocket broadcast
│   │       │   └── progress.py  # Progress tracking (experimental)
│   │       └── core/
│   │           ├── config.py    # Paths: DATA_DIR, OUTPUTS_DIR, etc.
│   │           ├── audio.py     # Audio normalization via pydub
│   │           └── filesystem.py
│   │
│   ├── ui/                       # Shared React components
│   │   └── src/components/
│   │       ├── AudioRecorder.tsx # Microphone recording (WebM output)
│   │       ├── FileUploader.tsx  # Drag-drop file upload
│   │       ├── Waveform.tsx      # WaveSurfer.js wrapper
│   │       └── Button/Card/Input/Select.tsx  # M3 styled primitives
│   │
│   └── shared/                   # TypeScript type definitions
│       └── src/index.ts         # Zod schemas: VoicePack, Job, TtsRequest
│
└── user_data/                    # Runtime data (gitignored)
    ├── voices/{uuid}/
    │   ├── manifest.json        # Voice metadata
    │   ├── dataset/             # Normalized samples (22050Hz mono WAV)
    │   └── spk_emb.pt           # Speaker embedding tensor
    ├── outputs/                 # Generated TTS audio files
    └── models/                  # Cached Chatterbox models
```

### Key Technologies
- **Frontend**: React 18, Vite, TailwindCSS, Lucide React (Icons), React Router DOM (HashRouter).
- **Backend**: Python 3.11+, FastAPI, Uvicorn, Chatterbox TTS.
- **Desktop Shell**: Tauri (Rust) with sidecar pattern.
- **Inter-Process Communication (IPC)**:
    - **Development**: HTTP/WebSocket over `localhost:16543`.
    - **Production**: Sidecar pattern (Tauri manages the Python process).

## 2. User Flows & UI Interactions

### Flow Overview

```
+------------------+     +------------------+     +------------------+
|   1. SYNTHESIZE  |     |    2. VOICES     |     |   3. CREATE      |
|   (Main Page)    |     |   (Voice List)   |     |  (Voice Wizard)  |
|      Route: /    |     |  Route: /voices  |     | Route: /voices/new|
+------------------+     +------------------+     +------------------+
| - Select voice   |     | - View all       |     | Step 1: Name     |
| - Enter text     |     |   voices         |     | Step 2: Upload   |
| - Click Generate |     | - Play samples   |     |   samples        |
| - See waveform   |     | - Edit/Delete    |     | - Attest rights  |
| - Play result    |     |                  |     | - Build voice    |
+------------------+     +------------------+     +------------------+
        |                        |                        |
        v                        v                        v
+---------------------------------------------------------------+
|                    4. LIBRARY (Route: /library)                |
|    View all generated audio files, play, delete                |
+---------------------------------------------------------------+
```

### Flow A: Voice Cloning (Creating a Voice)

**Goal**: Create a custom voice model from user audio.

**Component**: `apps/desktop/src/pages/Dataset.tsx`
**Route**: `/voices/new`

#### Step 1: Naming
| UI Element | Type | Required | Purpose |
|------------|------|----------|---------|
| Voice Name | `<Input>` | Yes | Name for the voice pack |
| Description | `<textarea>` | No | Optional notes |
| Next Button | `<Button>` | - | Proceed to step 2 |

#### Step 2: Data Collection
| UI Element | Type | Purpose |
|------------|------|---------|
| AudioRecorder | Component | Record from microphone |
| FileUploader | Component | Upload WAV/MP3/OGG files |
| Waveform Preview | Component | Preview latest recording |
| File List | List items | Show all uploaded files |
| Attestation Checkbox | `<input>` | Legal consent (REQUIRED) |
| Build Voice Button | `<Button>` | Create voice pack |

**API Sequence**:
```
For each file (upload or recording):
  POST /voices/import
  Request: FormData(file)
  Response: { tempPath: string, filename: string, duration: number }

On "Build Voice" click:
  POST /voices/create
  Request: { name: string, files: string[], description?: string }
  Response: VoicePack object

  Then: Navigate to /voices
```

**Backend Processing** (in `voice.py`):
1. Generate UUID for voice_id
2. Create directory `user_data/voices/{uuid}/dataset/`
3. For each uploaded file:
   - Normalize to 22050Hz, mono, 16-bit WAV
   - Save as `sample_0.wav`, `sample_1.wav`, etc.
4. Generate speaker embedding → `spk_emb.pt`
5. Create `manifest.json` with metadata

### Flow B: Text-to-Speech Synthesis

**Goal**: Generate audio from text using a selected voice.

**Component**: `apps/desktop/src/pages/Synthesize.tsx`
**Route**: `/`

#### UI Elements
| Element | Type | Purpose |
|---------|------|---------|
| Voice Selector | `<Select>` | Choose trained voice |
| Text Input | `<textarea>` | Enter text to synthesize |
| Generate Button | `<Button>` | Trigger TTS synthesis |
| Progress Overlay | `<div>` | Show during processing |
| Waveform View | `<Waveform>` | Visualize generated audio |
| Audio Player | `<audio>` | Play generated audio |

#### State Variables in Synthesize.tsx
```typescript
text: string                    // Textarea value
status: 'idle' | JobStatus      // Current state
currentJob: Job | null          // Active job tracking
audioUrl: string | null         // URL to generated audio
voices: VoicePack[]             // Available voices
selectedVoiceId: string         // Selected voice UUID
```

#### API Sequence
```
On mount:
  GET /voices → Load voice list, auto-select first
  WS /jobs/stream → Connect for job updates

On "Generate" click:
  POST /tts/synthesize
  Request: { text, voiceId, params: { speed: 1.0, temperature: 0.7 } }
  Response: Job { id, status: "pending", progress: 0 }

WebSocket receives updates:
  { id, status: "processing", progress: 45 }
  { id, status: "completed", progress: 100, result: { filename: "output_xyz.wav" } }

On completion:
  Construct URL: http://127.0.0.1:16543/outputs/{filename}
  Display waveform and audio player
```

**Progress Milestones** (backend):
| Progress | Stage |
|----------|-------|
| 0-5% | Job created |
| 5-20% | Loading engine (may download models) |
| 20-90% | Running synthesis |
| 90-100% | Saving output |

### Flow C: Voice Library Management

**Component**: `apps/desktop/src/pages/Voices.tsx`
**Route**: `/voices`

| Action | UI Element | API Call |
|--------|-----------|----------|
| Play sample | Play icon button | Direct URL to sample file |
| Edit voice | Pencil icon | `PUT /voices/{id}` |
| Delete voice | Trash icon | `DELETE /voices/{id}` |
| Create new | "New Voice" button | Navigate to `/voices/new` |

### Flow D: Output Library

**Component**: `apps/desktop/src/pages/Library.tsx`
**Route**: `/library`

| Action | UI Element | API Call |
|--------|-----------|----------|
| List outputs | Grid of cards | `GET /outputs` |
| Play output | `<audio>` controls | Direct URL to file |
| Delete output | Trash icon | `DELETE /outputs/{filename}` |

## 3. API Reference (Engine)

**Base URL**: `http://127.0.0.1:16543`
**Source**: `packages/engine/src/api/routes.py`

### Health & Status

| Endpoint | Method | Response | Notes |
|----------|--------|----------|-------|
| `/` | GET | `{status: "ok", service: "Keimai Voice Engine"}` | Health check |
| `/engine/status` | GET | `{status: "ready" \| "dummy" \| "loading" \| "offline"}` | Check TTS engine mode |

### Voice Management

| Endpoint | Method | Request | Response |
|----------|--------|---------|----------|
| `GET /voices` | GET | - | `VoicePack[]` |
| `POST /voices/import` | POST | `FormData(file)` | `{tempPath, filename, duration}` |
| `POST /voices/create` | POST | `{name, files[], description?}` | `VoicePack` |
| `PUT /voices/{id}` | PUT | `{name?, description?}` | `VoicePack` |
| `DELETE /voices/{id}` | DELETE | - | 204 No Content |

### TTS Synthesis

| Endpoint | Method | Request | Response |
|----------|--------|---------|----------|
| `POST /tts/synthesize` | POST | `{text, voiceId, params?}` | `Job` |

### Jobs (WebSocket)

| Endpoint | Protocol | Description |
|----------|----------|-------------|
| `/jobs/stream` | WebSocket | Real-time job updates |

**WebSocket Message Format**:
```json
{
  "id": "uuid-string",
  "type": "synthesize",
  "status": "processing",
  "progress": 45,
  "result": null,
  "error": null
}
```

### Output Files

| Endpoint | Method | Response |
|----------|--------|----------|
| `GET /outputs` | GET | `string[]` (filenames) |
| `GET /outputs/{filename}` | GET | WAV audio binary |
| `DELETE /outputs/{filename}` | DELETE | 204 No Content |

### Static File Mounts (from main.py)
- `/outputs/*` → `user_data/outputs/`
- `/voice-samples/*` → `user_data/voices/`

---

## Data Types (from `packages/shared/src/index.ts`)

### VoicePack
```typescript
{
  id: string;           // UUID
  name: string;         // Display name
  description?: string; // Optional notes
  samples: string[];    // Audio sample filenames
  createdAt: number;    // Unix timestamp (seconds)
  engineCompat: string; // "chatterbox-v1"
  sampleRate: number;   // 22050
}
```

### Job
```typescript
{
  id: string;
  type: 'import' | 'build' | 'synthesize';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;     // 0-100
  result?: any;         // For TTS: { filename: string }
  error?: string;       // Error message if failed
}
```

### TtsRequest
```typescript
{
  text: string;         // Text to synthesize (min 1 char)
  voiceId: string;      // Voice pack UUID
  params?: {
    temperature?: number; // Default 0.7
    speed?: number;       // Default 1.0
  }
}
```

## 4. Engine Modes

The backend operates in two modes (see `packages/engine/src/services/tts.py`):

### REAL Mode (Chatterbox Available)
- Uses Chatterbox TTS library for neural synthesis
- Generates speaker embeddings from training audio
- Produces natural-sounding speech
- Status: `/engine/status` returns `"ready"`

### DUMMY Mode (Fallback)
- Activated when Chatterbox import fails
- Generates sine wave audio (440Hz + 554Hz chords)
- Speaker embedding creates zero tensor
- Status: `/engine/status` returns `"dummy"`

**Check Current Mode**:
```bash
curl http://127.0.0.1:16543/engine/status
# Returns: {"status": "ready"} or {"status": "dummy"}
```

**Why DUMMY mode?** The Chatterbox library requires specific dependencies. If not installed, the engine falls back to generating test audio so the UI can still be developed.

---

## 5. Troubleshooting & Debugging

### Quick Diagnostic Commands

```bash
# Health check
curl http://127.0.0.1:16543/

# Engine mode
curl http://127.0.0.1:16543/engine/status

# List voices
curl http://127.0.0.1:16543/voices

# List outputs
curl http://127.0.0.1:16543/outputs
```

### WebSocket Testing (Browser Console)
```javascript
const ws = new WebSocket('ws://127.0.0.1:16543/jobs/stream');
ws.onmessage = (e) => console.log(JSON.parse(e.data));
```

### Common Issues

| Issue | Possible Cause | Solution |
|-------|---------------|----------|
| "Connection Refused" | Engine not running | Start uvicorn on port 16543 |
| Engine shows "dummy" | Chatterbox not installed | Install ML dependencies |
| No voices available | Empty voices directory | Create a voice first |
| Voice creation fails | pydub/ffmpeg issue | Install ffmpeg, check audio.py |
| WebSocket disconnects | CORS or timeout | Check browser console |
| Silent synthesis output | DUMMY mode active | Install Chatterbox |
| Progress stuck | Thread blocking | Check tts.py async handling |

### Key Files to Check by Symptom

| Symptom | Check This File |
|---------|----------------|
| Synthesis fails | `packages/engine/src/services/tts.py` |
| Voice creation fails | `packages/engine/src/services/voice.py` |
| API errors | `packages/engine/src/api/routes.py` |
| Frontend errors | `apps/desktop/src/api/client.ts` |
| Job not updating | `packages/engine/src/services/jobs.py` |
| Audio normalization | `packages/engine/src/core/audio.py` |

### Verification Checklist
- [ ] **Engine**: `curl http://127.0.0.1:16543/` returns 200 OK
- [ ] **Engine Mode**: `/engine/status` returns `"ready"` (not `"dummy"`)
- [ ] **Frontend**: Main page loads without errors
- [ ] **Synthesis**: Clicking "Generate" produces audio

---

## 6. Architectural Implementation Notes

### State Management
- Frontend uses local React state (`useState`)
- No Redux/Context - backend is source of truth
- WebSocket for real-time job updates

### Filesystem Layout
```
user_data/
├── voices/{uuid}/
│   ├── manifest.json     # Voice metadata
│   ├── dataset/          # Normalized samples
│   │   ├── sample_0.wav
│   │   └── sample_1.wav
│   └── spk_emb.pt        # Speaker embedding (PyTorch tensor)
├── outputs/              # Generated TTS audio
│   └── output_*.wav
└── models/               # Cached Chatterbox models
```

### Security Model
- **Local-only**: Designed for single-user desktop use
- **No authentication**: Trust localhost connections
- **CORS**: Allows all origins (OK for dev, review for production)

### Thread Safety Concerns
- Global `tts_engine` in `tts.py` not thread-safe
- Global `jobs` dict in `jobs.py` not thread-safe
- Consider async locks for production

---

## 7. Component Reference

### Shared UI Components (`packages/ui/src/components/`)

| Component | Props | Output |
|-----------|-------|--------|
| `AudioRecorder` | `onRecordingComplete(blob)` | WebM Blob |
| `FileUploader` | `onFileSelect(file), accept?` | File object |
| `Waveform` | `url?, height?, onReady?` | WaveSurfer instance |
| `Button` | `variant?, size?` | M3 styled button |
| `Card` | children | M3 card container |
| `Input` | `label?` | M3 text input |
| `Select` | `label?, options[]` | M3 dropdown |

### Page Components (`apps/desktop/src/pages/`)

| Component | Route | Purpose |
|-----------|-------|---------|
| `Synthesize` | `/` | Main TTS generation |
| `Voices` | `/voices` | Voice library list |
| `Dataset` | `/voices/new` | Voice creation wizard |
| `Library` | `/library` | Output audio browser |
