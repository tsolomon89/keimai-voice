
import sys
from tqdm import tqdm as original_tqdm
from .jobs import update_job, JobStatus, jobs
import asyncio

# Global registry to map thread/context to job_id if possible, 
# or we just use a class that accepts job_id.

class SocketTqdm(original_tqdm):
    def __init__(self, *args, job_id=None, **kwargs):
        self.job_id = job_id
        super().__init__(*args, **kwargs)

    def update(self, n=1):
        super().update(n)
        if self.job_id and self.total:
            percentage = (self.n / self.total) * 100
            # We need to run async update_job in a sync context
            # unlikely to work well without forcing event loop
            try:
                loop = asyncio.get_event_loop()
                if loop.is_running():
                     loop.create_task(self._send_update(percentage))
            except:
                pass
                
    async def _send_update(self, percent):
        # Throttle updates?
        await update_job(self.job_id, status=JobStatus.PROCESSING, progress=percent, result={"message": f"Downloading Model: {int(percent)}%"})

# We need a way to inject this job_id into the HF download calls.
# HF uses `tqdm.auto.tqdm`. We can patch it globally before calling from_pretrained.
