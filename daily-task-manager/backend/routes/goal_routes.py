from flask import Blueprint, request, jsonify
from services.goal_service import GoalService
from utils.auth import token_required

goal_bp = Blueprint("goals", __name__, url_prefix="/api/goals")

# ==========================================
# WEEKLY GOALS ROUTES
# ==========================================
@goal_bp.route("/weekly", methods=["GET"])
@token_required
def get_weekly_goals(current_user_id):
    goals = GoalService.get_weekly_goals(current_user_id)
    return jsonify({
        "success": True,
        "goals": goals
    }), 200

@goal_bp.route("/weekly", methods=["POST"])
@token_required
def create_weekly_goal(current_user_id):
    data = request.get_json() or {}
    if not data.get("title", "").strip():
        return jsonify({"success": False, "message": "Goal title is required"}), 400

    try:
        goal = GoalService.create_weekly_goal(current_user_id, data)
        return jsonify({
            "success": True,
            "message": "Weekly goal created successfully",
            "goal": goal
        }), 201
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500

@goal_bp.route("/weekly/<goal_id>", methods=["PUT"])
@token_required
def update_weekly_goal(current_user_id, goal_id):
    data = request.get_json() or {}
    updated = GoalService.update_weekly_goal(current_user_id, goal_id, data)
    if not updated:
        return jsonify({"success": False, "message": "Goal not found"}), 404

    return jsonify({
        "success": True,
        "message": "Weekly goal updated successfully",
        "goal": updated
    }), 200

@goal_bp.route("/weekly/<goal_id>", methods=["DELETE"])
@token_required
def delete_weekly_goal(current_user_id, goal_id):
    success = GoalService.delete_weekly_goal(current_user_id, goal_id)
    if not success:
        return jsonify({"success": False, "message": "Goal not found"}), 404

    return jsonify({
        "success": True,
        "message": "Weekly goal deleted successfully"
    }), 200

# ==========================================
# 6-MONTH STRATEGIC GOALS ROUTES
# ==========================================
@goal_bp.route("/six-month", methods=["GET"])
@token_required
def get_six_month_goals(current_user_id):
    goals = GoalService.get_six_month_goals(current_user_id)
    return jsonify({
        "success": True,
        "goals": goals
    }), 200

@goal_bp.route("/six-month", methods=["POST"])
@token_required
def create_six_month_goal(current_user_id):
    data = request.get_json() or {}
    if not data.get("title", "").strip():
        return jsonify({"success": False, "message": "Goal title is required"}), 400

    try:
        goal = GoalService.create_six_month_goal(current_user_id, data)
        return jsonify({
            "success": True,
            "message": "6-month goal created successfully",
            "goal": goal
        }), 201
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500

@goal_bp.route("/six-month/<goal_id>", methods=["PUT"])
@token_required
def update_six_month_goal(current_user_id, goal_id):
    data = request.get_json() or {}
    updated = GoalService.update_six_month_goal(current_user_id, goal_id, data)
    if not updated:
        return jsonify({"success": False, "message": "Goal not found"}), 404

    return jsonify({
        "success": True,
        "message": "6-month goal updated successfully",
        "goal": updated
    }), 200

@goal_bp.route("/six-month/<goal_id>/milestones/<milestone_id>", methods=["PATCH"])
@token_required
def toggle_milestone(current_user_id, goal_id, milestone_id):
    data = request.get_json() or {}
    completed_val = data.get("completed", None)

    updated = GoalService.toggle_milestone(current_user_id, goal_id, milestone_id, completed_val)
    if not updated:
        return jsonify({"success": False, "message": "Goal or milestone not found"}), 404

    return jsonify({
        "success": True,
        "message": "Milestone updated successfully",
        "goal": updated
    }), 200

@goal_bp.route("/six-month/<goal_id>", methods=["DELETE"])
@token_required
def delete_six_month_goal(current_user_id, goal_id):
    success = GoalService.delete_six_month_goal(current_user_id, goal_id)
    if not success:
        return jsonify({"success": False, "message": "Goal not found"}), 404

    return jsonify({
        "success": True,
        "message": "6-month goal deleted successfully"
    }), 200
