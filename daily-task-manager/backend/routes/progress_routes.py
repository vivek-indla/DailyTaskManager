from flask import Blueprint, request, jsonify
from services.progress_service import ProgressService
from utils.auth import token_required

progress_bp = Blueprint("progress", __name__, url_prefix="/api/progress")

@progress_bp.route("/dashboard", methods=["GET"])
@token_required
def get_dashboard_stats(current_user_id):
    stats = ProgressService.get_dashboard_stats(current_user_id)
    return jsonify({
        "success": True,
        **stats
    }), 200

@progress_bp.route("/daily", methods=["GET"])
@token_required
def get_daily_stats(current_user_id):
    date = request.args.get("date")
    stats = ProgressService.get_daily_stats(current_user_id, date)
    return jsonify({
        "success": True,
        **stats
    }), 200

@progress_bp.route("/weekly", methods=["GET"])
@token_required
def get_weekly_stats(current_user_id):
    start_date = request.args.get("startDate")
    end_date = request.args.get("endDate")
    stats = ProgressService.get_weekly_stats(current_user_id, start_date, end_date)
    return jsonify({
        "success": True,
        **stats
    }), 200

@progress_bp.route("/monthly", methods=["GET"])
@token_required
def get_monthly_stats(current_user_id):
    year = request.args.get("year")
    month = request.args.get("month")
    stats = ProgressService.get_monthly_stats(current_user_id, year, month)
    return jsonify({
        "success": True,
        **stats
    }), 200

@progress_bp.route("/history", methods=["GET"])
@token_required
def get_progress_history(current_user_id):
    days = int(request.args.get("days", 14))
    history = ProgressService.get_progress_history(current_user_id, days)
    return jsonify({
        "success": True,
        "history": history
    }), 200

@progress_bp.route("/categories", methods=["GET"])
@token_required
def get_categories_breakdown(current_user_id):
    distribution = ProgressService.get_category_distribution(current_user_id)
    return jsonify({
        "success": True,
        "distribution": distribution
    }), 200
