import asyncio
import numpy as np
import soundfile as sf
import sys
import os
import shutil
from pathlib import Path
from ..core.filesystem import save_output_audio, VOICES_DIR
from ..core.config import MODELS_DIR
from ..services.jobs import update_job, JobStatus

# Model version - used for tracking
MODEL_VERSION = "1.0.0"
MODEL_FILES = ["ve.safetensors", "t3_cfg.safetensors", "s3gen.safetensors", "tokenizer.json", "conds.pt"]

# Try importing Chatterbox - first from pip package, then from vendor directory
VENDOR_DIR = Path(__file__).parent.parent.parent / "vendor"
CHATTERBOX_DIR = VENDOR_DIR / "chatterbox" / "src"

ChatterboxTTS = None
try:
    # Import torch FIRST to ensure it's fully initialized before chatterbox
    import torch
    # Then import chatterbox
    from chatterbox import ChatterboxTTS
    print("[TTS] Loaded Chatterbox from pip package")
except ImportError:
    # Fall back to vendor directory
    try:
        import torch
        sys.path.append(str(CHATTERBOX_DIR))
        from chatterbox import ChatterboxTTS
        print("[TTS] Loaded Chatterbox from vendor directory")
    except (ImportError, OSError) as e:
        print(f"[TTS] Failed to import Chatterbox: {e}")
        ChatterboxTTS = None
except (OSError, Exception) as e:
    print(f"[TTS] Error importing Chatterbox/Torch: {e}")
    ChatterboxTTS = None

tts_engine = None

def get_engine():
    global tts_engine
    if tts_engine:
        return tts_engine
    
    print("[TTS] Loading Chatterbox Model...")
    device = "cpu"
    
    try:
        if not ChatterboxTTS:
             raise RuntimeError("Chatterbox library not available in this environment")

        local_model_path = MODELS_DIR / "chatterbox"
        if local_model_path.exists() and (local_model_path / "ve.safetensors").exists():
             print(f"[TTS] Loading local model from {local_model_path}")
             tts_engine = ChatterboxTTS.from_local(local_model_path, device)
        else:
             print("[TTS] Model not found locally, downloading from HF...")
             tts_engine = ChatterboxTTS.from_pretrained(device)
    except Exception as e:
        print(f"[TTS] Failed to load Neural Model: {e}")
        print("[TTS] Falling back to DUMMY engine.")
        tts_engine = "DUMMY"
        
    return tts_engine

def generate_embedding(wav_paths: list[str], output_path: str):
    """
    Save a placeholder embedding file.

    Note: Chatterbox doesn't use pre-computed speaker embeddings.
    It uses reference audio directly during inference via audio_prompt_path.
    This function just creates a placeholder to maintain the voice pack structure.
    """
    import torch
    # Save placeholder - actual voice cloning happens at inference time
    # using reference audio from the dataset folder
    torch.save({"note": "Chatterbox uses reference audio directly", "samples": wav_paths}, output_path)
    print(f"[TTS] Saved voice reference info to {output_path}")

async def run_synthesis(job_id: str, text: str, voice_id: str):
    # Initial status
    await update_job(job_id, status=JobStatus.PROCESSING, progress=5)
    
    try:
        # Load engine
        global tts_engine
        if tts_engine is None:
             await update_job(job_id, status=JobStatus.PROCESSING, progress=0, result={"message": "Initializing Neural Core..."})
             
             # PATCH TQDM
             import tqdm
             
             # Context manager to capture updates for this specific job
             class JobAwareTqdm(tqdm.tqdm):
                def update(self, n=1):
                    super().update(n)
                    if self.total:
                        pct = (self.n / self.total) * 100
                        # Fire and forget async update
                        try:
                            loop = asyncio.get_event_loop()
                            if loop.is_running():
                                loop.create_task(update_job(job_id, status=JobStatus.PROCESSING, progress=pct, result={"message": f"Downloading: {int(pct)}%"}))
                        except:
                            pass
                            
             # Inject the patch
             original_tqdm = tqdm.tqdm
             tqdm.tqdm = JobAwareTqdm
             tqdm.auto.tqdm = JobAwareTqdm
             
             try: 
                engine = get_engine()
             finally:
                # Restore
                tqdm.tqdm = original_tqdm
                tqdm.auto.tqdm = original_tqdm
        else:
             engine = get_engine()

        
        # If we are now loaded, bump progress
        await update_job(job_id, status=JobStatus.PROCESSING, progress=20)

        
        # Prepare output path
        output_filename = f"output_{job_id}.wav"
        # We need the absolute path to write to
        # save_output_audio saves bytes, but here we might want to write directly or use bytes.
        # Let's use save_output_audio with bytes.
        
        voice_path = VOICES_DIR / voice_id / "dataset"
        ref_wav = next(voice_path.glob("*.wav"), None)
        
        if engine == "DUMMY":
             print(f"[TTS] Running DUMMY synthesis for '{text}'")
             sr = 22050
             duration = min(max(len(text) * 0.1, 1.0), 10.0) # approx length
             t = np.linspace(0, duration, int(sr * duration))
             # Generate a pleasant sine wave chord
             audio = 0.5 * np.sin(2 * np.pi * 440 * t) + 0.3 * np.sin(2 * np.pi * 554 * t)
             
             import io
             buffer = io.BytesIO()
             sf.write(buffer, audio, sr, format='WAV')
             buffer.seek(0)
             save_output_audio(buffer.read(), output_filename)
             
        elif ref_wav:
             print(f"[TTS] Synthesizing '{text}' using ref {ref_wav}")
             # Run Inference
             loop = asyncio.get_event_loop()
             wav_tensor = await loop.run_in_executor(None, lambda: engine.generate(text, audio_prompt_path=str(ref_wav)))
             
             # Convert to numpy
             audio_data = wav_tensor.squeeze().cpu().numpy()
             sample_rate = engine.sr
             
             buffer = io.BytesIO()
             sf.write(buffer, audio_data, sample_rate, format='WAV')
             buffer.seek(0)
             save_output_audio(buffer.read(), output_filename)
        else:
             raise ValueError("No reference audio found and Neural Engine active")

        await update_job(job_id, status=JobStatus.COMPLETED, progress=100, result={"filename": output_filename})
        
    except Exception as e:
        print(f"[TTS] Synthesis Error: {e}")
        import traceback
        traceback.print_exc()
        await update_job(job_id, status=JobStatus.FAILED, error=str(e))


