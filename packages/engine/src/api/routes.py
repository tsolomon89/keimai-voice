from fastapi import APIRouter, UploadFile, File, Form, WebSocket, WebSocketDisconnect, HTTPException, BackgroundTasks, Query
from fastapi.responses import FileResponse
from typing import List, Optional
from pydantic import BaseModel
from src.core.config import OUTPUTS_DIR
from src.core.audio import save_upload
from src.services.voice import create_voice_pack
from src.api.models import TtsRequest, JobStatus
from src.services.tts import run_synthesis
from src.services.jobs import create_job, websocket_clients
import uuid
import shutil

router = APIRouter()

# --- Models ---
class VoiceCreateRequest(BaseModel):
    name: str
    description: str = ""
    files: List[str]

# --- Routes ---

@router.post("/voices/import")
async def import_voice_clip(file: UploadFile = File(...)):
    """
    Accepts an audio file upload.
    Saves it to a temp directory and returns the path manifest.
    """
    try:
        temp_path = save_upload(file.file, file.filename)
        return {
            "tempPath": temp_path,
            "filename": file.filename,
            "duration": 0
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/voices/create")
async def create_voice(req: VoiceCreateRequest):
    """
    Takes a list of temp file paths, normalizes them, and creates a VoicePack.
    """
    try:
        manifest = create_voice_pack(req.name, req.files)
        return manifest
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/voices")
async def list_voices():
    from src.core.filesystem import VOICES_DIR
    import json
    
    voices = []
    if VOICES_DIR.exists():
        for voice_dir in VOICES_DIR.iterdir():
            if voice_dir.is_dir():
                manifest_path = voice_dir / "manifest.json"
                if manifest_path.exists():
                    try:
                        with open(manifest_path, "r") as f:
                            voices.append(json.load(f))
                    except:
                        pass
    return voices

@router.post("/tts/synthesize")
async def synthesize(req: TtsRequest, background_tasks: BackgroundTasks):
    job = await create_job("tts")
    background_tasks.add_task(run_synthesis, job.id, req.text, req.voiceId)
    return job

@router.websocket("/jobs/stream")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    websocket_clients.add(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        websocket_clients.remove(websocket)

@router.get("/outputs")
async def list_outputs():
    files = []
    if OUTPUTS_DIR.exists():
        for f in OUTPUTS_DIR.glob("*.wav"):
            files.append(f.name)
    return files
@router.delete("/voices/{voice_id}")
async def delete_voice(voice_id: str):
    from src.core.filesystem import VOICES_DIR
    voice_dir = VOICES_DIR / voice_id
    if voice_dir.exists() and voice_dir.is_dir():
        try:
            shutil.rmtree(voice_dir)
            return {"status": "deleted", "id": voice_id}
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))
    raise HTTPException(status_code=404, detail="Voice not found")

class VoiceUpdateRequest(BaseModel):
    name: str = None
    description: str = None

@router.put("/voices/{voice_id}")
async def update_voice(voice_id: str, req: VoiceUpdateRequest):
    from src.core.filesystem import VOICES_DIR
    import json
    
    voice_dir = VOICES_DIR / voice_id
    manifest_path = voice_dir / "manifest.json"
    
    if not manifest_path.exists():
        raise HTTPException(status_code=404, detail="Voice not found")
        
    try:
        with open(manifest_path, "r") as f:
            data = json.load(f)
            
        if req.name:
            data["name"] = req.name
        if req.description is not None:
            data["description"] = req.description
            
        with open(manifest_path, "w") as f:
            json.dump(data, f, indent=2)
            
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/outputs/{filename}")
async def delete_output(filename: str):
    file_path = OUTPUTS_DIR / filename
    if file_path.exists():
        try:
            file_path.unlink()
            return {"status": "deleted", "filename": filename}
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))
    raise HTTPException(status_code=404, detail="File not found")

@router.get("/engine/status")
async def engine_status():
    from src.services.tts import tts_engine, ChatterboxTTS

    # Determine status based on Chatterbox availability and engine state
    # "ready" = Chatterbox importable, will load on first synthesis
    # "dummy" = Fallback mode (no neural TTS)
    # "offline" = No TTS backend available

    if tts_engine == "DUMMY":
        status = "dummy"
    elif tts_engine is not None:
        status = "ready"
    elif ChatterboxTTS is not None:
        # Chatterbox is importable but not yet loaded - still ready to use
        status = "ready"
    else:
        status = "offline"

    # Check if chatterbox package is available
    has_chatterbox = ChatterboxTTS is not None

    return {
        "status": status,
        "backend": "neural" if has_chatterbox else "fallback",
        "loaded": tts_engine is not None and tts_engine != "DUMMY"
    }

