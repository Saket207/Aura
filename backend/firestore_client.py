import json
import os
from firebase_admin import firestore
from datetime import datetime, timezone

LOCAL_DB_PATH = os.path.join(os.path.dirname(__file__), "local_history.json")

def get_db():
    try:
        return firestore.client()
    except Exception as e:
        print(f"Firestore Client Error: {e}")
        return None

def _load_local():
    if not os.path.exists(LOCAL_DB_PATH):
        return {}
    try:
        with open(LOCAL_DB_PATH, "r") as f:
            return json.load(f)
    except Exception:
        return {}

def _save_local_db(data):
    with open(LOCAL_DB_PATH, "w") as f:
        json.dump(data, f, indent=2)

def save_analysis(uid: str, analysis_id: str, data: dict):
    metadata = {
        "uid":         uid,
        "analysis_id": analysis_id,
        "created_at":  datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        "match_score": data.get("match_score", 0),
        "gap_count":   len(data.get("gaps", [])),
        "job_title_guess": data.get("job_title_guess", "Analysis"),
        "full_result": data,
    }

    db = get_db()
    if db:
        try:
            doc_id = f"{uid}_{analysis_id}"
            db.collection("analyses").document(doc_id).set(metadata)
            print(f"[CLOUD SYNC] Analysis {analysis_id} saved to Firestore successfully.")
        except Exception as e:
            print(f"[ERROR] Firestore Save Error: {e}")
    else:
        print("[LOCAL ONLY] Firebase not connected. Saving to local_history.json.")
        # Fallback to local JSON
        local_data = _load_local()
        if uid not in local_data:
            local_data[uid] = {}
        local_data[uid][analysis_id] = metadata
        _save_local_db(local_data)

def get_history(uid: str) -> list:
    db = get_db()
    if db:
        docs = db.collection("analyses").where("uid", "==", uid).stream()
        results = [
            {
                "analysis_id":    d.get("analysis_id"),
                "created_at":     d.get("created_at"),
                "match_score":    d.get("match_score"),
                "gap_count":      d.get("gap_count"),
                "job_title_guess": d.get("job_title_guess", "Analysis"),
            }
            for doc in docs
            for d in [doc.to_dict()]
        ]
        return sorted(results, key=lambda x: x.get("created_at", ""), reverse=True)
    else:
        # Fallback to local JSON
        local_data = _load_local()
        user_history = local_data.get(uid, {})
        # Sort by date descending
        sorted_items = sorted(
            user_history.values(), 
            key=lambda x: x.get("created_at", ""), 
            reverse=True
        )
        return [
            {
                "analysis_id":    item.get("analysis_id"),
                "created_at":     item.get("created_at"),
                "match_score":    item.get("match_score"),
                "gap_count":      item.get("gap_count"),
                "job_title_guess": item.get("job_title_guess", "Analysis"),
            }
            for item in sorted_items
        ]

def get_analysis(uid: str, analysis_id: str) -> dict:
    db = get_db()
    if db:
        doc_id = f"{uid}_{analysis_id}"
        doc = db.collection("analyses").document(doc_id).get()
        if not doc.exists:
            return {}
        return doc.to_dict().get("full_result", {})
    else:
        # Fallback to local JSON
        local_data = _load_local()
        return local_data.get(uid, {}).get(analysis_id, {}).get("full_result", {})

def delete_analysis(uid: str, analysis_id: str):
    db = get_db()
    if db:
        try:
            doc_id = f"{uid}_{analysis_id}"
            print(f"DEBUG: Deleting Firestore document: {doc_id}")
            db.collection("analyses").document(doc_id).delete()
            print(f"[CLOUD SYNC] Analysis {analysis_id} deleted successfully.")
            return True
        except Exception as e:
            print(f"[ERROR] Firestore Delete Error for {doc_id}: {e}")
            return False
    else:
        # Fallback to local JSON
        local_data = _load_local()
        if uid in local_data and analysis_id in local_data[uid]:
            del local_data[uid][analysis_id]
            _save_local_db(local_data)
            return True
        return False
