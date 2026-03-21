# AURA — Unified Roadmap Parser
# Owner: Member C
# Recusively parses developer-roadmap content folders into a single unified knowledge_base.json.

import os
import re
import json
from urllib.parse import urlparse

ROADMAPS_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "data", "roadmaps")
OUTPUT_PATH = os.path.join(os.path.dirname(__file__), "..", "..", "data", "knowledge_base.json")
OLD_DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "data")

def clean_old_data():
    """Step 1: Delete all old .md files in the root of data/ so they're no longer used."""
    if not os.path.exists(OLD_DATA_DIR):
        return
    count = 0
    for file in os.listdir(OLD_DATA_DIR):
        if file.endswith(".md"):
            try:
                os.remove(os.path.join(OLD_DATA_DIR, file))
                count += 1
            except Exception as e:
                print(f"Failed to remove {file}: {e}")
    if count > 0:
        print(f"Deleted {count} old top-level .md files.")

def get_domain(url: str) -> str:
    try:
        parsed = urlparse(url)
        return parsed.netloc.lower()
    except Exception:
        return ""

def categorize_link(url: str, skill_name: str) -> str:
    domain = get_domain(url)
    if "youtube.com" in domain or "youtu.be" in domain:
        return "videos"
    if "developer.mozilla.org" in domain or "w3schools.com" in domain or "freecodecamp.org" in domain or "udemy.com" in domain or "coursera.org" in domain:
        return "courses"
    if skill_name.lower().replace(" ", "") in domain.replace(".", ""):
        return "official_docs"
    # Fallback to general articles
    return "articles"

def parse_node_file(filepath: str, roadmap_name: str, unified_kb: dict):
    # Filename like react@pL71nQr.md -> react
    filename = os.path.basename(filepath)
    if "@" in filename:
        skill_name = filename.split("@")[0].strip()
    else:
        skill_name = filename.replace(".md", "").strip()
        
    skill_key = skill_name.lower().replace("-", " ")
    if not skill_key:
        return

    with open(filepath, "r", encoding="utf-8") as f:
        content = f.read()

    # Step 1: Extract Description (first paragraph after the "# " heading)
    description = ""
    # Find heading
    heading_match = re.search(r"^#\s+(.+)$", content, re.MULTILINE)
    if heading_match:
        # Get everything after the heading
        post_heading = content[heading_match.end():]
        # Find first paragraph
        paras = re.split(r"\n\s*\n", post_heading.strip())
        for p in paras:
            p = p.strip()
            if p and not p.startswith("!") and not p.startswith("<")  and not p.startswith("["):
                # Clean Markdown artifacts
                description = p.replace("\n", " ").strip()
                description = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", description)
                break

    # Step 2: Extract all [title](url) links
    links = re.findall(r"\[([^\]]+)\]\((https?://[^\)]+)\)", content)
    
    # Init or fetch existing skill object
    if skill_key not in unified_kb:
        unified_kb[skill_key] = {
            "description": description,
            "roadmaps": [],
            "resources": {
                "official_docs": [],
                "articles": [],
                "videos": [],
                "courses": []
            }
        }
    
    sk_obj = unified_kb[skill_key]
    
    # Update description if the new one is better
    if len(description) > len(sk_obj["description"]):
        sk_obj["description"] = description
        
    # Append roadmap
    if roadmap_name not in sk_obj["roadmaps"]:
        sk_obj["roadmaps"].append(roadmap_name)
        
    # Process links
    for title, url in links:
        # Ignore roadmap.sh internal links that just point back, to avoid looping
        if url.startswith("https://roadmap.sh"):
            continue
            
        cat = categorize_link(url, skill_key)
        
        # Deduplicate
        existing_urls = [r["url"] for r in sk_obj["resources"][cat]]
        if url not in existing_urls:
            sk_obj["resources"][cat].append({
                "title": title.replace("\n", " ").strip(),
                "url": url.strip()
            })

def build_knowledge_base():
    clean_old_data()
    
    unified_kb = {}
    
    roadmaps_dir = os.path.abspath(ROADMAPS_DIR)
    if not os.path.exists(roadmaps_dir):
        print(f"ERROR: {roadmaps_dir} not found. Cannot run.")
        return unified_kb
        
    # Walk over data/roadmaps/
    for roadmap_folder in os.listdir(roadmaps_dir):
        content_dir = os.path.join(roadmaps_dir, roadmap_folder, "content")
        if not os.path.isdir(content_dir):
            continue
            
        print(f"Parsing roadmap: {roadmap_folder}")
        for root, dirs, files in os.walk(content_dir):
            for file in files:
                if file.endswith(".md"):
                    filepath = os.path.join(root, file)
                    parse_node_file(filepath, roadmap_folder, unified_kb)
                    
    # Clean up empty resource lists / empty topics
    final_kb = {}
    total_resources = 0
    for k, v in unified_kb.items():
        res_count = sum(len(l) for l in v["resources"].values())
        if len(v["description"]) < 5 and res_count == 0:
            continue # noise node
            
        final_kb[k] = v
        total_resources += res_count

    # Save it!
    with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(final_kb, f, indent=2)

    print("\n" + "="*50)
    print("  Unified Knowledge Base Generation Complete  ")
    print("="*50)
    print(f"Total Unique Skills: {len(final_kb)}")
    print(f"Total Resources:     {total_resources}")
    print(f"Saved to:            {OUTPUT_PATH}")
    
    return final_kb

if __name__ == "__main__":
    build_knowledge_base()
