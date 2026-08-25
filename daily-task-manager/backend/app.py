import os
import sys
import logging
from flask import Flask, jsonify
from flask_cors import CORS

# Add backend directory to sys.path to allow root-level imports
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from config import Config
from db import init_db
from routes.auth_routes import auth_bp
from routes.task_routes import task_bp
from routes.goal_routes import goal_bp
from routes.progress_routes import progress_bp

# Set up logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("daily_tasks_manager.app")

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    # Configure CORS
    CORS(
        app,
        resources={r"/api/*": {"origins": "*"}},
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]
    )

    # Initialize Database & Indexes
    with app.app_context():
        try:
            init_db()
        except Exception as e:
            logger.error(f"Error during DB initialization: {e}")

    # Register Blueprints
    app.register_blueprint(auth_bp)
    app.register_blueprint(task_bp)
    app.register_blueprint(goal_bp)
    app.register_blueprint(progress_bp)

    # Health check endpoint
    @app.route("/api/health", methods=["GET"])
    def health_check():
        return jsonify({
            "success": True,
            "message": "Daily Tasks Manager API is running",
            "environment": Config.FLASK_ENV
        }), 200

    # Error handlers
    @app.errorhandler(400)
    def bad_request(error):
        return jsonify({
            "success": False,
            "message": "Bad request"
        }), 400

    @app.errorhandler(404)
    def not_found(error):
        return jsonify({
            "success": False,
            "message": "Resource not found"
        }), 404

    @app.errorhandler(500)
    def internal_error(error):
        return jsonify({
            "success": False,
            "message": "Internal server error occurred"
        }), 500

    return app

app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", Config.PORT))
    logger.info(f"Starting Daily Tasks Manager Flask Server on port {port}...")
    app.run(host="0.0.0.0", port=port, debug=Config.DEBUG)
