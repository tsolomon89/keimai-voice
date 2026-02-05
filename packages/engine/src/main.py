# Import torch FIRST to prevent circular import issues in PyInstaller frozen apps
try:
    import torch
except ImportError:
    pass

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from src.api.routes import router
from src.core.config import OUTPUTS_DIR
from fastapi.staticfiles import StaticFiles

app.include_router(router)

app.mount("/outputs", StaticFiles(directory=OUTPUTS_DIR), name="outputs")

from src.core.filesystem import VOICES_DIR
# Ensure directory exists before mounting to avoid errors on fresh install
VOICES_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/voice-samples", StaticFiles(directory=VOICES_DIR), name="voice-samples")

@app.get("/")
def read_root():
    return {"status": "ok", "service": "Keimai Voice Engine"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=16543)
