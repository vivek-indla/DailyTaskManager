from datetime import datetime, timezone
from bson import ObjectId
from db import get_collection
from models.goal_model import build_weekly_goal_doc, build_six_month_goal_doc, generate_milestone_id
from utils.validators import to_object_id, serialize_doc, serialize_list

class GoalService:
    @staticmethod
    def _weekly_col():
        return get_collection("weekly_goals")

    @staticmethod
    def _six_month_col():
        return get_collection("six_month_goals")

    # ==========================================
    # WEEKLY GOALS
    # ==========================================
    @staticmethod
    def get_weekly_goals(user_id: str):
        cursor = GoalService._weekly_col().find({"user_id": str(user_id)}).sort("createdAt", -1)
        return serialize_list(list(cursor))

    @staticmethod
    def create_weekly_goal(user_id: str, data: dict):
        title = data.get("title", "").strip()
        if not title:
            raise ValueError("Weekly goal title is required")

        doc = build_weekly_goal_doc(user_id, data)
        result = GoalService._weekly_col().insert_one(doc)
        doc["_id"] = result.inserted_id
        return serialize_doc(doc)

    @staticmethod
    def update_weekly_goal(user_id: str, goal_id: str, data: dict):
        obj_id = to_object_id(goal_id)
        filter_query = {"user_id": str(user_id)}
        if obj_id:
            filter_query["$or"] = [{"_id": obj_id}, {"_id": str(goal_id)}]
        else:
            filter_query["_id"] = str(goal_id)

        existing = GoalService._weekly_col().find_one(filter_query)
        if not existing:
            return None

        update_fields = {}
        for key in ["title", "description", "unit", "startDate", "endDate"]:
            if key in data and data[key] is not None:
                update_fields[key] = str(data[key]).strip()

        target = existing.get("target", 10)
        if "target" in data and data["target"] is not None:
            target = max(1, int(data["target"]))
            update_fields["target"] = target

        if "currentProgress" in data and data["currentProgress"] is not None:
            prog = int(data["currentProgress"])
            update_fields["currentProgress"] = max(0, min(prog, target))

        update_fields["updatedAt"] = datetime.now(timezone.utc).isoformat()

        GoalService._weekly_col().update_one(filter_query, {"$set": update_fields})
        updated = GoalService._weekly_col().find_one(filter_query)
        return serialize_doc(updated)

    @staticmethod
    def delete_weekly_goal(user_id: str, goal_id: str):
        obj_id = to_object_id(goal_id)
        filter_query = {"user_id": str(user_id)}
        if obj_id:
            filter_query["$or"] = [{"_id": obj_id}, {"_id": str(goal_id)}]
        else:
            filter_query["_id"] = str(goal_id)

        res = GoalService._weekly_col().delete_one(filter_query)
        return res.deleted_count > 0

    # ==========================================
    # 6-MONTH STRATEGIC GOALS
    # ==========================================
    @staticmethod
    def get_six_month_goals(user_id: str):
        cursor = GoalService._six_month_col().find({"user_id": str(user_id)}).sort("createdAt", -1)
        return serialize_list(list(cursor))

    @staticmethod
    def create_six_month_goal(user_id: str, data: dict):
        title = data.get("title", "").strip()
        if not title:
            raise ValueError("6-month goal title is required")

        doc = build_six_month_goal_doc(user_id, data)
        result = GoalService._six_month_col().insert_one(doc)
        doc["_id"] = result.inserted_id
        return serialize_doc(doc)

    @staticmethod
    def update_six_month_goal(user_id: str, goal_id: str, data: dict):
        obj_id = to_object_id(goal_id)
        filter_query = {"user_id": str(user_id)}
        if obj_id:
            filter_query["$or"] = [{"_id": obj_id}, {"_id": str(goal_id)}]
        else:
            filter_query["_id"] = str(goal_id)

        existing = GoalService._six_month_col().find_one(filter_query)
        if not existing:
            return None

        update_fields = {}
        for key in ["title", "description", "startDate", "targetDate", "notes"]:
            if key in data and data[key] is not None:
                update_fields[key] = str(data[key]).strip()

        if "milestones" in data and isinstance(data["milestones"], list):
            milestones = data["milestones"]
            update_fields["milestones"] = milestones
            total_m = len(milestones)
            comp_m = sum(1 for m in milestones if m.get("completed"))
            update_fields["progress"] = round((comp_m / total_m) * 100) if total_m > 0 else 0
        elif "progress" in data and data["progress"] is not None:
            update_fields["progress"] = max(0, min(100, int(data["progress"])))

        update_fields["updatedAt"] = datetime.now(timezone.utc).isoformat()

        GoalService._six_month_col().update_one(filter_query, {"$set": update_fields})
        updated = GoalService._six_month_col().find_one(filter_query)
        return serialize_doc(updated)

    @staticmethod
    def toggle_milestone(user_id: str, goal_id: str, milestone_id: str, completed_val=None):
        obj_id = to_object_id(goal_id)
        filter_query = {"user_id": str(user_id)}
        if obj_id:
            filter_query["$or"] = [{"_id": obj_id}, {"_id": str(goal_id)}]
        else:
            filter_query["_id"] = str(goal_id)

        goal = GoalService._six_month_col().find_one(filter_query)
        if not goal:
            return None

        milestones = goal.get("milestones", [])
        milestone_found = False
        for m in milestones:
            if m.get("id") == str(milestone_id):
                if completed_val is not None:
                    m["completed"] = bool(completed_val)
                else:
                    m["completed"] = not m.get("completed", False)
                milestone_found = True
                break

        if not milestone_found:
            return None

        total_m = len(milestones)
        comp_m = sum(1 for m in milestones if m.get("completed"))
        progress = round((comp_m / total_m) * 100) if total_m > 0 else 0

        update_doc = {
            "milestones": milestones,
            "progress": progress,
            "updatedAt": datetime.now(timezone.utc).isoformat()
        }

        GoalService._six_month_col().update_one(filter_query, {"$set": update_doc})
        updated = GoalService._six_month_col().find_one(filter_query)
        return serialize_doc(updated)

    @staticmethod
    def delete_six_month_goal(user_id: str, goal_id: str):
        obj_id = to_object_id(goal_id)
        filter_query = {"user_id": str(user_id)}
        if obj_id:
            filter_query["$or"] = [{"_id": obj_id}, {"_id": str(goal_id)}]
        else:
            filter_query["_id"] = str(goal_id)

        res = GoalService._six_month_col().delete_one(filter_query)
        return res.deleted_count > 0
