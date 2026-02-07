# Current Implementation State

This document tracks what's working, what's stubbed, and known bugs. Last updated based on code review.

---

## Feature Status

### Working Features

| Feature | Component | Status | Notes |
|---------|-----------|--------|-------|
| **UI Navigation** | Layout.tsx | Working | All routes functional, sidebar navigation works |
| **Voice Upload** | routes.py | Working | Files upload via FormData, stored in temp dir |
| **Audio Normalization** | audio.py | Working | Converts to 22050Hz mono 16-bit WAV via pydub |
| **Voice Pack Creation** | voice.py | Working | Creates manifest.json, saves normalized samples |
| **Voice CRUD** | routes.py | Working | List/Update/Delete operations functional |
| **TTS Job Creation** | routes.py | Working | Creates job, returns ID immediately |
| **WebSocket Progress** | jobs.py | Working | Real-time job updates broadcast to all clients |
| **Output File Serving** | main.py | Working | Static files served via FastAPI mount |
| **Output CRUD** | routes.py | Working | List/Delete operations functional |
| **Engine Status Check** | routes.py | Working | Reports ready/dummy/loading/offline |
| **Waveform Display** | Waveform.tsx | Working | WaveSurfer.js visualization |
| **Audio Recording** | AudioRecorder.tsx | Working | Records via MediaRecorder API |
| **File Upload UI** | FileUploader.tsx | Working | Drag-drop and click-to-select |

### Partially Working

| Feature | Issue | Impact |
|---------|-------|--------|
| **Voice Embedding** | May silently fail; voice creation continues | Synthesis uses reference audio fallback |
| **Voice Creation Wizard** | Step 3 exists in code but never reached | No post-creation feedback |
| **Progress Messages** | Generic ("Initial Setup", "Finalizing") | Not tied to actual backend stages |

### Stubbed / Not Implemented

| Feature | Current Behavior | Intended Behavior |
|---------|-----------------|-------------------|
| **TTS Synthesis (DUMMY mode)** | Generates sine waves (440Hz+554Hz) | Should use neural TTS |
| **Voice Training** | Just generates speaker embedding | Real fine-tuning not implemented |
| **Temperature/Speed Params** | Hardcoded in frontend, ignored by backend | Should affect synthesis output |
| **Settings Page** | Placeholder only | GPU selection, model config, etc. |
| **Audio Download** | Must right-click on player | Should have download button |
| **Job Persistence** | In-memory only, lost on restart | Should persist to disk/DB |

---

## Known Bugs

### Critical

| Bug | Location | Description | Impact |
|-----|----------|-------------|--------|
| **Memory Leak** | Dataset.tsx | `URL.createObjectURL()` on every render without cleanup | Browser memory grows |
| **Thread Safety** | tts.py, jobs.py | Global `tts_engine` and `jobs` dict not thread-safe | Race conditions possible |
| **Bare Exceptions** | Multiple services | `except:` clauses swallow all errors silently | Hard to debug failures |

### High Priority

| Bug | Location | Description |
|-----|----------|-------------|
| **No Error UI** | All pages | Errors only logged to console, user sees nothing |
| **WebM Format** | AudioRecorder.tsx | Outputs WebM but backend normalizes (may fail on some systems) |
| **Timer Leak** | AudioRecorder.tsx | Timer interval may not clear on unmount during active recording |
| **Sample Playback** | Voices.tsx | Only plays first sample (`voice.samples[0]`), hardcoded |

### Medium Priority

| Bug | Location | Description |
|-----|----------|-------------|
| **No File Validation** | FileUploader.tsx | 10MB limit shown but not enforced |
| **No Duration Validation** | AudioRecorder.tsx | "15-30 seconds" recommended but not enforced |
| **Waveform No Error State** | Waveform.tsx | Invalid URLs fail silently |
| **Progress Stuck** | tts.py | tqdm patching may not work in all async contexts |

### Low Priority

