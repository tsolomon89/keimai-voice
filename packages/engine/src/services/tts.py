import asyncio
import io
import numpy as np
import re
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


# --- Text Preprocessing and Chunking ---
MAX_TEXT_TOKENS = 2048
SAFE_MAX_TOKENS = 1843  # 90% of limit for safety margin
CROSSFADE_MS = 10.0

SENTENCE_SPLIT_PATTERN = re.compile(r'(?<=[.!?])(?<![A-Z][a-z]\.)(?<!\d\.)\s+')


def sanitize_text_for_tts(text: str) -> str:
    """Clean text for TTS - remove markdown, stage directions, special chars."""
    # Remove markdown headers (### Header)
    text = re.sub(r'^#{1,6}\s*', '', text, flags=re.MULTILINE)

    # Remove stage directions [pause], [short pause], etc.
    text = re.sub(r'\[.*?\]', '', text)

    # Remove markdown emphasis (*text*, **text**, _text_, __text__)
    text = re.sub(r'\*{1,2}([^*]+)\*{1,2}', r'\1', text)
    text = re.sub(r'_{1,2}([^_]+)_{1,2}', r'\1', text)

    # Remove markdown code blocks and inline code
    text = re.sub(r'```.*?```', '', text, flags=re.DOTALL)
    text = re.sub(r'`([^`]+)`', r'\1', text)

    # Replace fancy Unicode with ASCII equivalents
    replacements = {
        '…': '...',
        '—': '-',
        '–': '-',
        '"': '"',
        '"': '"',
        ''': "'",
        ''': "'",
    }
    for old, new in replacements.items():
        text = text.replace(old, new)

    # Remove any remaining non-ASCII that might cause issues
    text = re.sub(r'[^\x00-\x7F]+', ' ', text)

    # Collapse multiple whitespace/newlines
    text = re.sub(r'\s+', ' ', text)

    return text.strip()


def count_tokens(engine, text: str) -> int:
    """Count tokens using engine tokenizer, fallback to char estimate."""
    if engine == "DUMMY":
        return len(text) // 4
    try:
        return len(engine.tokenizer.encode(text))
    except Exception:
        return len(text) // 4


def split_into_sentences(text: str) -> list[str]:
    """Split text on sentence boundaries."""
    sentences = SENTENCE_SPLIT_PATTERN.split(text.strip())
    return [s.strip() for s in sentences if s.strip()]


def chunk_text_for_tts(engine, text: str, max_tokens: int = SAFE_MAX_TOKENS) -> list[str]:
    """Split text into chunks that fit within token limit."""
    if count_tokens(engine, text) <= max_tokens:
        return [text]

    sentences = split_into_sentences(text)
    chunks = []
    current = ""

    for sentence in sentences:
        test = f"{current} {sentence}".strip() if current else sentence
        if count_tokens(engine, test) <= max_tokens:
            current = test
        else:
            if current:
                chunks.append(current)
            # Handle single long sentences by word-splitting
            if count_tokens(engine, sentence) > max_tokens:
                words = sentence.split()
                current = ""
                for word in words:
                    test = f"{current} {word}".strip() if current else word
                    if count_tokens(engine, test) <= max_tokens:
                        current = test
                    else:
                        if current:
                            chunks.append(current)
                        current = word
            else:
                current = sentence

    if current:
        chunks.append(current)
    return chunks


def concatenate_audio(audio_tensors: list, sample_rate: int):
    """Concatenate audio tensors with crossfade to avoid clicks."""
    import torch
    if len(audio_tensors) == 1:
        return audio_tensors[0]

    crossfade_samples = int(sample_rate * CROSSFADE_MS / 1000)
    arrays = [t.squeeze().cpu().numpy() for t in audio_tensors]

    result = arrays[0]
    for arr in arrays[1:]:
        if crossfade_samples > 0 and len(result) >= crossfade_samples and len(arr) >= crossfade_samples:
            fade_out = np.linspace(1, 0, crossfade_samples)
            fade_in = np.linspace(0, 1, crossfade_samples)
            result[-crossfade_samples:] *= fade_out
            arr[:crossfade_samples] *= fade_in
            result[-crossfade_samples:] += arr[:crossfade_samples]
            result = np.concatenate([result, arr[crossfade_samples:]])
        else:
            result = np.concatenate([result, arr])

    return torch.from_numpy(result).unsqueeze(0)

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

             buffer = io.BytesIO()
             sf.write(buffer, audio, sr, format='WAV')
             buffer.seek(0)
             save_output_audio(buffer.read(), output_filename)

        elif ref_wav:
             # Sanitize text - remove markdown, special chars, stage directions
             text = sanitize_text_for_tts(text)
             print(f"[TTS] Synthesizing '{text[:100]}...' using ref {ref_wav}")

             # Split text into chunks if needed
             chunks = chunk_text_for_tts(engine, text)
             num_chunks = len(chunks)
             print(f"[TTS] Text split into {num_chunks} chunk(s)")

             loop = asyncio.get_event_loop()
             audio_tensors = []
             progress_per_chunk = 70.0 / num_chunks  # 20% to 90% range

             for i, chunk in enumerate(chunks):
                 chunk_progress = 20 + (i * progress_per_chunk)
                 await update_job(job_id, status=JobStatus.PROCESSING,
                                 progress=chunk_progress,
                                 result={"message": f"Generating {i+1}/{num_chunks}..."})

                 wav_tensor = await loop.run_in_executor(
                     None, lambda c=chunk: engine.generate(c, audio_prompt_path=str(ref_wav)))
                 audio_tensors.append(wav_tensor)

             # Concatenate if multiple chunks
             if len(audio_tensors) == 1:
                 final_wav = audio_tensors[0]
             else:
                 await update_job(job_id, progress=90, result={"message": "Joining audio..."})
                 # Run in executor to avoid blocking the event loop
                 final_wav = await loop.run_in_executor(
                     None, lambda: concatenate_audio(audio_tensors, engine.sr))

             audio_data = final_wav.squeeze().cpu().numpy()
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
