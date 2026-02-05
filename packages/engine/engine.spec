# -*- mode: python ; coding: utf-8 -*-
from PyInstaller.utils.hooks import collect_data_files
from PyInstaller.utils.hooks import collect_submodules

datas = [('C:\\Users\\Audna\\.cache\\huggingface\\hub\\models--ResembleAI--chatterbox\\snapshots\\05e904af2b5c7f8e482687a9d7336c5c824467d9\\ve.safetensors', 'models/chatterbox'), ('C:\\Users\\Audna\\.cache\\huggingface\\hub\\models--ResembleAI--chatterbox\\snapshots\\05e904af2b5c7f8e482687a9d7336c5c824467d9\\t3_cfg.safetensors', 'models/chatterbox'), ('C:\\Users\\Audna\\.cache\\huggingface\\hub\\models--ResembleAI--chatterbox\\snapshots\\05e904af2b5c7f8e482687a9d7336c5c824467d9\\s3gen.safetensors', 'models/chatterbox'), ('C:\\Users\\Audna\\.cache\\huggingface\\hub\\models--ResembleAI--chatterbox\\snapshots\\05e904af2b5c7f8e482687a9d7336c5c824467d9\\tokenizer.json', 'models/chatterbox'), ('C:\\Users\\Audna\\.cache\\huggingface\\hub\\models--ResembleAI--chatterbox\\snapshots\\05e904af2b5c7f8e482687a9d7336c5c824467d9\\conds.pt', 'models/chatterbox')]
hiddenimports = ['uvicorn.logging', 'uvicorn.loops', 'uvicorn.loops.auto', 'uvicorn.protocols', 'uvicorn.protocols.http', 'uvicorn.protocols.http.auto', 'uvicorn.lifespan', 'uvicorn.lifespan.on', 'engineio.async_drivers.aiohttp', 'numpy', 'scipy.signal', 'soundfile', 'chatterbox', 'chatterbox.tts', 'torch', 'torchaudio', 'transformers', 'diffusers', 'conformer', 'librosa', 'safetensors', 'huggingface_hub', 'resemble_perth', 's3tokenizer', 'spacy_pkuseg', 'pykakasi', 'pyloudnorm', 'omegaconf', 'einops', 'onnx', 'torch.utils', 'torch.nn', 'torch.optim', 'torch._C']
datas += collect_data_files('chatterbox')
hiddenimports += collect_submodules('chatterbox')


a = Analysis(
    ['C:\\Development\\Projects\\keimai-voice\\packages\\engine\\src\\main.py'],
    pathex=['C:\\Development\\Projects\\keimai-voice\\packages\\engine\\src', 'C:\\Development\\Projects\\keimai-voice\\packages\\engine\\vendor'],
    binaries=[],
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=['C:\\Development\\Projects\\keimai-voice\\packages\\engine\\pyi_rth_torch.py'],
    excludes=['onnx.reference', 'torch.utils.tensorboard', 'tensorboard'],
    noarchive=False,
    optimize=0,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name='engine',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=True,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
)
coll = COLLECT(
    exe,
    a.binaries,
    a.datas,
    strip=False,
    upx=True,
    upx_exclude=[],
    name='engine',
)