# ==================== Model Management Routes ====================

@router.get("/models/status")
async def get_model_status():
    """Get current model status and information"""
    from src.services.tts import get_model_status
    return get_model_status()

@router.get("/models/check-update")
async def check_model_update():
    """Check if a newer model version is available"""
    from src.services.tts import MODEL_VERSION
    # For now, we don't have a remote version check
    # This could be expanded to check HuggingFace API
    return {
        "current_version": MODEL_VERSION,
        "latest_version": MODEL_VERSION,
        "update_available": False
    }

@router.post("/models/download")
async def download_models(background_tasks: BackgroundTasks):
    """Trigger model download from HuggingFace"""
    from src.services.tts import download_model_with_progress
    job = await create_job("model_download")
    background_tasks.add_task(download_model_with_progress, job.id)
    return job

@router.delete("/models/cache")
async def clear_model_cache():
    """Clear downloaded model cache"""
    from src.services.tts import clear_model_cache as clear_cache
    freed_mb = clear_cache()
    return {
        "status": "cleared",
        "freed_mb": freed_mb
    }


# ==================== Voice Editor / Audio Processing Routes ====================

class EQBandRequest(BaseModel):
    frequency: float
    gain: float
    q: float
    filter_type: str = "peak"

class NoiseReductionRequest(BaseModel):
    enabled: bool = False
    strength: float = 50.0
    spectral_floor: float = -80.0
    prop_decrease: float = 0.8
    n_fft: int = 2048
    n_thresh: float = 1.5
    time_smoothing_ms: float = 10.0
    freq_smoothing_hz: float = 100.0

class EQRequest(BaseModel):
    enabled: bool = False
    bands: List[EQBandRequest] = []

class LevelsRequest(BaseModel):
    enabled: bool = False
    normalize_enabled: bool = True
    target_lufs: float = -16.0
    compression_enabled: bool = False
    threshold: float = -20.0
    ratio: float = 4.0
    attack_ms: float = 10.0
    release_ms: float = 100.0
    knee: float = 6.0
    makeup_gain: float = 0.0
    limiter_enabled: bool = False
    limiter_ceiling: float = -1.0

class ProcessSampleRequest(BaseModel):
    noise_reduction: NoiseReductionRequest = None
    eq: EQRequest = None
    levels: LevelsRequest = None


