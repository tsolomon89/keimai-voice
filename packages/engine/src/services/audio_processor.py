"""
Audio processing service for voice editor.
Handles noise reduction, EQ, and level/dynamics processing.
"""

import numpy as np
import soundfile as sf
from pathlib import Path
from typing import Optional, List, Tuple
from dataclasses import dataclass
import shutil
import json

# Processing libraries
try:
    import noisereduce as nr
except ImportError:
    nr = None

try:
    from scipy import signal
except ImportError:
    signal = None

try:
    import pyloudnorm as pyln
except ImportError:
    pyln = None


@dataclass
class NoiseReductionParams:
    """Parameters for noise reduction processing."""
    enabled: bool = False
    strength: float = 50.0  # 0-100, maps to prop_decrease
    spectral_floor: float = -80.0  # dB
    prop_decrease: float = 0.8  # 0-1
    n_fft: int = 2048
    n_thresh: float = 1.5
    time_smoothing_ms: float = 10.0
    freq_smoothing_hz: float = 100.0


@dataclass
class EQBand:
    """Single EQ band parameters."""
    frequency: float  # Hz
    gain: float  # dB, -12 to +12
    q: float  # 0.1 to 10
    filter_type: str  # 'lowshelf', 'peak', 'highshelf'


@dataclass
class EQParams:
    """Parameters for EQ processing."""
    enabled: bool = False
    bands: List[EQBand] = None

    def __post_init__(self):
        if self.bands is None:
            self.bands = [
                EQBand(80, 0, 0.7, 'lowshelf'),
                EQBand(300, 0, 1.0, 'peak'),
                EQBand(1000, 0, 1.0, 'peak'),
                EQBand(4000, 0, 1.0, 'peak'),
                EQBand(12000, 0, 0.7, 'highshelf'),
            ]


@dataclass
class LevelsParams:
    """Parameters for levels and dynamics processing."""
    enabled: bool = False
    # Normalization
    normalize_enabled: bool = True
    target_lufs: float = -16.0  # -24 to -6
    # Compression
    compression_enabled: bool = False
    threshold: float = -20.0  # dB
    ratio: float = 4.0  # 1:1 to 20:1
    attack_ms: float = 10.0
    release_ms: float = 100.0
    knee: float = 6.0  # dB
    makeup_gain: float = 0.0  # dB
    # Limiter
    limiter_enabled: bool = False
    limiter_ceiling: float = -1.0  # dB


@dataclass
class ProcessingResult:
    """Result of audio processing."""
    success: bool
    output_path: Optional[str] = None
    backup_path: Optional[str] = None
    error: Optional[str] = None
    stats: Optional[dict] = None


def load_audio(path: str) -> Tuple[np.ndarray, int]:
    """Load audio file and return (samples, sample_rate)."""
    data, sr = sf.read(path)
    # Ensure mono
    if len(data.shape) > 1:
        data = np.mean(data, axis=1)
    return data, sr


def save_audio(path: str, data: np.ndarray, sr: int):
    """Save audio to file."""
    sf.write(path, data, sr, subtype='PCM_16')


def create_backup(voice_dir: Path, filename: str) -> Path:
    """Create a backup of the original file before processing."""
    backup_dir = voice_dir / "backups"
    backup_dir.mkdir(exist_ok=True)

    src = voice_dir / "dataset" / filename
    dst = backup_dir / filename

    if src.exists() and not dst.exists():
        shutil.copy2(src, dst)

    return dst


def restore_from_backup(voice_dir: Path, filename: str) -> bool:
    """Restore a file from backup."""
    backup_dir = voice_dir / "backups"
    backup_file = backup_dir / filename
    target_file = voice_dir / "dataset" / filename

    if backup_file.exists():
        shutil.copy2(backup_file, target_file)
        return True
    return False


# ==================== Noise Reduction ====================

def reduce_noise(
    audio: np.ndarray,
    sr: int,
    params: NoiseReductionParams
) -> np.ndarray:
    """Apply spectral noise reduction using noisereduce library."""
    if not params.enabled or nr is None:
        return audio

    # Map strength (0-100) to prop_decrease (0-1)
    prop_decrease = params.strength / 100.0

    # Apply noise reduction
    reduced = nr.reduce_noise(
        y=audio,
        sr=sr,
        prop_decrease=prop_decrease,
        n_fft=params.n_fft,
        stationary=True,  # Use stationary noise model
    )

    return reduced


# ==================== Equalization ====================

