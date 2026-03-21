# AURA — Pathway Generator
# Owner: Member C

def generate_pathway(gaps: list, catalog: list) -> dict:
    """
    Build ordered learning pathway from sorted gaps using Knowledge Objects.
    No LLM — pure template-based generation.
    Deterministic, reproducible, deep semantic reasoning.
    """
    pathway     = []
    total_hours = 0

    for i, gap in enumerate(gaps):
        ko = gap.get("knowledge_object", {})
        
        # Estimate duration (since roadmaps don't have explicit hours like the hardcoded catalog did)
        hours = 10
        total_hours += hours
        
        # Look for a resource URL (fallback to roadmap.sh category link)
        courses = ko.get("resources", {}).get("courses", [])
        articles = ko.get("resources", {}).get("articles", [])
        videos = ko.get("resources", {}).get("videos", [])
        
        fallback_url = f"https://roadmap.sh"
        best_url = fallback_url
        if courses:
            best_url = courses[0]["url"]
        elif videos:
            best_url = videos[0]["url"]
        elif articles:
            best_url = articles[0]["url"]

        pathway.append({
            "order":          i + 1,
            "course_id":      ko.get("skill", gap["skill"]).lower().replace(" ", "_"),
            "title":          ko.get("skill", gap["skill"]),
            "duration_hours": hours,
            "url":            best_url,
            "why":            _generate_why(gap, i),
            "knowledge_object": ko
        })

    reasoning = _generate_reasoning(gaps)

    return {
        "pathway":     pathway,
        "reasoning":   reasoning,
        "total_hours": total_hours,
    }

def _generate_why(gap: dict, index: int) -> str:
    severity = gap["gap_severity"]
    skill    = gap["skill"]
    ko       = gap.get("knowledge_object", {})
    desc     = ko.get("description", "")

    if severity > 0.8:
        base = f"{skill} is a critical gap for this role. Start here first."
    elif severity > 0.5:
        base = f"You have partial exposure to {skill}. We recommend solidifying your understanding here."
    else:
        base = f"You have familiarity with {skill}. This module will close the remaining knowledge gap."
        
    if desc:
        return f"{base}\n\nWhat it is: {desc}"
    return base


def _generate_reasoning(gaps: list) -> str:
    if not gaps:
        return "Great news — your resume closely matches the job requirements. No major gaps found."

    top3 = [g["skill"] for g in gaps[:3]]
    total_hours = len(gaps) * 10

    return (
        f"Your resume shows strong alignment in some areas, but the role "
        f"requires expertise in {', '.join(top3)}. "
        f"The pathway below leverages direct community roadmaps to address your {len(gaps)} skill gap(s) "
        f"in order of importance. "
        f"Estimated total learning time: {total_hours} hours."
    )
