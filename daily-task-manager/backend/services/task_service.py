import re
from datetime import datetime, timezone
from bson import ObjectId
from db import get_collection
from models.task_model import build_task_doc
from utils.validators import to_object_id, serialize_doc, serialize_list

class TaskService:
    @staticmethod
    def _collection():
        return get_collection("tasks")

    @staticmethod
    def get_tasks(user_id: str, date=None, status=None, priority=None, category=None, search=None):
        query = {"user_id": str(user_id)}

        if date:
            query["date"] = date.strip()

        if status:
            status_clean = status.strip().lower()
            if status_clean == "completed":
                query["completed"] = True
            elif status_clean == "pending":
                query["completed"] = False

        if priority and priority.strip().lower() != "all":
            query["priority"] = priority.strip().lower()

        if category and category.strip().lower() != "all":
            query["category"] = category.strip()

        if search and search.strip():
            escaped_search = re.escape(search.strip())
            regex = {"$regex": escaped_search, "$options": "i"}
            query["$or"] = [
                {"title": regex},
                {"description": regex},
                {"category": regex}
            ]

        cursor = TaskService._collection().find(query).sort([("date", -1), ("createdAt", -1)])
        tasks = list(cursor)
        return serialize_list(tasks)

    @staticmethod
    def get_task_by_id(user_id: str, task_id: str):
        obj_id = to_object_id(task_id)
        query = {"user_id": str(user_id)}
        if obj_id:
            query["$or"] = [{"_id": obj_id}, {"_id": str(task_id)}]
        else:
            query["_id"] = str(task_id)

        task = TaskService._collection().find_one(query)
        return serialize_doc(task)

    @staticmethod
    def create_task(user_id: str, data: dict):
        title = data.get("title", "").strip()
        if not title:
            raise ValueError("Task title is required")

        doc = build_task_doc(user_id, data)
        result = TaskService._collection().insert_one(doc)
        doc["_id"] = result.inserted_id
        return serialize_doc(doc)

    @staticmethod
    def update_task(user_id: str, task_id: str, data: dict):
        obj_id = to_object_id(task_id)
        filter_query = {"user_id": str(user_id)}
        if obj_id:
            filter_query["$or"] = [{"_id": obj_id}, {"_id": str(task_id)}]
        else:
            filter_query["_id"] = str(task_id)

        existing = TaskService._collection().find_one(filter_query)
        if not existing:
            return None

        update_fields = {}
        for key in ["title", "description", "date", "deadline", "priority", "category"]:
            if key in data and data[key] is not None:
                update_fields[key] = str(data[key]).strip() if key != "priority" else str(data[key]).strip().lower()

        if "completed" in data and data["completed"] is not None:
            new_completed = bool(data["completed"])
            update_fields["completed"] = new_completed
            if new_completed != existing.get("completed", False):
                update_fields["completedAt"] = datetime.now(timezone.utc).isoformat() if new_completed else None

        update_fields["updatedAt"] = datetime.now(timezone.utc).isoformat()

        TaskService._collection().update_one(filter_query, {"$set": update_fields})
        updated = TaskService._collection().find_one(filter_query)
        return serialize_doc(updated)

    @staticmethod
    def toggle_complete(user_id: str, task_id: str, completed_val=None):
        obj_id = to_object_id(task_id)
        filter_query = {"user_id": str(user_id)}
        if obj_id:
            filter_query["$or"] = [{"_id": obj_id}, {"_id": str(task_id)}]
        else:
            filter_query["_id"] = str(task_id)

        existing = TaskService._collection().find_one(filter_query)
        if not existing:
            return None

        if completed_val is not None:
            target_completed = bool(completed_val)
        else:
            target_completed = not existing.get("completed", False)

        now = datetime.now(timezone.utc).isoformat()
        completed_at = now if target_completed else None

        update_doc = {
            "completed": target_completed,
            "completedAt": completed_at,
            "updatedAt": now
        }

        TaskService._collection().update_one(filter_query, {"$set": update_doc})
        updated = TaskService._collection().find_one(filter_query)
        return serialize_doc(updated)

    @staticmethod
    def delete_task(user_id: str, task_id: str):
        obj_id = to_object_id(task_id)
        filter_query = {"user_id": str(user_id)}
        if obj_id:
            filter_query["$or"] = [{"_id": obj_id}, {"_id": str(task_id)}]
        else:
            filter_query["_id"] = str(task_id)

        result = TaskService._collection().delete_one(filter_query)
        return result.deleted_count > 0