def design_eq_filter(
    band: EQBand,
    sr: int
) -> Tuple[np.ndarray, np.ndarray]:
    """Design a biquad filter for an EQ band."""
    if signal is None:
        raise ImportError("scipy is required for EQ processing")

    # Normalize frequency to Nyquist
    freq_norm = band.frequency / (sr / 2)

    # Clamp to valid range
    freq_norm = max(0.001, min(0.999, freq_norm))

    # Convert gain from dB to linear
    gain_linear = 10 ** (band.gain / 20)

    if band.filter_type == 'lowshelf':
        # Low shelf filter
        b, a = signal.iirfilter(
            2,
            freq_norm,
            btype='low',
            ftype='butter',
            output='ba'
        )
        # Apply gain adjustment
        b = b * gain_linear if band.gain > 0 else b / gain_linear

    elif band.filter_type == 'highshelf':
        # High shelf filter
        b, a = signal.iirfilter(
            2,
            freq_norm,
            btype='high',
            ftype='butter',
            output='ba'
        )
        # Apply gain adjustment
        b = b * gain_linear if band.gain > 0 else b / gain_linear

    else:  # peak
        # Parametric EQ using peaking filter
        # Design peaking filter manually
        A = 10 ** (band.gain / 40)  # sqrt of linear gain
        omega = 2 * np.pi * band.frequency / sr
        alpha = np.sin(omega) / (2 * band.q)

        b0 = 1 + alpha * A
        b1 = -2 * np.cos(omega)
        b2 = 1 - alpha * A
        a0 = 1 + alpha / A
        a1 = -2 * np.cos(omega)
        a2 = 1 - alpha / A

        b = np.array([b0 / a0, b1 / a0, b2 / a0])
        a = np.array([1.0, a1 / a0, a2 / a0])

    return b, a


def apply_eq(
    audio: np.ndarray,
    sr: int,
    params: EQParams
) -> np.ndarray:
    """Apply parametric EQ to audio."""
    if not params.enabled or signal is None:
        return audio

    result = audio.copy()

    for band in params.bands:
        # Skip bands with no gain
        if abs(band.gain) < 0.1:
            continue

        try:
            b, a = design_eq_filter(band, sr)
            result = signal.filtfilt(b, a, result)
        except Exception as e:
            print(f"Error applying EQ band at {band.frequency}Hz: {e}")

    return result


# ==================== Levels & Dynamics ====================

def normalize_lufs(
    audio: np.ndarray,
    sr: int,
    target_lufs: float = -16.0
) -> np.ndarray:
    """Normalize audio to target LUFS level."""
    if pyln is None:
        # Fallback to simple peak normalization
        peak = np.max(np.abs(audio))
        if peak > 0:
            target_peak = 10 ** (target_lufs / 20)  # Approximate
            return audio * (target_peak / peak)
        return audio

    # Measure current loudness
    meter = pyln.Meter(sr)
    current_lufs = meter.integrated_loudness(audio)

    # Avoid processing if already silent
    if current_lufs == float('-inf'):
        return audio

    # Normalize to target
    gain_db = target_lufs - current_lufs
    gain_linear = 10 ** (gain_db / 20)

    return audio * gain_linear


def apply_compression(
    audio: np.ndarray,
    sr: int,
    params: LevelsParams
) -> np.ndarray:
    """Apply dynamic range compression."""
    if not params.compression_enabled:
        return audio

    # Convert params to samples
    attack_samples = int(params.attack_ms * sr / 1000)
    release_samples = int(params.release_ms * sr / 1000)

    # Convert threshold and knee from dB to linear
    threshold_linear = 10 ** (params.threshold / 20)
    knee_linear = params.knee / 20  # Simplified knee

    # Envelope follower
    envelope = np.zeros_like(audio)
    env_value = 0.0

    for i in range(len(audio)):
        input_level = abs(audio[i])

        if input_level > env_value:
            # Attack
            env_value += (input_level - env_value) / max(attack_samples, 1)
        else:
            # Release
            env_value += (input_level - env_value) / max(release_samples, 1)

        envelope[i] = env_value

    # Calculate gain reduction
    gain = np.ones_like(audio)

    for i in range(len(audio)):
        if envelope[i] > threshold_linear:
            # Above threshold - apply compression
            excess_db = 20 * np.log10(envelope[i] / threshold_linear + 1e-10)
            reduction_db = excess_db * (1 - 1 / params.ratio)
            gain[i] = 10 ** (-reduction_db / 20)

    # Apply compression
    compressed = audio * gain

    # Apply makeup gain
    if params.makeup_gain > 0:
        makeup_linear = 10 ** (params.makeup_gain / 20)
        compressed *= makeup_linear

    return compressed


def apply_limiter(
    audio: np.ndarray,
    ceiling_db: float = -1.0
) -> np.ndarray:
    """Apply brickwall limiter."""
    ceiling_linear = 10 ** (ceiling_db / 20)

    # Simple brickwall limiting
    limited = np.clip(audio, -ceiling_linear, ceiling_linear)

    return limited