# ==================== Model Management Functions ====================

def get_bundled_model_path():
    """Return path to bundled models if running from PyInstaller"""
    if getattr(sys, 'frozen', False):
        # Running as PyInstaller bundle
        return Path(sys._MEIPASS) / "models" / "chatterbox"
    return None

def is_bundled_model():
    """Check if we're using bundled models"""
    bundled = get_bundled_model_path()
    return bundled is not None and bundled.exists()

def get_model_location():
    """Get the current model location"""
    bundled = get_bundled_model_path()
    if bundled and bundled.exists():
        return str(bundled)

    local_path = MODELS_DIR / "chatterbox"
    if local_path.exists():
        return str(local_path)

    # Default HuggingFace cache
    hf_cache = Path.home() / ".cache" / "huggingface" / "hub" / "models--ResembleAI--chatterbox"
    if hf_cache.exists():
        snapshots = hf_cache / "snapshots"
        if snapshots.exists():
            for snap in snapshots.iterdir():
                return str(snap)

    return str(MODELS_DIR / "chatterbox")

def get_model_size_mb():
    """Calculate total model size in MB"""
    location = Path(get_model_location())
    if not location.exists():
        return 0.0

    total = 0
    for f in MODEL_FILES:
        fp = location / f
        if fp.exists():
            total += fp.stat().st_size

    return round(total / (1024 * 1024), 2)

def get_existing_model_files():
    """List which model files exist"""
    location = Path(get_model_location())
    if not location.exists():
        return []

    existing = []
    for f in MODEL_FILES:
        if (location / f).exists():
            existing.append(f)
    return existing

def clear_model_cache():
    """Clear cached models and return freed space in MB"""
    freed = 0.0

    # Clear user_data/models/chatterbox
    local_path = MODELS_DIR / "chatterbox"
    if local_path.exists():
        for f in local_path.iterdir():
            freed += f.stat().st_size / (1024 * 1024)
        shutil.rmtree(local_path)
        local_path.mkdir(parents=True, exist_ok=True)

    return round(freed, 2)

def get_model_status():
    """Get comprehensive model status"""
    global tts_engine

    return {
        "name": "chatterbox",
        "version": MODEL_VERSION,
        "loaded": tts_engine is not None and tts_engine != "DUMMY",
        "size_mb": get_model_size_mb(),
        "location": get_model_location(),
        "bundled": is_bundled_model(),
        "files": get_existing_model_files()
    }

async def download_model_with_progress(job_id: str):
    """Download model from HuggingFace with progress updates"""
    try:
        await update_job(job_id, status=JobStatus.PROCESSING, progress=5, result={"message": "Starting model download..."})

        if not ChatterboxTTS:
            await update_job(job_id, status=JobStatus.FAILED, error="Chatterbox library not available")
            return

        await update_job(job_id, status=JobStatus.PROCESSING, progress=10, result={"message": "Downloading from HuggingFace..."})

        # This will download models
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(None, lambda: ChatterboxTTS.from_pretrained("cpu"))

        await update_job(job_id, status=JobStatus.COMPLETED, progress=100, result={"message": "Model download complete"})

    except Exception as e:
        print(f"[TTS] Model download error: {e}")
        await update_job(job_id, status=JobStatus.FAILED, error=str(e))
