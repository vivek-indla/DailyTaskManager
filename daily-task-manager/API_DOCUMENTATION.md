# Daily Tasks Manager — REST API Documentation

Comprehensive REST API reference for the Daily Tasks Manager full-stack backend built with Python Flask and MongoDB Atlas.

---

## 1. Overview & Base URL

- **Development Base URL**: `http://localhost:5000/api`
- **Production Base URL**: `https://<your-render-app>.onrender.com/api`
- **Content-Type**: `application/json`

---

## 2. Authentication & Security

All protected endpoints require a JSON Web Token (JWT) passed in the HTTP `Authorization` header:

```http
Authorization: Bearer <your_jwt_token>
```

---

## 3. Endpoints Reference

### 3.1 Health Check

#### `GET /api/health`
Checks server and database availability.

- **Auth Required**: No
- **Response**: `200 OK`
```json
{
  "success": true,
  "message": "Daily Tasks Manager API is running",
  "environment": "development"
}
```

---

### 3.2 Authentication Routes

#### `POST /api/auth/register`
Creates a new user account.

- **Auth Required**: No
- **Request Body**:
```json
{
  "name": "Alex Hunter",
  "email": "alex.hunter@example.com",
  "password": "SecurePassword123!"
}
```
- **Response**: `201 Created`
```json
{
  "success": true,
  "message": "User registered successfully",
  "token": "eyJhbGciOi...",
  "user": {
    "id": "66c9f1a23...",
    "name": "Alex Hunter",
    "email": "alex.hunter@example.com",
    "createdAt": "2026-08-25T08:30:00Z"
  }
}
```

#### `POST /api/auth/login`
Authenticates an existing user and issues a JWT token.

- **Auth Required**: No
- **Request Body**:
```json
{
  "email": "alex.hunter@example.com",
  "password": "SecurePassword123!"
}
```
- **Response**: `200 OK`
```json
{
  "success": true,
  "message": "Login successful",
  "token": "eyJhbGciOi...",
  "user": {
    "id": "66c9f1a23...",
    "name": "Alex Hunter",
    "email": "alex.hunter@example.com"
  }
}
```

#### `GET /api/auth/me`
Retrieves the profile of the currently authenticated user.

- **Auth Required**: Yes (`Bearer <token>`)
- **Response**: `200 OK`
```json
{
  "success": true,
  "user": {
    "id": "66c9f1a23...",
    "name": "Alex Hunter",
    "email": "alex.hunter@example.com"
  }
}
```

---

### 3.3 Task Management Routes

#### `GET /api/tasks`
Retrieves tasks belonging to the authenticated user with optional multi-filtering and search.

- **Auth Required**: Yes
- **Query Parameters**:
  - `date`: `YYYY-MM-DD` (e.g. `2026-08-25`)
  - `status`: `pending` | `completed` | `all`
  - `priority`: `high` | `medium` | `low` | `all`
  - `category`: `Study` | `Work` | `Personal` | `Fitness` | `Project` | `Other`
  - `search`: Search query across title, description, and category
- **Response**: `200 OK`
```json
{
  "success": true,
  "count": 2,
  "tasks": [
    {
      "id": "66c9f3b7...",
      "user_id": "66c9f1a2...",
      "title": "Complete DSA Sliding Window Problems",
      "description": "Solve 5 sliding window problems",
      "date": "2026-08-25",
      "deadline": "18:00",
      "priority": "high",
      "category": "Study",
      "completed": false,
      "completedAt": null,
      "createdAt": "2026-08-25T08:30:00Z",
      "updatedAt": "2026-08-25T08:30:00Z"
    }
  ]
}
```

#### `POST /api/tasks`
Creates a new task.

- **Auth Required**: Yes
- **Request Body**:
```json
{
  "title": "Complete DSA Sliding Window Problems",
  "description": "Solve 5 problems on LeetCode",
  "date": "2026-08-25",
  "deadline": "18:00",
  "priority": "high",
  "category": "Study"
}
```
- **Response**: `201 Created`
```json
{
  "success": true,
  "message": "Task created successfully",
  "task": {
    "id": "66c9f3b7...",
    "title": "Complete DSA Sliding Window Problems",
    "completed": false,
    "createdAt": "2026-08-25T08:30:00Z"
  }
}
```

#### `GET /api/tasks/<task_id>`
Retrieves a single task by ID.

- **Auth Required**: Yes
- **Response**: `200 OK`

#### `PUT /api/tasks/<task_id>`
Updates an existing task.

- **Auth Required**: Yes
- **Request Body**: Partial or full task updates (`title`, `description`, `date`, `deadline`, `priority`, `category`, `completed`)
- **Response**: `200 OK`

#### `PATCH /api/tasks/<task_id>/complete`
Toggles or sets the completion state of a task with automated `completedAt` timestamp tracking.

- **Auth Required**: Yes
- **Request Body**:
```json
{
  "completed": true
}
```
- **Response**: `200 OK`
```json
{
  "success": true,
  "message": "Task marked as completed",
  "task": {
    "id": "66c9f3b7...",
    "completed": true,
    "completedAt": "2026-08-25T09:15:00Z"
  }
}
```

#### `DELETE /api/tasks/<task_id>`
Permanently deletes a task.

- **Auth Required**: Yes
- **Response**: `200 OK`
```json
{
  "success": true,
  "message": "Task deleted successfully"
}
```

