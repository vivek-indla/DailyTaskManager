import re
from datetime import datetime
from bson import ObjectId

EMAIL_REGEX = re.compile(r"^[\w\.-]+@[\w\.-]+\.\w+$")
DATE_REGEX = re.compile(r"^\d{4}-\d{2}-\d{2}$")

def is_valid_email(email: str) -> bool:
    if not email or not isinstance(email, str):
        return False
    return bool(EMAIL_REGEX.match(email.strip()))

def is_valid_date(date_str: str) -> bool:
    if not date_str or not isinstance(date_str, str):
        return False
    if not DATE_REGEX.match(date_str.strip()):
        return False
    try:
        datetime.strptime(date_str.strip(), "%Y-%m-%d")
        return True
    except ValueError:
        return False

def to_object_id(id_str):
    """Converts a string to ObjectId if valid, else returns None or original string."""
    if not id_str:
        return None
    if isinstance(id_str, ObjectId):
        return id_str
    try:
        return ObjectId(id_str)
    except Exception:
        return None

def serialize_doc(doc):
    """Transforms a MongoDB document into a JSON-serializable dictionary with string ID."""
    if doc is None:
        return None
    
    serialized = {}
    for key, value in doc.items():
        if key == "_id":
            serialized["id"] = str(value)
            serialized["_id"] = str(value)
        elif isinstance(value, ObjectId):
            serialized[key] = str(value)
        elif isinstance(value, datetime):
            serialized[key] = value.isoformat()
        elif isinstance(value, list):
            serialized[key] = [
                serialize_doc(item) if isinstance(item, dict) else (str(item) if isinstance(item, ObjectId) else item)
                for item in value
            ]
        elif isinstance(value, dict):
            serialized[key] = serialize_doc(value)
        else:
            serialized[key] = value
    return serialized

def serialize_list(docs):
    return [serialize_doc(d) for d in docs if d is not None]
