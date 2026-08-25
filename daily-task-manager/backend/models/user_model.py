from datetime import datetime, timezone
from utils.validators import serialize_doc

def build_user_doc(name: str, email: str, password_hash: str) -> dict:
    now = datetime.now(timezone.utc).isoformat()
    return {
        "name": name.strip(),
        "email": email.strip().lower(),
        "passwordHash": password_hash,
        "createdAt": now,
        "updatedAt": now
    }

def sanitize_user(user_doc: dict) -> dict:
    if not user_doc:
        return None
    serialized = serialize_doc(user_doc)
    serialized.pop("passwordHash", None)
    return serialized
