import json
import os

path = "c:/Users/asus/OneDrive/Desktop/AURA-Adaptive-User-Role-Assistant-/backend/local_history.json"
if os.path.exists(path):
    with open(path, "r") as f:
        data = json.load(f)
    
    modified = False
    for uid, sessions in data.items():
        for aid, details in sessions.items():
            if "created_at" in details and isinstance(details["created_at"], str):
                if "T" in details["created_at"] and not details["created_at"].endswith("Z"):
                    details["created_at"] += "Z"
                    modified = True
                    
    if modified:
        with open(path, "w") as f:
            json.dump(data, f, indent=2)
        print("Successfully repaired timestamps in local_history.json")
    else:
        print("No timestamps needed repair.")
else:
    print("local_history.json not found.")
