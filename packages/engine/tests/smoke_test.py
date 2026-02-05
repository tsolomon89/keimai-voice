import requests
import time
import os

BASE_URL = "http://127.0.0.1:16543"

def test_root():
    print("Testing Root...")
    resp = requests.get(f"{BASE_URL}/")
    assert resp.status_code == 200
    print(resp.json())

def test_workflow():
    print("Testing Import...")
    # Create dummy wav
    with open("test.wav", "wb") as f:
        f.write(os.urandom(1024))
        
    files = {"file": ("test.wav", open("test.wav", "rb"), "audio/wav")}
    resp = requests.post(f"{BASE_URL}/voices/import", files=files)
    assert resp.status_code == 200
    path = resp.json()["path"]
    print(f"Imported: {path}")
    
    print("Testing Build Voice...")
    data = {"name": "TestVoice", "clips": [path]}
    resp = requests.post(f"{BASE_URL}/voices/build", data=data)
    assert resp.status_code == 200
    voice_id = resp.json()["id"]
    print(f"Built Voice: {voice_id}")
    
    print("Testing Synthesis...")
    req = {
        "text": "Hello world",
        "voiceId": voice_id,
        "params": {}
    }
    resp = requests.post(f"{BASE_URL}/tts/synthesize", json=req)
    assert resp.status_code == 200
    job_id = resp.json()["id"]
    print(f"Started Job: {job_id}")
    
    # Poll for completion
    for _ in range(10):
        # We don't have a specific job status endpoint exposed in the route list explicitly in the plan
        # but we can assume we might need one or verify via outputs.
        # Wait for the mock processing time
        time.sleep(0.5)
        
    print("Checking Outputs...")
    resp = requests.get(f"{BASE_URL}/outputs")
    outputs = resp.json()
    print(f"Outputs: {outputs}")
    assert len(outputs) > 0

if __name__ == "__main__":
    try:
        test_root()
        test_workflow()
        print("SEMOKE TESTS PASSED")
    except Exception as e:
        print(f"FAILED: {e}")
