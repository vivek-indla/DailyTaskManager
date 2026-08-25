import uuid
from datetime import datetime, timezone

def generate_milestone_id():
    return uuid.uuid4().hex[:12]

def build_weekly_goal_doc(user_id: str, data: dict) -> dict:
    now = datetime.now(timezone.utc).isoformat()
    target = int(data.get("target", 10))
    current_progress = int(data.get("currentProgress", 0))
    
    return {
        "user_id": str(user_id),
        "title": (data.get("title") or "").strip(),
        "description": (data.get("description") or "").strip(),
        "target": target if target > 0 else 1,
        "currentProgress": max(0, min(current_progress, target if target > 0 else 1)),
        "unit": (data.get("unit") or "items").strip(),
        "startDate": (data.get("startDate") or "").strip(),
        "endDate": (data.get("endDate") or "").strip(),
        "createdAt": data.get("createdAt", now),
        "updatedAt": now
    }

def build_six_month_goal_doc(user_id: str, data: dict) -> dict:
    now = datetime.now(timezone.utc).isoformat()
    raw_milestones = data.get("milestones", [])
    
    formatted_milestones = []
    for m in raw_milestones:
        if isinstance(m, str):
            if m.strip():
                formatted_milestones.append({
                    "id": generate_milestone_id(),
                    "title": m.strip(),
                    "completed": False
                })
        elif isinstance(m, dict):
            title = (m.get("title") or "").strip()
            if title:
                formatted_milestones.append({
                    "id": m.get("id") or generate_milestone_id(),
                    "title": title,
                    "completed": bool(m.get("completed", False))
                })
                
    completed_count = sum(1 for m in formatted_milestones if m.get("completed"))
    total_milestones = len(formatted_milestones)
    progress = round((completed_count / total_milestones) * 100) if total_milestones > 0 else int(data.get("progress", 0))

    return {
        "user_id": str(user_id),
        "title": (data.get("title") or "").strip(),
        "description": (data.get("description") or "").strip(),
        "startDate": (data.get("startDate") or "").strip(),
        "targetDate": (data.get("targetDate") or "").strip(),
        "progress": progress,
        "milestones": formatted_milestones,
        "notes": (data.get("notes") or "").strip(),
        "createdAt": data.get("createdAt", now),
        "updatedAt": now
    }
