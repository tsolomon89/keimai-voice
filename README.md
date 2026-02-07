# Keimai Voice Studio

A local-first, privacy-focused Voice Cloning TTS Studio.

## Prerequisites

- **Node.js** (v18+)
- **pnpm** (v8+)
- **Python** (v3.11+)
- **Rust** (1.70+) - [Install Rust](https://rustup.rs/)

## Project Status

**Active Development** - Core engine and UI are functional.
For detailed architecture, API usage, and debugging, see [DEVELOPER_GUIDE.md](./DEVELOPER_GUIDE.md).

## Quick Start

1.  **Install Dependencies**
    ```bash
    pnpm install
    ```

2.  **Setup Engine Virtual Environment**
    ```bash
    cd packages/engine
    python -m venv .venv
    # Windows
    .venv\Scripts\activate
    # Linux/Mac
    source .venv/bin/activate
    
    pip install -r requirements.txt
    ```

3.  **Run in Development Mode**
    ```bash
    # Terminal 1 (Root)
    pnpm dev:desktop
    
    # OR run individually:
    # Terminal 1: Engine
    cd packages/engine && .venv\Scripts\uvicorn src.main:app --host 127.0.0.1 --port 16543 --reload
    
    # Terminal 2: Desktop
    cd apps/desktop && pnpm dev
    ```

## Building for Production

To create a standalone Windows EXE/Installer:

1.  **Build the Engine**
    ```bash
    pnpm build:engine
    ```
    This compiles the Python engine into `apps/desktop/src-tauri/binaries/engine.exe`.

2.  **Build the Desktop App**
    ```bash
    pnpm tauri build
    ```
    This bundles the React UI and the Engine sidecar into a single installer.

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for high-level diagrams and [DEVELOPER_GUIDE.md](./DEVELOPER_GUIDE.md) for deep dives.

- **UI**: React + Vite + Tailwind (in `apps/desktop`)
- **Engine**: Python FastAPI + Chatterbox (in `packages/engine`)
- **Bridge**: Tauri Sidecar Pattern (manages the Python process)
- **Data**: Local filesystem (`user_data` directory)

## License

MIT. See `LICENSE` for details.


Here is how to start the full stack manually (in two separate terminals):

Terminal 1: Backend (Engine)
The engine is a Python FastAPI app. You need to run it from its package directory.

powershell
```
# 1. Go to engine directory
cd packages/engine
# 2. Activate Python virtual environment
.venv\Scripts\activate
# 3. Start the server (runs on port 16543)
python -m src.main
Note: If python -m src.main fails with import errors, try $env:PYTHONPATH="."; python src/main.py.

Terminal 2: Frontend (Desktop App)
The frontend is a Tauri/React app.
```
powershell
```
# 1. Go to desktop app directory
cd apps/desktop
# 2. Start the dev server
pnpm dev
```
This will start the browser version at http://localhost:16544.

If you want to run the Desktop App window (which wraps the frontend):

powershell
pnpm tauri dev
(Note: tauri dev might try to manage the sidecar engine itself depending on config, but for pure dev work, running the engine in Terminal 1 and the frontend in Terminal 2 is usually best for seeing logs.)