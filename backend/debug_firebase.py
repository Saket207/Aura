import os
import firebase_admin
from firebase_admin import credentials, firestore
from dotenv import load_dotenv

load_dotenv()

# Step 1: Check if dummy.json exists
json_path = os.getenv("FIREBASE_SERVICE_ACCOUNT", "dummy.json")
print(f"Checking for JSON at: {json_path}")
if not os.path.exists(json_path):
    print(f"ERROR: File '{json_path}' NOT FOUND in {os.getcwd()}")
    exit(1)

# Step 2: Try to initialize SDK
try:
    cred = credentials.Certificate(json_path)
    firebase_admin.initialize_app(cred)
    print("SUCCESS: Firebase Admin SDK Initialized!")
    
    # Step 3: Try to get Firestore client
    db = firestore.client()
    print("SUCCESS: Firestore Client obtained!")
    
    # Step 4: Try a test write
    print("Attempting test write to collection 'debug'...")
    db.collection("debug").document("test").set({"status": "CONNECTED", "at": str(__import__('datetime').datetime.now())})
    print("SUCCESS: Test write sent to Firestore!")

except Exception as e:
    print(f"CRITICAL ERROR during initialization: {e}")
    import traceback
    traceback.print_exc()
