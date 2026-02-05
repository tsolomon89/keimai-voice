import json
import uuid
import shutil
import time
import os
from datetime import datetime
from ..core.filesystem import create_voice_voice_dir, INPUTS_DIR, VOICES_DIR
from ..core.audio import normalize_audio
from ..api.models import VoicePackManifest

def create_voice_pack(name: str, files: list[str], description: str = "") -> dict:
    voice_id = str(uuid.uuid4())
    voice_dir = create_voice_voice_dir(voice_id)
    
    # Process files
    dataset_dir = voice_dir / "dataset"
    dataset_dir.mkdir(exist_ok=True)
    
    total_duration = 0
    processed_files = []
    
    for idx, fpath in enumerate(files):
        try:
            filename = f"sample_{idx}.wav"
            target_path = dataset_dir / filename
            # normalize_audio expects string paths, but pathlib paths work usually in recent python, 
            # let's be safe and cast to str if needed or check normalize_audio signature
            duration = normalize_audio(str(fpath), str(target_path))
            total_duration += duration
            processed_files.append(filename)
        except Exception as e:
            print(f"Skipping file {fpath}: {e}")
            
    # Create Manifest
    manifest = {
        "id": voice_id,
        "name": name,
        "description": description,
        "createdAt": time.time(),
        "sampleRate": 22050,
        "samples": processed_files,
        "duration": total_duration,
        "engineCompat": "chatterbox-v1"
    }
    
    # Generate Embedding (The "Training" Step)
    from .tts import generate_embedding
    if processed_files:
        try:
            print(f"[Voice] Generating embedding for {name}...")
            # Use absolute paths for the engine
            wav_paths = [str(dataset_dir / f) for f in processed_files]
            generate_embedding(wav_paths, str(voice_dir / "spk_emb.pt"))
        except Exception as e:
             print(f"[Voice] Warning: Embedding generation failed: {e}")
             # We don't fail the whole creation, but warn. 
             # Or should we fail? Better to warn so user sees the voice but maybe can retry.

    
    with open(voice_dir / "manifest.json", "w") as f:
        json.dump(manifest, f, indent=2)
        
    return manifest

def list_voices():
    # TODO: Implement listing
    pass
