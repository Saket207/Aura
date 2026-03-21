import os
import firebase_admin
from firebase_admin import credentials, firestore
import json

LOG_FILE = "firebase_debug_log.txt"

def log(msg):
    with open(LOG_FILE, "a") as f:
        f.write(msg + "\n")
    print(msg)

if os.path.exists(LOG_FILE):
    os.remove(LOG_FILE)

log("Starting Firebase Debug...")

try:
    with open("dummy.json", "r") as f:
        config = json.load(f)
    log("SUCCESS: dummy.json is valid JSON.")
    log(f"Project ID: {config.get('project_id')}")
    
    cred = credentials.Certificate("dummy.json")
    firebase_admin.initialize_app(cred)
    log("SUCCESS: Firebase Admin SDK Initialized.")
    
    db = firestore.client()
    log("SUCCESS: Firestore Client obtained.")
    
    log("Testing write...")
    db.collection("debug").document("test").set({"status": "OK", "time": str(__import__('datetime').datetime.now())})
    log("SUCCESS: Test write completed!")
    
except Exception as e:
    log(f"FAILED: {str(e)}")
    import traceback
    log(traceback.format_exc())