---

### 3.4 Weekly Goals Routes

#### `GET /api/goals/weekly`
Retrieves all weekly goals for the authenticated user.

- **Auth Required**: Yes
- **Response**: `200 OK`

#### `POST /api/goals/weekly`
Creates a weekly goal.

- **Auth Required**: Yes
- **Request Body**:
```json
{
  "title": "Complete 20 DSA Problems",
  "description": "Practice sliding window and hashing",
  "target": 20,
  "currentProgress": 12,
  "unit": "problems",
  "startDate": "2026-08-24",
  "endDate": "2026-08-30"
}
```
- **Response**: `201 Created`

#### `PUT /api/goals/weekly/<goal_id>`
Updates a weekly goal (e.g. increments `currentProgress` or edits title).

- **Auth Required**: Yes
- **Response**: `200 OK`

#### `DELETE /api/goals/weekly/<goal_id>`
Deletes a weekly goal.

- **Auth Required**: Yes
- **Response**: `200 OK`

---

### 3.5 6-Month Goals Routes

#### `GET /api/goals/six-month`
Retrieves all strategic 6-month goals with milestone roadmaps.

- **Auth Required**: Yes
- **Response**: `200 OK`

#### `POST /api/goals/six-month`
Creates a 6-month goal with milestones.

- **Auth Required**: Yes
- **Request Body**:
```json
{
  "title": "Become Strong in Machine Learning",
  "description": "Build strong ML fundamentals",
  "startDate": "2026-08",
  "targetDate": "2027-02",
  "notes": "Targeting Kaggle Competitions",
  "milestones": [
    { "title": "Learn NumPy", "completed": true },
    { "title": "Learn Pandas", "completed": true },
    { "title": "Learn Machine Learning Algorithms", "completed": false }
  ]
}
```
- **Response**: `201 Created`

#### `PUT /api/goals/six-month/<goal_id>`
Updates 6-month goal details or replaces milestones.

- **Auth Required**: Yes
- **Response**: `200 OK`

#### `PATCH /api/goals/six-month/<goal_id>/milestones/<milestone_id>`
Toggles completion of a specific milestone and automatically recalculates total goal progress percentage.

- **Auth Required**: Yes
- **Request Body**:
```json
{
  "completed": true
}
```
- **Response**: `200 OK`

#### `DELETE /api/goals/six-month/<goal_id>`
Deletes a 6-month goal.

- **Auth Required**: Yes
- **Response**: `200 OK`

---

### 3.6 Progress & Analytics Routes

#### `GET /api/progress/dashboard`
Calculates overall task statistics for the Dashboard metrics cards.

- **Auth Required**: Yes
- **Response**: `200 OK`
```json
{
  "success": true,
  "totalTasks": 12,
  "completedTasks": 8,
  "pendingTasks": 4,
  "completionRate": 67
}
```

#### `GET /api/progress/daily?date=YYYY-MM-DD`
Retrieves task count and completion percentage for a specific date (used by Calendar detail viewer).

- **Auth Required**: Yes
- **Response**: `200 OK`

#### `GET /api/progress/weekly`
Retrieves completion statistics for the current week.

- **Auth Required**: Yes
- **Response**: `200 OK`

#### `GET /api/progress/monthly?year=2026&month=8`
Retrieves completion statistics for a given month.

- **Auth Required**: Yes
- **Response**: `200 OK`

#### `GET /api/progress/history?days=14`
Retrieves daily time-series productivity statistics for the interactive Progress Trend Chart.

- **Auth Required**: Yes
- **Response**: `200 OK`
```json
{
  "success": true,
  "history": [
    {
      "date": "2026-08-20",
      "total": 8,
      "completed": 6,
      "pending": 2,
      "completionRate": 75
    },
    {
      "date": "2026-08-21",
      "total": 10,
      "completed": 8,
      "pending": 2,
      "completionRate": 80
    }
  ]
}
```

#### `GET /api/progress/categories`
Retrieves category-based task distribution.

- **Auth Required**: Yes
- **Response**: `200 OK`

---

## 4. Standard HTTP Status Codes

| Code | Meaning | Description |
| :--- | :--- | :--- |
| `200` | OK | Request succeeded. |
| `201` | Created | Resource successfully created. |
| `400` | Bad Request | Missing required fields or invalid input. |
| `401` | Unauthorized | Missing or expired JWT authentication token. |
| `404` | Not Found | Requested task, goal, or user does not exist. |
| `409` | Conflict | Duplicate resource (e.g. email already registered). |
| `500` | Internal Error | Server-side execution error. |

---

## 5. Deployment Instructions

### Backend (Render / Railway / VPS)
1. Set the root directory or start command: `gunicorn app:app --bind 0.0.0.0:$PORT`
2. Configure Environment Variables in Render:
   - `MONGO_URI`: `mongodb+srv://<user>:<password>@cluster0.mongodb.net/daily_tasks_manager?retryWrites=true&w=majority`
   - `DATABASE_NAME`: `daily_tasks_manager`
   - `JWT_SECRET`: `<random_secure_hex_key>`
   - `FRONTEND_URL`: `https://daily-task-manager-rose.vercel.app`

### Frontend (Vercel)
1. Add environment variable on Vercel:
   - `VITE_API_URL`: `https://your-backend-url.onrender.com/api`
2. Deploy or trigger a rebuild on Vercel.
