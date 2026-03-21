# AURA — Flask Backend
# Owner: Member B

from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import firebase_admin
from firebase_admin import credentials, auth as fb_auth
import json, os
from dotenv import load_dotenv

load_dotenv()
app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})

# Firebase init
try:
    cred = credentials.Certificate(os.getenv("FIREBASE_SERVICE_ACCOUNT", "dummy.json"))
    firebase_admin.initialize_app(cred)
    FIREBASE_ENABLED = True
    print("SUCCESS: Firebase Admin SDK Initialized.")
except Exception as e:
    print(f"Warning: Firebase Admin SDK bypassing (Service account missing): {e}")
    FIREBASE_ENABLED = False

from parser import extract_text
from firestore_client import save_analysis, get_history, get_analysis, delete_analysis
from ml.extractor import extract_skills
from ml.gap_scorer import score_gaps, find_closest_skill_in_index
from ml.pathway import generate_pathway

# Load course catalog once at startup
with open("catalog.json") as f:
    CATALOG = json.load(f)

def get_uid(req):
    if not FIREBASE_ENABLED:
        print("DEBUG: Firebase not enabled, using mock_user_123")
        return "mock_user_123"
    try:
        token = req.headers.get("Authorization", "").replace("Bearer ", "")
        if not token:
            print("DEBUG: No Authorization token found, using mock_user_123")
            return "mock_user_123"
        decoded = fb_auth.verify_id_token(token)
        print(f"DEBUG: Authenticated UID: {decoded['uid']}")
        return decoded["uid"]
    except Exception as e:
        print(f"DEBUG: Firebase Auth verification failed ({e}), using mock_user_123")
        return "mock_user_123"


@app.route("/health")
def health():
    return jsonify({"status": "ok"})


@app.route("/analyze", methods=["POST"])
def analyze():
    try:
        uid = get_uid(request)
        resume_file = request.files.get("resume_file")
        jd_text = request.form.get("jd_text", "")

        resume_text = extract_text(resume_file)
        user_skills = extract_skills(resume_text)
        jd_skills   = extract_skills(jd_text)

        gaps, match_score, roadmap_matches = score_gaps(user_skills, jd_skills, CATALOG)
        result = generate_pathway(gaps, CATALOG)
     
        # Guess job title for history indexing
        job_title_guess = "General Analysis"
        if roadmap_matches:
            job_title_guess = roadmap_matches[0].get("skill", "Analysis")
        elif jd_skills:
            job_title_guess = jd_skills[0].title()

        analysis_id = f"{uid}_{int(__import__('time').time())}"
        response = {
            "analysis_id":     analysis_id,
            "user_skills":     user_skills,
            "jd_skills":       jd_skills,
            "gaps":            gaps,
            "pathway":         result["pathway"],
            "reasoning":       result["reasoning"],
            "match_score":     match_score,
            "total_hours":     result["total_hours"],
            "roadmap_matches": roadmap_matches,
            "job_title_guess": job_title_guess,
        }
        # Explicit opt-in save: the frontend Dashboard now has a "Save to History" button.
        # We no longer automatically pollute the database with unsaved queries.
        return jsonify(response)
    except Exception as e:
        import traceback
        error_details = traceback.format_exc()
        print(error_details)
        return jsonify({"error": str(e), "trace": error_details}), 500



@app.route("/save", methods=["POST"])
def save():
    uid = get_uid(request)
    data = request.get_json()
    save_analysis(uid, data["analysis_id"], data)
    return jsonify({"saved": True})


@app.route("/history", methods=["GET"])
def history():
    uid = get_uid(request)
    return jsonify({"analyses": get_history(uid)})


@app.route("/history/<analysis_id>", methods=["GET", "DELETE"])
def history_detail(analysis_id):
    uid = get_uid(request)
    if request.method == "DELETE":
        try:
            print(f"DEBUG: Attempting to delete {analysis_id} for user {uid}")
            success = delete_analysis(uid, analysis_id)
            if success:
                return jsonify({"success": True})
            else:
                print(f"DEBUG: Deletion failed for {analysis_id}")
                return jsonify({"success": False, "error": "Deletion failed in storage layer"}), 500
        except Exception as e:
            print(f"ERROR: Exception during deletion: {e}")
            return jsonify({"success": False, "error": str(e)}), 500
    return jsonify(get_analysis(uid, analysis_id))


@app.route("/report/<analysis_id>", methods=["GET"])
def report(analysis_id):
    uid = get_uid(request)
    data = get_analysis(uid, analysis_id)
    # TODO: Member B — generate PDF with reportlab and return send_file(...)
    return jsonify({"message": "PDF generation coming soon"})


@app.route("/roadmap/<category>", methods=["GET"])
def get_roadmap(category):
    # Determine the filename from the category
    filename = category.lower().replace(" ", "-") + ".md"
    data_dir = os.path.join(os.path.dirname(__file__), "..", "data")
    filepath = os.path.join(data_dir, filename)
    
    if not os.path.exists(filepath):
        return jsonify({"error": "Roadmap not found"}), 404
        
    try:
        from ml.process_data import _split_frontmatter
        with open(filepath, "r", encoding="utf-8") as f:
            text = f.read()
            
        fm, body = _split_frontmatter(text)
        
        # If there's a body, prepend the title and description cleanly
        title = fm.get("title", category.title())
        desc = fm.get("description", "")
        
        clean_md = f"# {title}\n"
        if desc:
            clean_md += f"*{desc}*\n\n---\n\n"
            
        # Some JSON files hide the real body in question.description
        question = fm.get("question", {})
        if isinstance(question, dict) and "description" in question:
             clean_md += str(question["description"]) + "\n\n"
             
        if body.strip():
             clean_md += body
        elif not question:
             # Basic fallback if there's no body at all
             clean_md += "### Core Topics\n*No detailed body section provided for this roadmap, but it represents the core path for this role.*\n\n"
             if "relatedRoadmaps" in fm:
                 clean_md += "### Related Learning Paths\n"
                 for r in fm["relatedRoadmaps"]:
                     clean_md += f"- **{r.replace('-', ' ').title()}**\n"
             if "seo" in fm and "keywords" in fm["seo"]:
                 clean_md += "\n### Key Skills Involved\n"
                 for k in fm["seo"]["keywords"][:10]:
                     clean_md += f"- {k.title()}\n"
                     
        return jsonify({"category": category, "content": clean_md})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    app.run(debug=True, port=int(os.getenv("PORT", 5000)), host='0.0.0.0')
