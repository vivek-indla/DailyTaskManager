import json
import unittest
from app import create_app
from db import get_db

class BackendTestCase(unittest.TestCase):
    def setUp(self):
        self.app = create_app()
        self.client = self.app.test_client()
        self.db = get_db()

    def test_01_health_check(self):
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertTrue(data.get("success"))

    def test_02_auth_and_tasks_flow(self):
        # 1. Register
        user_payload = {
            "name": "Test Engineer",
            "email": "test.engineer@example.com",
            "password": "Password123!"
        }
        res = self.client.post("/api/auth/register", json=user_payload)
        self.assertIn(res.status_code, [201, 409])
        
        # 2. Login
        login_payload = {
            "email": "test.engineer@example.com",
            "password": "Password123!"
        }
        res = self.client.post("/api/auth/login", json=login_payload)
        self.assertEqual(res.status_code, 200)
        login_data = res.get_json()
        self.assertTrue(login_data.get("success"))
        token = login_data.get("token")
        self.assertTrue(token)

        headers = {"Authorization": f"Bearer {token}"}

        # 3. Check /me
        res = self.client.get("/api/auth/me", headers=headers)
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json()["user"]["email"], "test.engineer@example.com")

        # 4. Create Task
        task_payload = {
            "title": "Complete DSA Sliding Window Problems",
            "description": "Solve 5 sliding window problems",
            "date": "2026-08-25",
            "deadline": "18:00",
            "priority": "high",
            "category": "Study"
        }
        res = self.client.post("/api/tasks", json=task_payload, headers=headers)
        self.assertEqual(res.status_code, 201)
        created_task = res.get_json()["task"]
        task_id = created_task["id"]
        self.assertEqual(created_task["completed"], False)

        # 5. Complete Task
        res = self.client.patch(f"/api/tasks/{task_id}/complete", json={"completed": True}, headers=headers)
        self.assertEqual(res.status_code, 200)
        updated_task = res.get_json()["task"]
        self.assertEqual(updated_task["completed"], True)
        self.assertIsNotNone(updated_task["completedAt"])

        # 6. Get Tasks filtered by date
        res = self.client.get("/api/tasks?date=2026-08-25", headers=headers)
        self.assertEqual(res.status_code, 200)
        tasks_list = res.get_json()["tasks"]
        self.assertGreaterEqual(len(tasks_list), 1)

        # 7. Dashboard Stats
        res = self.client.get("/api/progress/dashboard", headers=headers)
        self.assertEqual(res.status_code, 200)
        stats = res.get_json()
        self.assertGreaterEqual(stats["totalTasks"], 1)
        self.assertGreaterEqual(stats["completedTasks"], 1)
        self.assertEqual(stats["completionRate"], 100)

        # 8. Weekly Goals
        weekly_payload = {
            "title": "Complete 20 DSA Problems",
            "description": "Practice sliding window and hashing",
            "target": 20,
            "currentProgress": 12,
            "unit": "problems"
        }
        res = self.client.post("/api/goals/weekly", json=weekly_payload, headers=headers)
        self.assertEqual(res.status_code, 201)
        weekly_id = res.get_json()["goal"]["id"]

        res = self.client.get("/api/goals/weekly", headers=headers)
        self.assertEqual(res.status_code, 200)
        self.assertGreaterEqual(len(res.get_json()["goals"]), 1)

        # 9. 6-Month Goals & Milestones
        six_month_payload = {
            "title": "Become Strong in Machine Learning",
            "description": "Build strong ML fundamentals",
            "startDate": "2026-08",
            "targetDate": "2027-02",
            "milestones": [
                {"title": "Learn NumPy", "completed": True},
                {"title": "Learn Pandas", "completed": False}
            ]
        }
        res = self.client.post("/api/goals/six-month", json=six_month_payload, headers=headers)
        self.assertEqual(res.status_code, 201)
        six_month_goal = res.get_json()["goal"]
        goal_id = six_month_goal["id"]
        milestone_id = six_month_goal["milestones"][1]["id"]

        # Toggle milestone
        res = self.client.patch(
            f"/api/goals/six-month/{goal_id}/milestones/{milestone_id}",
            json={"completed": True},
            headers=headers
        )
        self.assertEqual(res.status_code, 200)
        updated_six_month = res.get_json()["goal"]
        self.assertEqual(updated_six_month["progress"], 100)

        # 10. Progress History
        res = self.client.get("/api/progress/history?days=7", headers=headers)
        self.assertEqual(res.status_code, 200)
        history = res.get_json()["history"]
        self.assertEqual(len(history), 7)

        # 11. Delete Task
        res = self.client.delete(f"/api/tasks/{task_id}", headers=headers)
        self.assertEqual(res.status_code, 200)

if __name__ == "__main__":
    unittest.main()
