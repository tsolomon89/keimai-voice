
import requests
import json
import time

url = "http://127.0.0.1:16543/tts/synthesize"
payload = {
    "text": "This is a verification test verifying the neural engine fix.",
    "voiceId": "7b7f7437-69cc-4201-a1ca-59271a271979"
}

print(f"Sending request to {url}...")
try:
    response = requests.post(url, json=payload)
    print(f"Status: {response.status_code}")
    print(f"Response: {response.text}")
except Exception as e:
    print(f"Failed to connect: {e}")
