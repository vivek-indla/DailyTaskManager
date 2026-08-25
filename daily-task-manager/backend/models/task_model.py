from datetime import datetime, timezone

def build_task_doc(user_id: str, data: dict) -> dict:
    now = datetime.now(timezone.utc).isoformat()
    today_str = datetime.now().strftime("%Y-%m-%d")
    
    return {
        "user_id": str(user_id),
        "title": (data.get("title") or "").strip(),
        "description": (data.get("description") or "").strip(),
        "date": (data.get("date") or today_str).strip(),
        "deadline": (data.get("deadline") or "").strip(),
        "priority": (data.get("priority") or "medium").lower().strip(),
        "category": (data.get("category") or "Other").strip(),
        "completed": bool(data.get("completed", False)),
        "completedAt": data.get("completedAt", None),
        "createdAt": data.get("createdAt", now),
        "updatedAt": now
    }
