from flask import Blueprint, request, jsonify
from services.task_service import TaskService
from utils.auth import token_required

task_bp = Blueprint("tasks", __name__, url_prefix="/api/tasks")

@task_bp.route("", methods=["GET"])
@token_required
def get_tasks(current_user_id):
    date = request.args.get("date")
    status = request.args.get("status")
    priority = request.args.get("priority")
    category = request.args.get("category")
    search = request.args.get("search")

    tasks = TaskService.get_tasks(
        user_id=current_user_id,
        date=date,
        status=status,
        priority=priority,
        category=category,
        search=search
    )
    return jsonify({
        "success": True,
        "tasks": tasks,
        "count": len(tasks)
    }), 200

@task_bp.route("", methods=["POST"])
@token_required
def create_task(current_user_id):
    data = request.get_json() or {}
    if not data.get("title", "").strip():
        return jsonify({"success": False, "message": "Task title is required"}), 400

    try:
        task = TaskService.create_task(current_user_id, data)
        return jsonify({
            "success": True,
            "message": "Task created successfully",
            "task": task
        }), 201
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500

@task_bp.route("/<task_id>", methods=["GET"])
@token_required
def get_single_task(current_user_id, task_id):
    task = TaskService.get_task_by_id(current_user_id, task_id)
    if not task:
        return jsonify({"success": False, "message": "Task not found"}), 404

    return jsonify({
        "success": True,
        "task": task
    }), 200

@task_bp.route("/<task_id>", methods=["PUT"])
@token_required
def update_task(current_user_id, task_id):
    data = request.get_json() or {}
    updated_task = TaskService.update_task(current_user_id, task_id, data)
    if not updated_task:
        return jsonify({"success": False, "message": "Task not found or update failed"}), 404

    return jsonify({
        "success": True,
        "message": "Task updated successfully",
        "task": updated_task
    }), 200

@task_bp.route("/<task_id>/complete", methods=["PATCH"])
@token_required
def toggle_complete(current_user_id, task_id):
    data = request.get_json() or {}
    completed_val = data.get("completed", None)
    
    updated_task = TaskService.toggle_complete(current_user_id, task_id, completed_val)
    if not updated_task:
        return jsonify({"success": False, "message": "Task not found"}), 404

    return jsonify({
        "success": True,
        "message": f"Task marked as {'completed' if updated_task.get('completed') else 'pending'}",
        "task": updated_task
    }), 200

@task_bp.route("/<task_id>", methods=["DELETE"])
@token_required
def delete_task(current_user_id, task_id):
    success = TaskService.delete_task(current_user_id, task_id)
    if not success:
        return jsonify({"success": False, "message": "Task not found"}), 404

    return jsonify({
        "success": True,
        "message": "Task deleted successfully"
    }), 200
