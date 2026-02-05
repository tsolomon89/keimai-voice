# PyInstaller runtime hook to pre-initialize torch
# This runs before the main script and ensures torch is fully loaded
import torch
