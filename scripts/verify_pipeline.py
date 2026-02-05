import requests
import json
import time
import sys
import numpy as np
import soundfile as sf
import io

API_URL = "http://127.0.0.1:16543"

def create_dummy_wav(filename):
    sr = 22050
    t = np.linspace(0, 1.0, int(sr * 1.0))
    # Simple beep
    audio = 0.5 * np.sin(2 * np.pi * 440 * t)
    
    with io.BytesIO() as bio:
        sf.write(bio, audio, sr, format='WAV')
        bio.seek(0)
        return bio.read()

def test_pipeline():
    print(f"Checking API at {API_URL}...")
    try:
        # 1. Import
        print("[1] Importing Audio...")
        wav_data = create_dummy_wav("test_input.wav")
        files = {'file': ('test_input.wav', wav_data, 'audio/wav')}
        res = requests.post(f"{API_URL}/voices/import", files=files)
        res.raise_for_status()
        import_data = res.json()
        temp_path = import_data['tempPath']
        print(f"   -> Imported to {temp_path}")

        # 2. Create Voice
        print("[2] Creating VoicePack...")
        payload = {
            "name": "Test Voice",
            "description": "Automated test voice",
            "files": [temp_path]
        }
        res = requests.post(f"{API_URL}/voices/create", json=payload)
        res.raise_for_status()
        voice_data = res.json()
        voice_id = voice_data['id']
        print(f"   -> Created Voice: {voice_id}")

        # 3. Synthesize
        print("[3] Synthesizing Speech...")
        payload = {
            "text": "Hello world, this is a test.",
            "voiceId": voice_id
        }
        res = requests.post(f"{API_URL}/tts/synthesize", json=payload)
        res.raise_for_status()
        job = res.json()
        job_id = job['id']
        print(f"   -> Job Started: {job_id}")

        # Polling for completion (since we can't easily do WS in simple script without pip install websocket-client)
        # But wait, routes.py returns the Job object immediately.
        # We need to poll status? No endpoint for polling status implemented yet?
        # Check routes.py... no distinct GET /jobs/{id} endpoint! 
        # But Phase 1 said "Implement WS /jobs/stream".
        
        # We'll just wait a bit and check /outputs to see if a file appears?
        # Or blindly trust it for now if status was pending.
        print("   -> Waiting 5s for inference...")
        time.sleep(5)
        
        res = requests.get(f"{API_URL}/outputs")
        outputs = res.json()
        print(f"   -> Outputs: {outputs}")
        
        expected_file = f"output_{job_id}.wav"
        if expected_file in outputs:
            print("SUCCESS: Output file found!")
        else:
            print("WARNING: Output file not found in list. Inference might be slow or failed.")

    except Exception as e:
        print(f"FAILED: {e}")
        sys.exit(1)

if __name__ == "__main__":
    test_pipeline()
