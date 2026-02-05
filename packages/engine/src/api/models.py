from pydantic import BaseModel
from typing import Optional, Any
from enum import Enum

class JobStatus(str, Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"

class Job(BaseModel):
    id: str
    type: str
    status: JobStatus
    progress: float
    result: Optional[Any] = None
    error: Optional[str] = None

class VoicePackManifest(BaseModel):
    id: str
    name: str
    createdAt: str
    engineCompat: str
    sampleRate: int
    notes: Optional[str] = None

class TtsRequest(BaseModel):
    text: str
    voiceId: str
    params: Optional[dict] = {}

# Model Management
class ModelStatus(BaseModel):
    name: str
    version: str
    loaded: bool
    size_mb: float
    location: str
    bundled: bool
    files: list[str]

class ModelUpdateCheck(BaseModel):
    current_version: str
    latest_version: str
    update_available: bool

class ClearCacheResponse(BaseModel):
    status: str
    freed_mb: float
