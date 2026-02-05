import shutil
from pathlib import Path
from typing import List, Optional
import uuid
from .config import INPUTS_DIR, OUTPUTS_DIR, VOICES_DIR

def save_input_audio(file_bytes: bytes, filename: str) -> Path:
    """Saves uploaded raw audio to inputs directory."""
    safe_name = f"{uuid.uuid4()}_{filename}"
    path = INPUTS_DIR / safe_name
    with open(path, "wb") as f:
        f.write(file_bytes)
    return path

def create_voice_voice_dir(voice_id: str) -> Path:
    path = VOICES_DIR / voice_id
    path.mkdir(exist_ok=True)
    return path

def get_voice_path(voice_id: str) -> Optional[Path]:
    path = VOICES_DIR / voice_id
    return path if path.exists() else None

def save_output_audio(file_bytes: bytes, filename: str) -> Path:
    path = OUTPUTS_DIR / filename
    with open(path, "wb") as f:
        f.write(file_bytes)
    return path
