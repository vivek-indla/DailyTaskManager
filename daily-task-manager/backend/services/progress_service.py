from datetime import datetime, timedelta
from db import get_collection
from utils.validators import serialize_list

class ProgressService:
    @staticmethod
    def _tasks_col():
        return get_collection("tasks")

    @staticmethod
    def get_dashboard_stats(user_id: str):
        tasks = list(ProgressService._tasks_col().find({"user_id": str(user_id)}))
        total = len(tasks)
        completed = sum(1 for t in tasks if t.get("completed"))
        pending = total - completed
        rate = round((completed / total) * 100) if total > 0 else 0

        return {
            "totalTasks": total,
            "completedTasks": completed,
            "pendingTasks": pending,
            "completionRate": rate
        }

    @staticmethod
    def get_daily_stats(user_id: str, date_str=None):
        if not date_str:
            date_str = datetime.now().strftime("%Y-%m-%d")

        tasks = list(ProgressService._tasks_col().find({
            "user_id": str(user_id),
            "date": str(date_str)
        }))
        
        total = len(tasks)
        completed = sum(1 for t in tasks if t.get("completed"))
        pending = total - completed
        rate = round((completed / total) * 100) if total > 0 else 0

        return {
            "date": date_str,
            "total": total,
            "completed": completed,
            "pending": pending,
            "completionRate": rate,
            "tasks": serialize_list(tasks)
        }

    @staticmethod
    def get_weekly_stats(user_id: str, start_date=None, end_date=None):
        now = datetime.now()
        if not start_date or not end_date:
            # Default to current Mon-Sun week
            start = now - timedelta(days=now.weekday())
            end = start + timedelta(days=6)
            start_date = start.strftime("%Y-%m-%d")
            end_date = end.strftime("%Y-%m-%d")

        tasks = list(ProgressService._tasks_col().find({
            "user_id": str(user_id),
            "date": {"$gte": start_date, "$lte": end_date}
        }))

        total = len(tasks)
        completed = sum(1 for t in tasks if t.get("completed"))
        pending = total - completed
        rate = round((completed / total) * 100) if total > 0 else 0

        return {
            "startDate": start_date,
            "endDate": end_date,
            "total": total,
            "completed": completed,
            "pending": pending,
            "completionRate": rate
        }

    @staticmethod
    def get_monthly_stats(user_id: str, year=None, month=None):
        now = datetime.now()
        year = int(year) if year else now.year
        month = int(month) if month else now.month
        
        month_prefix = f"{year}-{str(month).padStart(2, '0') if hasattr(str(month), 'padStart') else str(month).zfill(2)}"
        
        tasks = list(ProgressService._tasks_col().find({
            "user_id": str(user_id),
            "date": {"$regex": f"^{month_prefix}"}
        }))

        total = len(tasks)
        completed = sum(1 for t in tasks if t.get("completed"))
        pending = total - completed
        rate = round((completed / total) * 100) if total > 0 else 0

        return {
            "year": year,
            "month": month,
            "total": total,
            "completed": completed,
            "pending": pending,
            "completionRate": rate
        }

    @staticmethod
    def get_progress_history(user_id: str, days=14):
        today = datetime.now().date()
        history = []

        # Find all tasks for this user in the date window
        start_day = today - timedelta(days=days - 1)
        start_str = start_day.strftime("%Y-%m-%d")
        end_str = today.strftime("%Y-%m-%d")

        tasks = list(ProgressService._tasks_col().find({
            "user_id": str(user_id),
            "date": {"$gte": start_str, "$lte": end_str}
        }))

        # Group tasks by date
        by_date = {}
        for t in tasks:
            d = t.get("date")
            if d:
                by_date.setdefault(d, []).append(t)

        for i in range(days):
            current_d = (start_day + timedelta(days=i)).strftime("%Y-%m-%d")
            day_tasks = by_date.get(current_d, [])
            total = len(day_tasks)
            completed = sum(1 for t in day_tasks if t.get("completed"))
            pending = total - completed
            rate = round((completed / total) * 100) if total > 0 else 0

            history.append({
                "date": current_d,
                "total": total,
                "completed": completed,
                "pending": pending,
                "completionRate": rate
            })

        return history

    @staticmethod
    def get_category_distribution(user_id: str):
        tasks = list(ProgressService._tasks_col().find({"user_id": str(user_id)}))
        distribution = {}
        for t in tasks:
            cat = t.get("category") or "Other"
            distribution.setdefault(cat, {"total": 0, "completed": 0})
            distribution[cat]["total"] += 1
            if t.get("completed"):
                distribution[cat]["completed"] += 1

        return distribution
