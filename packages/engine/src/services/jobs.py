import uuid
import asyncio
from typing import Dict
from ..api.models import Job, JobStatus

jobs: Dict[str, Job] = {}
websocket_clients = set()

async def create_job(type: str) -> Job:
    job_id = str(uuid.uuid4())
    job = Job(id=job_id, type=type, status=JobStatus.PENDING, progress=0)
    jobs[job_id] = job
    await notify_clients(job)
    return job

async def update_job(job_id: str, status: JobStatus = None, progress: float = None, result=None, error=None):
    if job_id not in jobs:
        return
    
    job = jobs[job_id]
    if status: job.status = status
    if progress is not None: job.progress = progress
    if result: job.result = result
    if error: job.error = error
    
    await notify_clients(job)

async def notify_clients(job: Job):
    to_remove = set()
    for ws in websocket_clients:
        try:
            await ws.send_json(job.dict())
        except:
            to_remove.add(ws)
    for ws in to_remove:
        websocket_clients.remove(ws)