@router.get("/voices/{voice_id}")
async def get_voice(voice_id: str):
    """Get full voice details including sample metadata."""
    from src.core.filesystem import VOICES_DIR
    import json

    voice_dir = VOICES_DIR / voice_id
    manifest_path = voice_dir / "manifest.json"

    if not manifest_path.exists():
        raise HTTPException(status_code=404, detail="Voice not found")

    try:
        with open(manifest_path, "r") as f:
            data = json.load(f)

        # Add sample metadata
        dataset_dir = voice_dir / "dataset"
        backup_dir = voice_dir / "backups"
        sample_metadata = []

        for sample in data.get("samples", []):
            sample_path = dataset_dir / sample
            has_backup = (backup_dir / sample).exists() if backup_dir.exists() else False

            meta = {
                "filename": sample,
                "processed": has_backup,
                "hasBackup": has_backup,
            }

            # Get duration if file exists
            if sample_path.exists():
                try:
                    from src.services.audio_processor import analyze_audio
                    analysis = analyze_audio(str(sample_path))
                    if analysis.get("success"):
                        meta["duration"] = analysis.get("duration", 0)
                except:
                    pass

            sample_metadata.append(meta)

        data["sampleMetadata"] = sample_metadata
        return data

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/voices/{voice_id}/samples/{sample_idx}/analyze")
async def analyze_sample(voice_id: str, sample_idx: int):
    """Analyze a voice sample and return audio statistics."""
    from src.core.filesystem import VOICES_DIR
    from src.services.audio_processor import analyze_audio
    import json

    voice_dir = VOICES_DIR / voice_id
    manifest_path = voice_dir / "manifest.json"

    if not manifest_path.exists():
        raise HTTPException(status_code=404, detail="Voice not found")

    try:
        with open(manifest_path, "r") as f:
            data = json.load(f)

        samples = data.get("samples", [])
        if sample_idx < 0 or sample_idx >= len(samples):
            raise HTTPException(status_code=404, detail="Sample not found")

        sample_path = voice_dir / "dataset" / samples[sample_idx]

        if not sample_path.exists():
            raise HTTPException(status_code=404, detail="Sample file not found")

        result = analyze_audio(str(sample_path))

        if not result.get("success"):
            raise HTTPException(status_code=500, detail=result.get("error", "Analysis failed"))

        return result

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/voices/{voice_id}/samples/{sample_idx}/process")
async def process_sample(voice_id: str, sample_idx: int, req: ProcessSampleRequest):
    """Apply audio processing to a sample."""
    from src.core.filesystem import VOICES_DIR
    from src.services.audio_processor import (
        process_audio, create_backup,
        NoiseReductionParams, EQParams, EQBand, LevelsParams
    )
    import json

    voice_dir = VOICES_DIR / voice_id
    manifest_path = voice_dir / "manifest.json"

    if not manifest_path.exists():
        raise HTTPException(status_code=404, detail="Voice not found")

    try:
        with open(manifest_path, "r") as f:
            data = json.load(f)

        samples = data.get("samples", [])
        if sample_idx < 0 or sample_idx >= len(samples):
            raise HTTPException(status_code=404, detail="Sample not found")

        sample_filename = samples[sample_idx]
        sample_path = voice_dir / "dataset" / sample_filename

        if not sample_path.exists():
            raise HTTPException(status_code=404, detail="Sample file not found")

        # Create backup before processing
        backup_path = create_backup(voice_dir, sample_filename)

        # Convert request to processing params
        noise_params = None
        if req.noise_reduction:
            noise_params = NoiseReductionParams(
                enabled=req.noise_reduction.enabled,
                strength=req.noise_reduction.strength,
                spectral_floor=req.noise_reduction.spectral_floor,
                prop_decrease=req.noise_reduction.prop_decrease,
                n_fft=req.noise_reduction.n_fft,
                n_thresh=req.noise_reduction.n_thresh,
                time_smoothing_ms=req.noise_reduction.time_smoothing_ms,
                freq_smoothing_hz=req.noise_reduction.freq_smoothing_hz,
            )

        eq_params = None
        if req.eq:
            bands = [
                EQBand(
                    frequency=b.frequency,
                    gain=b.gain,
                    q=b.q,
                    filter_type=b.filter_type
                )
                for b in req.eq.bands
            ]
            eq_params = EQParams(enabled=req.eq.enabled, bands=bands)

        levels_params = None
        if req.levels:
            levels_params = LevelsParams(
                enabled=req.levels.enabled,
                normalize_enabled=req.levels.normalize_enabled,
                target_lufs=req.levels.target_lufs,
                compression_enabled=req.levels.compression_enabled,
                threshold=req.levels.threshold,
                ratio=req.levels.ratio,
                attack_ms=req.levels.attack_ms,
                release_ms=req.levels.release_ms,
                knee=req.levels.knee,
                makeup_gain=req.levels.makeup_gain,
                limiter_enabled=req.levels.limiter_enabled,
                limiter_ceiling=req.levels.limiter_ceiling,
            )

        # Process audio (in-place, output to same path)
        result = process_audio(
            str(sample_path),
            str(sample_path),
            noise_params=noise_params,
            eq_params=eq_params,
            levels_params=levels_params,
        )

        if not result.success:
            raise HTTPException(status_code=500, detail=result.error or "Processing failed")

        return {
            "success": True,
            "sample": sample_filename,
            "backup_path": str(backup_path),
            "stats": result.stats
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/voices/{voice_id}/samples/{sample_idx}/revert")
async def revert_sample(voice_id: str, sample_idx: int):
    """Restore a sample from its backup."""
    from src.core.filesystem import VOICES_DIR
    from src.services.audio_processor import restore_from_backup
    import json

    voice_dir = VOICES_DIR / voice_id
    manifest_path = voice_dir / "manifest.json"

    if not manifest_path.exists():
        raise HTTPException(status_code=404, detail="Voice not found")

    try:
        with open(manifest_path, "r") as f:
            data = json.load(f)

        samples = data.get("samples", [])
        if sample_idx < 0 or sample_idx >= len(samples):
            raise HTTPException(status_code=404, detail="Sample not found")

        sample_filename = samples[sample_idx]

        if restore_from_backup(voice_dir, sample_filename):
            return {"success": True, "sample": sample_filename}
        else:
            raise HTTPException(status_code=404, detail="No backup found for this sample")

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/voices/{voice_id}/process-all")
async def process_all_samples(voice_id: str, req: ProcessSampleRequest, background_tasks: BackgroundTasks):
    """Process all samples in a voice pack (background job)."""
    from src.core.filesystem import VOICES_DIR
    import json

    voice_dir = VOICES_DIR / voice_id
    manifest_path = voice_dir / "manifest.json"

    if not manifest_path.exists():
        raise HTTPException(status_code=404, detail="Voice not found")

    try:
        with open(manifest_path, "r") as f:
            data = json.load(f)

        samples = data.get("samples", [])

        if not samples:
            raise HTTPException(status_code=400, detail="No samples to process")

        # Create a job for batch processing
        job = await create_job("audio_process_batch")

        # Run processing in background
        async def process_batch():
            from src.services.audio_processor import (
                process_audio, create_backup,
                NoiseReductionParams, EQParams, EQBand, LevelsParams
            )
            from src.services.jobs import update_job

            # Convert request to params (same as single sample)
            noise_params = None
            if req.noise_reduction:
                noise_params = NoiseReductionParams(
                    enabled=req.noise_reduction.enabled,
                    strength=req.noise_reduction.strength,
                    spectral_floor=req.noise_reduction.spectral_floor,
                    prop_decrease=req.noise_reduction.prop_decrease,
                    n_fft=req.noise_reduction.n_fft,
                    n_thresh=req.noise_reduction.n_thresh,
                    time_smoothing_ms=req.noise_reduction.time_smoothing_ms,
                    freq_smoothing_hz=req.noise_reduction.freq_smoothing_hz,
                )

            eq_params = None
            if req.eq:
                bands = [
                    EQBand(
                        frequency=b.frequency,
                        gain=b.gain,
                        q=b.q,
                        filter_type=b.filter_type
                    )
                    for b in req.eq.bands
                ]
                eq_params = EQParams(enabled=req.eq.enabled, bands=bands)

            levels_params = None
            if req.levels:
                levels_params = LevelsParams(
                    enabled=req.levels.enabled,
                    normalize_enabled=req.levels.normalize_enabled,
                    target_lufs=req.levels.target_lufs,
                    compression_enabled=req.levels.compression_enabled,
                    threshold=req.levels.threshold,
                    ratio=req.levels.ratio,
                    attack_ms=req.levels.attack_ms,
                    release_ms=req.levels.release_ms,
                    knee=req.levels.knee,
                    makeup_gain=req.levels.makeup_gain,
                    limiter_enabled=req.levels.limiter_enabled,
                    limiter_ceiling=req.levels.limiter_ceiling,
                )

            processed = 0
            errors = []

            for i, sample_filename in enumerate(samples):
                sample_path = voice_dir / "dataset" / sample_filename

                if not sample_path.exists():
                    errors.append(f"Sample not found: {sample_filename}")
                    continue

                try:
                    # Create backup
                    create_backup(voice_dir, sample_filename)

                    # Process
                    result = process_audio(
                        str(sample_path),
                        str(sample_path),
                        noise_params=noise_params,
                        eq_params=eq_params,
                        levels_params=levels_params,
                    )

                    if result.success:
                        processed += 1
                    else:
                        errors.append(f"{sample_filename}: {result.error}")

                except Exception as e:
                    errors.append(f"{sample_filename}: {str(e)}")

                # Update progress
                progress = (i + 1) / len(samples)
                await update_job(job.id, JobStatus.PROCESSING, progress=progress)

            # Complete job
            final_status = JobStatus.COMPLETED if not errors else JobStatus.COMPLETED
            await update_job(job.id, final_status, result={
                "processed": processed,
                "total": len(samples),
                "errors": errors
            })

        background_tasks.add_task(process_batch)

        return job

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ==================== Additional Voice Editor Endpoints ====================

class NoisePreviewRequest(BaseModel):
    strength: float = 50.0
    spectral_floor: Optional[float] = -80.0
    prop_decrease: Optional[float] = 0.8
    n_fft: Optional[int] = 2048


class SilenceDetectRequest(BaseModel):
    threshold_db: Optional[float] = -40.0
    min_silence_ms: Optional[float] = 100.0
    padding_ms: Optional[float] = 50.0


class SilenceTrimRequest(BaseModel):
    threshold_db: Optional[float] = -40.0
    padding_ms: Optional[float] = 50.0


@router.post("/voices/{voice_id}/samples/{sample_idx}/preview-noise")
async def preview_noise(voice_id: str, sample_idx: int, req: NoisePreviewRequest):
    """Generate a quick preview of noise reduction (first 5 seconds)."""
    from src.core.filesystem import VOICES_DIR
    from src.services.audio_processor import generate_noise_preview, NoiseReductionParams
    import json

    voice_dir = VOICES_DIR / voice_id
    manifest_path = voice_dir / "manifest.json"

    if not manifest_path.exists():
        raise HTTPException(status_code=404, detail="Voice not found")

    try:
        with open(manifest_path, "r") as f:
            data = json.load(f)

        samples = data.get("samples", [])
        if sample_idx < 0 or sample_idx >= len(samples):
            raise HTTPException(status_code=404, detail="Sample not found")

        sample_path = voice_dir / "dataset" / samples[sample_idx]

        if not sample_path.exists():
            raise HTTPException(status_code=404, detail="Sample file not found")

        # Create temp file for preview
        preview_dir = voice_dir / "previews"
        preview_dir.mkdir(exist_ok=True)
        preview_path = preview_dir / f"noise_preview_{sample_idx}.wav"

        # Generate preview
        params = NoiseReductionParams(
            enabled=True,
            strength=req.strength,
            spectral_floor=req.spectral_floor or -80.0,
            prop_decrease=req.prop_decrease or 0.8,
            n_fft=req.n_fft or 2048,
        )

        result = generate_noise_preview(
            str(sample_path),
            str(preview_path),
            params,
            max_duration=5.0
        )

        if not result.get("success"):
            raise HTTPException(status_code=500, detail=result.get("error", "Preview failed"))

        # Return URL to preview file (uses /voice-samples static mount)
        return {
            "success": True,
            "preview_url": f"/voice-samples/{voice_id}/previews/noise_preview_{sample_idx}.wav",
            "duration": result.get("duration", 0)
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/voices/{voice_id}/samples/{sample_idx}/detect-silence")
async def detect_silence_endpoint(voice_id: str, sample_idx: int, req: SilenceDetectRequest = None):
    """Detect silence regions in a sample."""
    from src.core.filesystem import VOICES_DIR
    from src.services.audio_processor import detect_silence
    import json

    if req is None:
        req = SilenceDetectRequest()

    voice_dir = VOICES_DIR / voice_id
    manifest_path = voice_dir / "manifest.json"

    if not manifest_path.exists():
        raise HTTPException(status_code=404, detail="Voice not found")

    try:
        with open(manifest_path, "r") as f:
            data = json.load(f)

        samples = data.get("samples", [])
        if sample_idx < 0 or sample_idx >= len(samples):
            raise HTTPException(status_code=404, detail="Sample not found")

        sample_path = voice_dir / "dataset" / samples[sample_idx]

        if not sample_path.exists():
            raise HTTPException(status_code=404, detail="Sample file not found")

        result = detect_silence(
            str(sample_path),
            threshold_db=req.threshold_db or -40.0,
            min_silence_ms=req.min_silence_ms or 100.0,
            padding_ms=req.padding_ms or 50.0
        )

        if not result.get("success"):
            raise HTTPException(status_code=500, detail=result.get("error", "Detection failed"))

        return result

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/voices/{voice_id}/samples/{sample_idx}/trim-silence")
async def trim_silence_endpoint(voice_id: str, sample_idx: int, req: SilenceTrimRequest = None):
    """Trim silence from the beginning and end of a sample."""
    from src.core.filesystem import VOICES_DIR
    from src.services.audio_processor import trim_silence, create_backup
    import json

    if req is None:
        req = SilenceTrimRequest()

    voice_dir = VOICES_DIR / voice_id
    manifest_path = voice_dir / "manifest.json"

    if not manifest_path.exists():
        raise HTTPException(status_code=404, detail="Voice not found")

    try:
        with open(manifest_path, "r") as f:
            data = json.load(f)

        samples = data.get("samples", [])
        if sample_idx < 0 or sample_idx >= len(samples):
            raise HTTPException(status_code=404, detail="Sample not found")

        sample_filename = samples[sample_idx]
        sample_path = voice_dir / "dataset" / sample_filename

        if not sample_path.exists():
            raise HTTPException(status_code=404, detail="Sample file not found")

        # Create backup before trimming
        create_backup(voice_dir, sample_filename)

        # Trim silence (in-place)
        result = trim_silence(
            str(sample_path),
            str(sample_path),
            threshold_db=req.threshold_db or -40.0,
            padding_ms=req.padding_ms or 50.0
        )

        if not result.get("success"):
            raise HTTPException(status_code=500, detail=result.get("error", "Trim failed"))

        return result

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/voices/{voice_id}/samples/{sample_idx}/export")
async def export_sample(
    voice_id: str,
    sample_idx: int,
    format: str = Query(default="wav", pattern="^(wav|mp3|flac)$")
):
    """Export a sample in the specified format."""
    from src.core.filesystem import VOICES_DIR
    from src.services.audio_processor import export_audio
    import json

    voice_dir = VOICES_DIR / voice_id
    manifest_path = voice_dir / "manifest.json"

    if not manifest_path.exists():
        raise HTTPException(status_code=404, detail="Voice not found")

    try:
        with open(manifest_path, "r") as f:
            data = json.load(f)

        samples = data.get("samples", [])
        if sample_idx < 0 or sample_idx >= len(samples):
            raise HTTPException(status_code=404, detail="Sample not found")

        sample_filename = samples[sample_idx]
        sample_path = voice_dir / "dataset" / sample_filename

        if not sample_path.exists():
            raise HTTPException(status_code=404, detail="Sample file not found")

        # Create export directory
        export_dir = voice_dir / "exports"
        export_dir.mkdir(exist_ok=True)

        # Generate export filename
        base_name = sample_filename.rsplit('.', 1)[0]
        export_filename = f"{base_name}.{format}"
        export_path = export_dir / export_filename

        # Export
        result = export_audio(str(sample_path), str(export_path), format)

        if not result.get("success"):
            raise HTTPException(status_code=500, detail=result.get("error", "Export failed"))

        # Return file
        return FileResponse(
            path=str(export_path),
            filename=export_filename,
            media_type=f"audio/{format}"
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/voices/{voice_id}/samples/{sample_idx}/backup")
async def get_backup(voice_id: str, sample_idx: int):
    """Get the backup (original) version of a sample."""
    from src.core.filesystem import VOICES_DIR
    import json

    voice_dir = VOICES_DIR / voice_id
    manifest_path = voice_dir / "manifest.json"

    if not manifest_path.exists():
        raise HTTPException(status_code=404, detail="Voice not found")

    try:
        with open(manifest_path, "r") as f:
            data = json.load(f)

        samples = data.get("samples", [])
        if sample_idx < 0 or sample_idx >= len(samples):
            raise HTTPException(status_code=404, detail="Sample not found")

        sample_filename = samples[sample_idx]
        backup_path = voice_dir / "backups" / sample_filename

        if not backup_path.exists():
            raise HTTPException(status_code=404, detail="No backup found for this sample")

        return FileResponse(
            path=str(backup_path),
            filename=f"original_{sample_filename}",
            media_type="audio/wav"
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/voices/{voice_id}/samples/add")
async def add_sample(voice_id: str, file: UploadFile = File(...)):
    """Add a new sample to a voice pack."""
    from src.core.filesystem import VOICES_DIR
    from src.core.audio import normalize_audio
    import json

    voice_dir = VOICES_DIR / voice_id
    manifest_path = voice_dir / "manifest.json"

    if not manifest_path.exists():
        raise HTTPException(status_code=404, detail="Voice not found")

    try:
        # Save uploaded file to temp location
        temp_path = save_upload(file.file, file.filename)

        with open(manifest_path, "r") as f:
            data = json.load(f)

        samples = data.get("samples", [])

        # Generate new sample filename
        sample_idx = len(samples)
        new_filename = f"recording_{sample_idx}.wav"
        dataset_dir = voice_dir / "dataset"
        dataset_dir.mkdir(exist_ok=True)
        new_path = dataset_dir / new_filename

        # Normalize and save
        normalize_audio(temp_path, str(new_path))

        # Update manifest
        samples.append(new_filename)
        data["samples"] = samples

        with open(manifest_path, "w") as f:
            json.dump(data, f, indent=2)

        return {
            "success": True,
            "filename": new_filename,
            "sample_idx": sample_idx
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
