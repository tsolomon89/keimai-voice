# Audio Recording Issue - Handoff Document

## Problem Summary
The voice recording feature in the AudioRecorder component produces silent/corrupt audio. Users can record, the waveform displays visual data, but playback produces no sound. Downloaded recording files are also silent.

**Important**: The user reports this was working before and then stopped. Other audio features in the app work correctly (existing recordings, TTS output from OLD voices).

**CONFIRMED**: Microphone works in Windows Voice Recorder - this is a BROWSER/CODE issue, not a system issue.

---

## CRITICAL UPDATE (Latest Session)

Another agent added:
- Diagnostic console logging for mimeType, audio tracks, data chunks
- Device selection dropdown (Settings button)
- "Download Raw" button to save blob directly
- Disabled echoCancellation, noiseSuppression, autoGainControl

**New finding**: User created a new voice "testte" from new recordings, and TTS output from that voice is ALSO SILENT. This confirms the recordings themselves contain no audio - the backend faithfully processes empty audio.

**Older recordings and voices still work** - This rules out backend/playback issues.

---

## Current State

### Files Modified (not committed)
- `packages/ui/src/components/AudioRecorder.tsx` - Recording component (heavily modified with logging)
- `packages/ui/src/components/Waveform.tsx` - Waveform display/playback
- `apps/desktop/src/pages/Dataset.tsx` - Page using AudioRecorder

### What Works
- Waveform displays visual data (WaveSurfer can decode the blob)
- Play button triggers playback (cursor moves across waveform)
- **OLD** recordings and TTS outputs work perfectly
- Backend audio processing works for uploaded files

### What Doesn't Work
- No audio output during playback (Windows mixer shows no activity)
- Downloaded recording files have no sound
- Recording blob appears to contain data but no actual audio
- **NEW voices created from new recordings produce silent TTS**

---

## Technical Details

### Recording Flow
1. `navigator.mediaDevices.getUserMedia({ audio: true })` - Gets audio stream
2. `new MediaRecorder(stream, { mimeType })` - Creates recorder
3. `ondataavailable` collects chunks into array
4. `onstop` creates Blob from chunks with mimeType
5. Blob URL passed to Waveform component for display/playback

### Key Files
- **AudioRecorder.tsx** (`packages/ui/src/components/`)
  - Handles recording via MediaRecorder API
  - Creates blob URL for playback
  - Currently uses WaveSurfer for playback (was native `<audio>`)

- **Waveform.tsx** (`packages/ui/src/components/`)
  - WaveSurfer.js wrapper component
  - Displays waveform and handles playback
  - Has abort error handling for React StrictMode

- **Dataset.tsx** (`apps/desktop/src/pages/`)
  - Uses AudioRecorder for voice sample collection
  - Has preview waveform below recorder

### Backend Conversion
- `packages/engine/src/core/audio.py` - `normalize_audio()` function
- Uses pydub + ffmpeg to convert webm to WAV
- Converts to 22050Hz mono 16-bit

---

## What We Tried

### 1. MIME Type Fix
**Theory**: Browser uses different codec than what we specified in Blob
**Change**: Used `mediaRecorder.mimeType` instead of hardcoded `audio/webm;codecs=opus`
**Result**: Still silent

### 2. Explicit Opus Codec Request
**Theory**: Request specific codec for ffmpeg compatibility
**Change**: Added `MediaRecorder.isTypeSupported()` check to request opus
**Result**: Still silent

### 3. WaveSurfer for Playback
**Theory**: Native `<audio>` can't decode format, but WaveSurfer (Web Audio API) can
**Change**: Replaced `<audio>` with Waveform component for playback
**Result**: Waveform shows, cursor moves, but NO AUDIO OUTPUT

### 4. Fixed React StrictMode Abort Errors
**Change**: Added try-catch for AbortError in Waveform load/destroy
**Result**: Errors gone, but still no audio

### 5. Fixed URL Lifecycle
**Theory**: Blob URL being revoked during StrictMode remount
**Change**: Track URL in ref, only revoke on actual change
**Result**: Errors gone, but still no audio

---

## Key Observations

1. **Waveform shows data** - This means WaveSurfer's Web Audio API CAN decode the blob and extract waveform data
2. **Cursor moves during play** - WaveSurfer thinks it's playing
3. **No mixer activity** - Browser isn't outputting any audio
4. **Downloaded file silent** - The blob itself contains no playable audio

The combination of "waveform shows" + "no audio" is strange. If Web Audio can decode it for visualization, it should be able to play it.

---

## Possible Root Causes (Not Yet Tested)

1. **Windows/Chrome update** changed default MediaRecorder codec to something incompatible
2. **Audio context suspended** - Need to explicitly resume AudioContext
3. **Blob assembly issue** - Chunks are visual data only, not audio
4. **Codec mismatch** - MediaRecorder uses video codec with audio track empty

---

## Suggested Next Steps

### CRITICAL FIRST STEP - Test Microphone Outside App
1. Open Windows Voice Recorder (or any other recording app)
2. Record a few seconds of audio
3. Play it back
4. **If silent in Voice Recorder too**: Microphone/driver issue, not code issue
5. **If works in Voice Recorder**: Browser/code issue

### If Microphone Works Elsewhere
1. **Test in different browser**: Try Firefox or Edge to isolate Chrome-specific issues
2. **Check Chrome microphone permissions**: Settings > Privacy > Microphone
3. **Check console logs**: The current code has extensive logging - check what mimeType and audio track info shows
4. **Test with timeslice**: Try `mediaRecorder.start(1000)` to get data chunks during recording, not just at end

### Code-Level Debugging
1. **Check browser's actual codec**: Console should show `[AudioRecorder] Resolved mimeType: ...`
2. **Verify audio track exists**: Console should show `[AudioRecorder] Audio Track 0 settings: ...`
3. **Check data size**: Console shows `Data available: X bytes` - if X is very small, audio isn't being captured
4. **Test original code**: `git stash` and rebuild to test if original code works

---

## Git Commands to Restore Original

```bash
# Stash current changes
git stash

# Rebuild UI package
pnpm --filter @keimai/ui build

# Test recording with original code
# If it works, something in our changes broke it
# If it doesn't work, external factor (browser/OS update)

# Restore changes
git stash pop
```

---

---

## Current Diagnostic Logging

The AudioRecorder now logs (check browser console):
- `[AudioRecorder] Starting recording with constraints: {...}`
- `[AudioRecorder] Requesting mimeType: "audio/webm;codecs=opus"`
- `[AudioRecorder] Created MediaRecorder. Resolved mimeType: "..."`
- `[AudioRecorder] Audio Track 0 settings: {...}` (sample rate, channel count, device ID)
- `[AudioRecorder] Audio Track 0 readyState: "live"` (should be "live")
- `[AudioRecorder] Using device: "Microphone Name"`
- `[AudioRecorder] Data available: X bytes` (on each chunk)

**What to look for:**
- If `readyState` is not "live", the audio track isn't active
- If data chunks are very small (< 1000 bytes for several seconds), no audio is being captured
- If device name is wrong, wrong microphone selected

---

## Contact
This issue was being debugged in a Claude Code session. The changes are in the working directory but not committed.