def apply_levels(
    audio: np.ndarray,
    sr: int,
    params: LevelsParams
) -> np.ndarray:
    """Apply full levels processing chain."""
    if not params.enabled:
        return audio

    result = audio.copy()

    # 1. Normalize to target LUFS
    if params.normalize_enabled:
        result = normalize_lufs(result, sr, params.target_lufs)

    # 2. Apply compression
    if params.compression_enabled:
        result = apply_compression(result, sr, params)

    # 3. Apply limiter
    if params.limiter_enabled:
        result = apply_limiter(result, params.limiter_ceiling)

    return result


# ==================== Full Processing Pipeline ====================

def process_audio(
    input_path: str,
    output_path: str,
    noise_params: Optional[NoiseReductionParams] = None,
    eq_params: Optional[EQParams] = None,
    levels_params: Optional[LevelsParams] = None,
) -> ProcessingResult:
    """
    Process audio through the full pipeline.

    Order: Noise Reduction -> EQ -> Levels
    """
    try:
        # Load audio
        audio, sr = load_audio(input_path)
        original_peak = np.max(np.abs(audio))

        # Apply processing chain
        result = audio

        # 1. Noise reduction
        if noise_params and noise_params.enabled:
            result = reduce_noise(result, sr, noise_params)

        # 2. EQ
        if eq_params and eq_params.enabled:
            result = apply_eq(result, sr, eq_params)

        # 3. Levels & dynamics
        if levels_params and levels_params.enabled:
            result = apply_levels(result, sr, levels_params)

        # Ensure no clipping
        final_peak = np.max(np.abs(result))
        if final_peak > 1.0:
            result = result / final_peak * 0.99

        # Save output
        save_audio(output_path, result, sr)

        # Calculate stats
        stats = {
            'original_peak_db': 20 * np.log10(original_peak + 1e-10),
            'processed_peak_db': 20 * np.log10(final_peak + 1e-10),
            'sample_rate': sr,
            'duration': len(audio) / sr,
        }

        return ProcessingResult(
            success=True,
            output_path=output_path,
            stats=stats
        )

    except Exception as e:
        return ProcessingResult(
            success=False,
            error=str(e)
        )


def analyze_audio(path: str) -> dict:
    """Analyze audio file and return statistics."""
    try:
        audio, sr = load_audio(path)

        peak = np.max(np.abs(audio))
        peak_db = 20 * np.log10(peak + 1e-10)

        rms = np.sqrt(np.mean(audio ** 2))
        rms_db = 20 * np.log10(rms + 1e-10)

        duration = len(audio) / sr

        # LUFS measurement
        lufs = None
        if pyln is not None:
            try:
                meter = pyln.Meter(sr)
                lufs = meter.integrated_loudness(audio)
            except:
                pass

        return {
            'success': True,
            'sample_rate': sr,
            'duration': duration,
            'peak_db': float(peak_db),
            'rms_db': float(rms_db),
            'lufs': float(lufs) if lufs is not None else None,
            'samples': len(audio),
        }

    except Exception as e:
        return {
            'success': False,
            'error': str(e)
        }


# ==================== Silence Detection & Trimming ====================

def detect_silence(
    path: str,
    threshold_db: float = -40.0,
    min_silence_ms: float = 100.0,
    padding_ms: float = 50.0
) -> dict:
    """
    Detect silence regions in an audio file.

    Returns regions where audio is below threshold for at least min_silence_ms.
    """
    try:
        audio, sr = load_audio(path)

        # Convert threshold to linear
        threshold_linear = 10 ** (threshold_db / 20)

        # Calculate frame size for silence detection
        frame_size = int(sr * 0.01)  # 10ms frames
        hop_size = frame_size // 2

        # Calculate RMS for each frame
        num_frames = (len(audio) - frame_size) // hop_size + 1
        frames_rms = np.zeros(num_frames)

        for i in range(num_frames):
            start = i * hop_size
            end = start + frame_size
            frames_rms[i] = np.sqrt(np.mean(audio[start:end] ** 2))

        # Find silence regions
        is_silent = frames_rms < threshold_linear

        # Convert to time
        frame_times = np.arange(num_frames) * hop_size / sr

        # Find contiguous silence regions
        silence_regions = []
        min_silence_frames = int(min_silence_ms / (hop_size / sr * 1000))

        in_silence = False
        silence_start = 0
        silence_count = 0

        for i, silent in enumerate(is_silent):
            if silent:
                if not in_silence:
                    silence_start = i
                    in_silence = True
                silence_count += 1
            else:
                if in_silence and silence_count >= min_silence_frames:
                    # Add region with padding
                    start_time = max(0, frame_times[silence_start] - padding_ms / 1000)
                    end_time = min(len(audio) / sr, frame_times[min(i, num_frames - 1)] + padding_ms / 1000)

                    silence_regions.append({
                        'start': float(start_time),
                        'end': float(end_time)
                    })
                in_silence = False
                silence_count = 0

        # Handle trailing silence
        if in_silence and silence_count >= min_silence_frames:
            start_time = max(0, frame_times[silence_start] - padding_ms / 1000)
            end_time = len(audio) / sr

            silence_regions.append({
                'start': float(start_time),
                'end': float(end_time)
            })

        return {
            'success': True,
            'regions': silence_regions,
            'total_silence': sum(r['end'] - r['start'] for r in silence_regions),
            'duration': len(audio) / sr
        }

    except Exception as e:
        return {
            'success': False,
            'error': str(e),
            'regions': []
        }


