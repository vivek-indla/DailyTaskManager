import logging
from pymongo import MongoClient, ASCENDING, DESCENDING
from pymongo.errors import ConnectionFailure, ServerSelectionTimeoutError
from config import Config

logger = logging.getLogger("daily_tasks_manager.db")

_client = None
_db = None

def init_db():
    global _client, _db
    
    mongo_uri = Config.MONGO_URI
    db_name = Config.DATABASE_NAME
    
    try:
        # Attempt connecting to MongoDB (Atlas or Local)
        logger.info(f"Connecting to MongoDB with database: {db_name}...")
        _client = MongoClient(
            mongo_uri,
            serverSelectionTimeoutMS=1500,
            connectTimeoutMS=1500,
            socketTimeoutMS=1500
        )
        # Verify connection
        _client.admin.command('ping')
        _db = _client[db_name]
        logger.info("Successfully connected to live MongoDB!")
    except Exception as e:
        logger.warning(f"Live MongoDB connection failed ({e}). Falling back to in-memory mongomock for local environment.")
        try:
            import mongomock
            _client = mongomock.MongoClient()
            _db = _client[db_name]
            logger.info("In-memory database initialized for development/fallback.")
        except Exception as mock_err:
            logger.error(f"Failed to initialize mock database: {mock_err}")
            raise e

    # Create Indexes
    create_indexes()
    return _db

def create_indexes():
    """Create essential indexes for performance and user queries."""
    if _db is None:
        return
    try:
        # Users Collection Indexes
        _db.users.create_index([("email", ASCENDING)], unique=True)
        
        # Tasks Collection Indexes
        _db.tasks.create_index([("user_id", ASCENDING)])
        _db.tasks.create_index([("date", ASCENDING)])
        _db.tasks.create_index([("completed", ASCENDING)])
        _db.tasks.create_index([("category", ASCENDING)])
        _db.tasks.create_index([("priority", ASCENDING)])
        # Compound index for calendar and today queries
        _db.tasks.create_index([("user_id", ASCENDING), ("date", ASCENDING)])
        _db.tasks.create_index([("user_id", ASCENDING), ("completed", ASCENDING)])
        
        # Weekly Goals Collection Indexes
        _db.weekly_goals.create_index([("user_id", ASCENDING)])
        _db.weekly_goals.create_index([("user_id", ASCENDING), ("startDate", ASCENDING)])

        # 6-Month Goals Collection Indexes
        _db.six_month_goals.create_index([("user_id", ASCENDING)])
        
        logger.info("MongoDB indexes verified & established.")
    except Exception as idx_err:
        logger.warning(f"Note on index creation: {idx_err}")

def get_db():
    global _db
    if _db is None:
        return init_db()
    return _db

def get_collection(name):
    db = get_db()
    return db[name]
