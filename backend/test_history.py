from firestore_client import save_analysis, get_history, get_analysis
import os

# Mock data
uid = "test_user_789"
analysis_id = "test_id_123"
data = {
    "match_score": 85,
    "gaps": ["React", "Python"],
    "job_title_guess": "Full Stack Dev",
    "pathway": [],
    "reasoning": "Good match"
}

print("Saving analysis...")
save_analysis(uid, analysis_id, data)

print("Fetching history...")
history = get_history(uid)
print(f"History count: {len(history)}")
print(f"First item: {history[0]['job_title_guess']} - {history[0]['analysis_id']}")

print("Fetching detail...")
detail = get_analysis(uid, analysis_id)
print(f"Detail score: {detail.get('match_score')}")

if len(history) > 0 and detail.get('match_score') == 85:
    print("SUCCESS: History and Detail work!")
else:
    print("FAILURE: Issues detectd.")

# Cleanup test file? No, let's leave verified.
