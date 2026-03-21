# AURA — Gap Scorer
# Owner: Member C

import os
import pickle
import json

from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity
from rapidfuzz import fuzz
import numpy as np

# Load once at module level — expensive operation
model = SentenceTransformer("all-MiniLM-L6-v2")

_INDEX_PATH = os.path.join(os.path.dirname(__file__), "skills_index.pkl")
_KB_PATH = os.path.join(os.path.dirname(__file__), "..", "..", "data", "knowledge_base.json")

_SKILLS_INDEX = None
if os.path.exists(_INDEX_PATH):
    try:
        with open(_INDEX_PATH, "rb") as f:
            _SKILLS_INDEX = pickle.load(f)
            print(f"DEBUG: Vector index loaded ({len(_SKILLS_INDEX.get('records', []))} records)")
    except Exception as e:
        print(f"Warning: Failed to load skills index: {e}")

_KNOWLEDGE_BASE = {}
if os.path.exists(_KB_PATH):
    try:
        with open(_KB_PATH, "r", encoding="utf-8") as f:
            _KNOWLEDGE_BASE = json.load(f)
            print(f"DEBUG: Unified Knowledge Base loaded ({len(_KNOWLEDGE_BASE)} skills)")
    except Exception as e:
        print(f"Warning: Failed to load knowledge_base.json: {e}")

def score_gaps(resume_skills: list, jd_skills: list, catalog: list) -> tuple:
    """
    Core gap scoring algorithm — Optimized with batch encoding.
    """
    if not jd_skills:
        return [], 0, []

    # 1. BATCH ENCODE all JD skills at once (Huge performance win!)
    jd_embeddings = model.encode(jd_skills)
    
    gaps            = []
    roadmap_matches = []
    matched_count   = 0

    # 2. Process each skill
    for i, jd_skill in enumerate(jd_skills):
        try:
            best_ko = _find_best_match_vectorized(jd_skill, jd_embeddings[i])
            roadmap_matches.append(best_ko)
        except Exception:
            best_ko = {"skill": jd_skill, "description": "", "resources": {}}

        # Check if user already has it
        best_score = 0
        if resume_skills:
            best_score = max(
                fuzz.token_sort_ratio(jd_skill, r_skill)
                for r_skill in resume_skills
            )

        if best_score >= 75:
            matched_count += 1
            continue

        gap_severity = round(1 - best_score / 100, 2)
        gaps.append({
            "skill":              jd_skill,
            "gap_severity":       gap_severity,
            "knowledge_object":   best_ko,
            "reason":             "Not found in resume" if best_score == 0
                                  else f"Partial match ({best_score}%)",
        })

    gaps.sort(key=lambda g: g["gap_severity"], reverse=True)
    match_score = round(matched_count / len(jd_skills) * 100)

    return gaps, match_score, roadmap_matches


# ────────────────────────────────────────────────────────
# Deep Knowledge Base Gap Analysis 
# ────────────────────────────────────────────────────────

def _find_best_match_vectorized(jd_skill: str, query_embedding: np.ndarray) -> dict:
    if _SKILLS_INDEX is None:
        return {"skill": jd_skill, "description": "", "resources": {}}

    records = _SKILLS_INDEX.get("records", [])
    if not records:
        return {"skill": jd_skill, "description": "", "resources": {}}

    # Fast path: Exact string match
    for r in records:
        if r["skill"].lower() == jd_skill.lower():
            ko = _KNOWLEDGE_BASE.get(r["skill"], {})
            cat = ko.get("roadmaps", [""])[0] if ko.get("roadmaps") else jd_skill
            return {
                "query": jd_skill,
                "matched_skill": r["skill"],
                "category": cat,
                "description": ko.get("description", ""),
                "resources": ko.get("resources", {}),
                "similarity_score": 1.0
            }

    # Similarity pass
    index_embeddings = np.array([r["embedding"] for r in records])
    similarities = cosine_similarity(query_embedding.reshape(1, -1), index_embeddings)[0]
    
    best_idx = int(np.argmax(similarities))
    best_rec = records[best_idx]
    
    ko = _KNOWLEDGE_BASE.get(best_rec["skill"], {})
    cat = ko.get("roadmaps", [""])[0] if ko.get("roadmaps") else best_rec["skill"]
    
    return {
        "query": jd_skill,
        "matched_skill": best_rec["skill"],
        "category": cat,
        "description": ko.get("description", ""),
        "resources": ko.get("resources", {}),
        "similarity_score": round(float(similarities[best_idx]), 4),
    }

def find_closest_skill_in_index(jd_skill: str) -> dict:
    emb = model.encode([jd_skill])[0]
    return _find_best_match_vectorized(jd_skill, emb)