| Bug | Location | Description |
|-----|----------|-------------|
| **CORS Too Permissive** | main.py | Allows all origins (fine for dev) |
| **No Job Cleanup** | jobs.py | Old jobs accumulate in memory |
| **Hardcoded Device** | config.py | CPU only, no GPU option |

---

## Missing MVP Features

### UI/UX

- [ ] Error toast/notification system
- [ ] Loading spinners on async operations
- [ ] Confirmation dialogs before destructive actions
- [ ] File validation feedback (size, duration, format)
- [ ] Audio download button in Library
- [ ] Minimum recording duration enforcement
- [ ] Browser microphone permission UI

### Backend

- [ ] Real voice training/fine-tuning
- [ ] GPU device selection
- [ ] Job persistence (survive restart)
- [ ] Rate limiting on WebSocket
- [ ] Proper logging throughout services
- [ ] Audio quality validation

### Settings Page (not implemented)

- [ ] Model selection (when multiple available)
- [ ] Device selection (CPU/GPU)
- [ ] Audio output format settings
- [ ] Cache management (clear models)
- [ ] Data directory configuration

---

## Engine Mode Status

Check current mode: `curl http://127.0.0.1:16543/engine/status`

| Mode | Status Response | TTS Behavior | Embedding Behavior |
|------|-----------------|--------------|-------------------|
| **REAL** | `{"status": "ready"}` | Neural synthesis via Chatterbox | Real speaker embedding |
| **DUMMY** | `{"status": "dummy"}` | Sine wave audio (440Hz+554Hz) | Zero tensor |
| **Loading** | `{"status": "loading"}` | N/A (wait) | N/A |
| **Offline** | Connection refused | N/A | N/A |

To enable REAL mode:
1. Install dependencies: `pip install -r requirements.txt` (includes `chatterbox-tts`)
2. Start engine: `uvicorn src.main:app --port 16543`
3. First synthesis will download models from HuggingFace (~1-2GB)

---

## Data Integrity Notes

### Voice Pack Structure

```
user_data/voices/{uuid}/
├── manifest.json     # REQUIRED - voice metadata
├── dataset/          # REQUIRED - at least one sample
│   └── sample_0.wav  # 22050Hz, mono, 16-bit WAV
└── spk_emb.pt        # OPTIONAL - embedding may fail silently
```

If `spk_emb.pt` is missing:
- Synthesis will use reference audio from `dataset/` directly
- Quality may be lower than with embedding

### Output File Naming

- Pattern: `output_{uuid}.wav`
- Location: `user_data/outputs/`
- Format: 22050Hz, mono, 16-bit WAV
- No metadata stored (creation time only from filesystem)

---

## Debugging Checklist

### "Synthesis produces weird audio"
1. Check `/engine/status` - if "dummy", it's expected sine waves
2. Check `user_data/voices/{id}/spk_emb.pt` exists
3. Check voice has at least one valid sample in `dataset/`

### "Voice creation succeeds but voice doesn't work"
1. Check `manifest.json` exists and has valid JSON
2. Check `samples` array in manifest is not empty
3. Check audio files actually exist in `dataset/`

### "WebSocket not receiving updates"
1. Open browser DevTools Network tab, filter WS
2. Check connection to `/jobs/stream` is established
3. Check for CORS errors in console

### "Frontend shows loading forever"
1. Check backend is running on port 16543
2. Check `/engine/status` response
3. Check job status in browser console (client.ts logs)

---

## Code Quality Notes

### Services That Need Refactoring

| File | Issue |
|------|-------|
| `tts.py` | tqdm patching is fragile; global state |
| `jobs.py` | No persistence; bare exceptions |
| `voice.py` | Silent failures on embedding |
| `audio.py` | Good, but needs better error messages |

### Components That Need Work

| File | Issue |
|------|-------|
| `Dataset.tsx` | Memory leak; step 3 unreachable |
| `AudioRecorder.tsx` | Timer cleanup; no validation |
| `Synthesize.tsx` | Hardcoded params; minimal error handling |
