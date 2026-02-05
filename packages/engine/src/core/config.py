import os
from pathlib import Path

# Defaults
BASE_DIR = Path(os.getcwd())
DATA_DIR = BASE_DIR / "user_data"
INPUTS_DIR = DATA_DIR / "inputs"
OUTPUTS_DIR = DATA_DIR / "outputs"
VOICES_DIR = DATA_DIR / "voices"
MODELS_DIR = DATA_DIR / "models"

# Ensure dirs exist
for d in [INPUTS_DIR, OUTPUTS_DIR, VOICES_DIR, MODELS_DIR]:
    d.mkdir(parents=True, exist_ok=True)

# Engine Settings
DEVICE = "cpu" # or "cuda" if available
SAMPLE_RATE = 22050
