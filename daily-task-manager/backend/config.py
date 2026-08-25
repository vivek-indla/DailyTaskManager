import os
from pathlib import Path
from dotenv import load_dotenv

# Load .env from backend directory or root directory
env_path = Path(__file__).resolve().parent / '.env'
if env_path.exists():
    load_dotenv(dotenv_path=env_path)
else:
    load_dotenv()

class Config:
    MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/daily_tasks_manager")
    DATABASE_NAME = os.getenv("DATABASE_NAME", "daily_tasks_manager")
    JWT_SECRET = os.getenv("JWT_SECRET", "daily_tasks_manager_super_jwt_secret_dev_2026")
    JWT_EXPIRY_HOURS = int(os.getenv("JWT_EXPIRY_HOURS", "72"))
    
    # Process comma-separated CORS origins
    cors_raw = os.getenv(
        "FRONTEND_URL",
        "http://localhost:5173,http://127.0.0.1:5500,http://localhost:3000,http://localhost:8080,https://daily-task-manager-rose.vercel.app"
    )
    CORS_ORIGINS = [origin.strip() for origin in cors_raw.split(",") if origin.strip()]
    if "*" not in CORS_ORIGINS:
        CORS_ORIGINS.extend(["http://localhost:5173", "https://daily-task-manager-rose.vercel.app"])

    PORT = int(os.getenv("PORT", 5000))
    DEBUG = os.getenv("DEBUG", "True").lower() in ("true", "1", "yes")
    FLASK_ENV = os.getenv("FLASK_ENV", "development")
