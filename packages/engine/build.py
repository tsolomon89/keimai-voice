import PyInstaller.__main__
import os
from pathlib import Path

# Paths
HERE = Path(__file__).parent.resolve()
SRC_DIR = HERE / "src"
VENDOR_DIR = HERE / "vendor"

# Model files to bundle
MODEL_FILES = ["ve.safetensors", "t3_cfg.safetensors", "s3gen.safetensors", "tokenizer.json", "conds.pt"]

def find_hf_models():
    """Find HuggingFace cached Chatterbox models"""
    hf_cache_paths = [
        Path.home() / ".cache" / "huggingface" / "hub",
        Path(os.environ.get("HF_HOME", "")) / "hub" if os.environ.get("HF_HOME") else None,
    ]

    for hf_cache in hf_cache_paths:
        if hf_cache is None or not hf_cache.exists():
            continue

        chatterbox_cache = hf_cache / "models--ResembleAI--chatterbox" / "snapshots"
        if chatterbox_cache.exists():
            snapshots = list(chatterbox_cache.iterdir())
            if snapshots:
                model_dir = snapshots[0]
                print(f"[Build] Found Chatterbox models at: {model_dir}")

                model_args = []
                total_size = 0
                for model_file in MODEL_FILES:
                    src = model_dir / model_file
                    if src.exists():
                        size_mb = src.stat().st_size / 1024 / 1024
                        total_size += size_mb
                        # Use semicolon for Windows path separator in --add-data
                        model_args.append(f'--add-data={src};models/chatterbox')
                        print(f"[Build] Will bundle: {model_file} ({size_mb:.1f} MB)")
                    else:
                        print(f"[Build] WARNING: Model file not found: {model_file}")

                print(f"[Build] Total model size: {total_size:.1f} MB")
                return model_args

    print("[Build] WARNING: Chatterbox models not found in HF cache!")
    print("[Build] Run the engine once to download models before building.")
    print("[Build] Continuing without bundled models...")
    return []

def build():
    print("Building Engine...")

    # Find models to bundle
    model_args = find_hf_models()

    args = [
        str(SRC_DIR / "main.py"),
        '--name=engine',
        '--onedir', # Directory based for faster startup/easier debug
        '--clean',
        '--noconfirm',
        # Runtime hook to pre-initialize torch before anything else
        f'--runtime-hook={HERE / "pyi_rth_torch.py"}',
        # Add data/imports as needed
        f'--paths={SRC_DIR}',
        f'--paths={VENDOR_DIR}',
        # Hidden imports often needed for uvicorn/fastapi
        '--hidden-import=uvicorn.logging',
        '--hidden-import=uvicorn.loops',
        '--hidden-import=uvicorn.loops.auto',
        '--hidden-import=uvicorn.protocols',
        '--hidden-import=uvicorn.protocols.http',
        '--hidden-import=uvicorn.protocols.http.auto',
        '--hidden-import=uvicorn.lifespan',
        '--hidden-import=uvicorn.lifespan.on',
        '--hidden-import=engineio.async_drivers.aiohttp',
        '--hidden-import=numpy',
        '--hidden-import=scipy.signal',
        '--hidden-import=soundfile',
        # Chatterbox TTS and dependencies
        '--hidden-import=chatterbox',
        '--hidden-import=chatterbox.tts',
        '--hidden-import=torch',
        '--hidden-import=torchaudio',
        '--hidden-import=transformers',
        '--hidden-import=diffusers',
        '--hidden-import=conformer',
        '--hidden-import=librosa',
        '--hidden-import=safetensors',
        '--hidden-import=huggingface_hub',
        '--hidden-import=resemble_perth',
        '--hidden-import=s3tokenizer',
        '--hidden-import=spacy_pkuseg',
        '--hidden-import=pykakasi',
        '--hidden-import=pyloudnorm',
        '--hidden-import=omegaconf',
        '--hidden-import=einops',
        '--hidden-import=onnx',
        # Additional torch imports
        '--hidden-import=torch.utils',
        '--hidden-import=torch.nn',
        '--hidden-import=torch.optim',
        '--hidden-import=torch._C',
        # Collect data for essential packages only
        '--collect-data=chatterbox',
        '--collect-submodules=chatterbox',
        # Exclude problematic modules that crash PyInstaller
        '--exclude-module=onnx.reference',
        '--exclude-module=torch.utils.tensorboard',
        '--exclude-module=tensorboard',
    ]

    # Add model files if found
    args.extend(model_args)

    PyInstaller.__main__.run(args)

if __name__ == "__main__":
    build()
