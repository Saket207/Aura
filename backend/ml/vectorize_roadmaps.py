# AURA — Unified Vectorizer
# Owner: Member C
# Embeds the deep knowledge_base.json into sentence-transformers vectors for high-speed, local neural matching.

import os
import sys
import pickle
import time
import json
from sentence_transformers import SentenceTransformer

MODEL_NAME  = "all-MiniLM-L6-v2"
KB_PATH = os.path.join(os.path.dirname(__file__), "..", "..", "data", "knowledge_base.json")
OUTPUT_PATH = os.path.join(os.path.dirname(__file__), "skills_index.pkl")

def build_skills_index():
    print(f"[1/3] Loading Unified Knowledge Base from {KB_PATH}...")
    if not os.path.exists(KB_PATH):
        print("ERROR: knowledge_base.json not found! Run process_data.py first.")
        return
        
    with open(KB_PATH, "r", encoding="utf-8") as f:
        kb = json.load(f)
        
    skill_keys = list(kb.keys())
    skill_texts = []
    
    print(f"      Loaded {len(skill_keys)} deep knowledge nodes.")
    print(f"[2/3] Loading model '{MODEL_NAME}' and computing context strings...")
    
    for k in skill_keys:
        obj = kb[k]
        # Build text description: skill name + description + top 10 resource titles
        titles = []
        for cat in ["official_docs", "courses", "videos", "articles"]:
            for r in obj["resources"][cat]:
                titles.append(r["title"])
                
        text = f"{k} {obj.get('description', '')} {' '.join(titles[:10])}"
        skill_texts.append(text)
        
    t0 = time.time()
    model = SentenceTransformer(MODEL_NAME)
    
    # Batch encode everything
    embeddings = model.encode(skill_texts, show_progress_bar=True, batch_size=128)
    elapsed = time.time() - t0
    print(f"      Encoded {len(skill_texts)} skills in {elapsed:.1f}s")
    
    print(f"[3/3] Saving lightweight Vector Index to {OUTPUT_PATH}...")
    records = []
    for k, emb in zip(skill_keys, embeddings):
        records.append({
            "skill": k,
            # We don't need to store the whole heavy object in the pickle anymore!
            # The gap_scorer will load the knowledge_base.json directly for O(1) lookups.
            "embedding": emb,
        })
        
    index = {
        "model_name": MODEL_NAME,
        "records": records,
        "total_skills": len(records),
    }
    
    with open(OUTPUT_PATH, "wb") as f:
        pickle.dump(index, f)
        
    file_size_kb = os.path.getsize(OUTPUT_PATH) / 1024
    print(f"      Done! Index size: {file_size_kb:.1f} KB ({index['total_skills']} skills)")

if __name__ == "__main__":
    print("=" * 50)
    print("  AURA — Knowledge Object Vectorizer  ")
    print("=" * 50)
    build_skills_index()
