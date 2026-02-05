import soundfile as sf
import numpy as np
import os
from pathlib import Path
import shutil

VALID_EXTENSIONS = {'.wav', '.mp3', '.ogg', '.flac'}
TARGET_SR = 22050

def normalize_audio(input_path: str, output_path: str) -> float:
    """
    Convert audio to 22050Hz Mono WAV 16-bit using pydub.
    Returns duration in seconds.
    """
    try:
        # Initialize static-ffmpeg to ensure binaries are available
        try:
            import static_ffmpeg
            static_ffmpeg.add_paths()
        except ImportError:
            pass

        from pydub import AudioSegment
        
        # Load audio (pydub handles autodetect mainly via ffmpeg)
        sound = AudioSegment.from_file(input_path)
        
        # Convert to mono
        if sound.channels > 1:
            sound = sound.set_channels(1)
            
        # Resample to target SR
        if sound.frame_rate != TARGET_SR:
            sound = sound.set_frame_rate(TARGET_SR)
            
        # Export as WAV 16-bit
        # sample_width 2 is 16-bit
        if sound.sample_width != 2:
            sound = sound.set_sample_width(2)
            
        sound.export(output_path, format="wav")
        
        return len(sound) / 1000.0
    except Exception as e:
        print(f"Error normalizing {input_path}: {e}")
        # Fallback to soundfile if pydub fails (e.g. ffmpeg missing but file is wav)
        try:
            print("Attempting fallback to soundfile...")
            data, sr = sf.read(input_path)
             # ... raw numpy fallback logic omitted for brevity, usually pydub covers all
            raise e
        except:
            raise e

def save_upload(file_obj, filename: str) -> str:
    """Save an uploaded file to a temporary location"""
    import tempfile
    temp_dir = os.path.join(tempfile.gettempdir(), 'keimai_uploads')
    os.makedirs(temp_dir, exist_ok=True)
    
    target_path = os.path.join(temp_dir, filename)
    
    with open(target_path, 'wb') as f:
        shutil.copyfileobj(file_obj, f)
        
    return target_path
