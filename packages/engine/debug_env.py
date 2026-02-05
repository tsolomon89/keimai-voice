import sys
import os

print(f"Python Executable: {sys.executable}")
print(f"CWD: {os.getcwd()}")
# Patch PATH for DLLs
conda_lib = r"C:\Development\anaconda3\Library\bin"
if os.path.exists(conda_lib):
    os.environ["PATH"] = conda_lib + ";" + os.environ["PATH"]
    print(f"Added {conda_lib} to PATH")

os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"
print("Set KMP_DUPLICATE_LIB_OK=TRUE")

print("Sys Path:")
for p in sys.path:
    print(f"  {p}")

try:
    import numpy
    print(f"NumPy found: {numpy.__version__} at {numpy.__file__}")
except ImportError as e:
    print(f"NumPy NOT found: {e}")

try:
    import torch
    print(f"Torch found: {torch.__version__} at {torch.__file__}")
except ImportError as e:
    print(f"Torch NOT found: {e}")

try:
    import librosa
    print(f"Librosa found: {librosa.__version__} at {librosa.__file__}")
except ImportError as e:
    print(f"Librosa NOT found: {e}")

try:
    import chatterbox
    print(f"Chatterbox found at {chatterbox.__file__}")
except ImportError as e:
    print(f"Chatterbox NOT found: {e}")