def trim_silence(
    input_path: str,
    output_path: str,
    threshold_db: float = -40.0,
    padding_ms: float = 50.0
) -> dict:
    """
    Remove silence from the beginning and end of an audio file.
    """
    try:
        audio, sr = load_audio(input_path)

        # Convert threshold to linear
        threshold_linear = 10 ** (threshold_db / 20)

        # Calculate amplitude envelope
        frame_size = int(sr * 0.01)  # 10ms frames

        # Find first non-silent sample
        start_idx = 0
        for i in range(0, len(audio) - frame_size, frame_size):
            rms = np.sqrt(np.mean(audio[i:i + frame_size] ** 2))
            if rms >= threshold_linear:
                start_idx = max(0, i - int(padding_ms * sr / 1000))
                break

        # Find last non-silent sample
        end_idx = len(audio)
        for i in range(len(audio) - frame_size, 0, -frame_size):
            rms = np.sqrt(np.mean(audio[i:i + frame_size] ** 2))
            if rms >= threshold_linear:
                end_idx = min(len(audio), i + frame_size + int(padding_ms * sr / 1000))
                break

        # Trim
        trimmed = audio[start_idx:end_idx]

        # Save
        save_audio(output_path, trimmed, sr)

        return {
            'success': True,
            'trimmed_start': start_idx / sr,
            'trimmed_end': (len(audio) - end_idx) / sr,
            'original_duration': len(audio) / sr,
            'new_duration': len(trimmed) / sr
        }

    except Exception as e:
        return {
            'success': False,
            'error': str(e)
        }


# ==================== Noise Preview ====================

def generate_noise_preview(
    input_path: str,
    output_path: str,
    params: NoiseReductionParams,
    max_duration: float = 5.0
) -> dict:
    """
    Generate a quick preview of noise reduction (first N seconds).
    """
    try:
        audio, sr = load_audio(input_path)

        # Limit to max_duration
        max_samples = int(max_duration * sr)
        preview_audio = audio[:max_samples]

        # Apply noise reduction
        reduced = reduce_noise(preview_audio, sr, params)

        # Save preview
        save_audio(output_path, reduced, sr)

        return {
            'success': True,
            'preview_url': output_path,
            'duration': len(preview_audio) / sr
        }

    except Exception as e:
        return {
            'success': False,
            'error': str(e)
        }


# ==================== Audio Export ====================

def export_audio(
    input_path: str,
    output_path: str,
    format: str = 'wav'
) -> dict:
    """
    Export audio to a specific format.
    """
    try:
        audio, sr = load_audio(input_path)

        if format == 'wav':
            sf.write(output_path, audio, sr, subtype='PCM_16')
        elif format == 'flac':
            sf.write(output_path, audio, sr, format='FLAC')
        elif format == 'mp3':
            # Use pydub for MP3 export
            try:
                from pydub import AudioSegment
                import tempfile

                # Save as temp WAV first
                temp_wav = tempfile.NamedTemporaryFile(suffix='.wav', delete=False)
                sf.write(temp_wav.name, audio, sr, subtype='PCM_16')
                temp_wav.close()

                # Convert to MP3
                sound = AudioSegment.from_wav(temp_wav.name)
                sound.export(output_path, format='mp3', bitrate='192k')

                # Cleanup temp file
                Path(temp_wav.name).unlink()
            except ImportError:
                # Fallback to WAV if pydub not available
                sf.write(output_path.replace('.mp3', '.wav'), audio, sr, subtype='PCM_16')
                return {
                    'success': True,
                    'warning': 'MP3 export not available, saved as WAV',
                    'output_path': output_path.replace('.mp3', '.wav')
                }
        else:
            return {
                'success': False,
                'error': f'Unsupported format: {format}'
            }

        return {
            'success': True,
            'output_path': output_path,
            'format': format
        }

    except Exception as e:
        return {
            'success': False,
            'error': str(e)
        }
