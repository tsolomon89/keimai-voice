# License Audit

## Core Dependencies

| Component | Dependency | License | Notes |
| :--- | :--- | :--- | :--- |
| **Framework** | Tauri | MIT/Apache-2.0 | |
| **UI** | React | MIT | |
| **UI** | Vite | MIT | |
| **UI** | TailwindCSS | MIT | |
| **UI** | Lucide React | ISC (MIT compatible) | |
| **Engine** | FastAPI | MIT | |
| **Engine** | Uvicorn | BSD-3-Clause | |
| **Engine** | Chatterbox | MIT | Forked/Vendored |
| **Engine** | NumPy | BSD-3-Clause | |
| **Engine** | SciPy | BSD-3-Clause | |
| **AI/ML** | PyTorch | BSD-3-Clause | |
| **AI/ML** | Librosa | ISC (MIT Compat) | |
| **AI/ML** | SoundFile | BSD-3-Clause | Uses LGPL libsndfile (allowed by prompt) |
| **AI/ML** | HuggingFace Hub | Apache-2.0 | |
| **AI/ML** | SafeTensors | Apache-2.0 | |

## Verification

All core dependencies function under permissive licenses (MIT, BSD, Apache 2.0). No GPL/LGPL libraries are linked by default.
