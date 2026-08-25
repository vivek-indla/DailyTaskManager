from flask import Blueprint, request, jsonify
from db import get_collection
from models.user_model import build_user_doc, sanitize_user
from utils.auth import hash_password, verify_password, generate_token, token_required
from utils.validators import is_valid_email, to_object_id

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json() or {}
    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not name:
        return jsonify({"success": False, "message": "Name is required"}), 400

    if not email or not is_valid_email(email):
        return jsonify({"success": False, "message": "Please provide a valid email address"}), 400

    if not password or len(password) < 6:
        return jsonify({"success": False, "message": "Password must be at least 6 characters"}), 400

    users_col = get_collection("users")
    existing = users_col.find_one({"email": email})
    if existing:
        return jsonify({"success": False, "message": "An account with this email already exists"}), 409

    pwd_hash = hash_password(password)
    user_doc = build_user_doc(name, email, pwd_hash)
    result = users_col.insert_one(user_doc)
    user_doc["_id"] = result.inserted_id

    token = generate_token(str(result.inserted_id), email)
    return jsonify({
        "success": True,
        "message": "User registered successfully",
        "token": token,
        "user": sanitize_user(user_doc)
    }), 201

@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({"success": False, "message": "Email and password are required"}), 400

    users_col = get_collection("users")
    user = users_col.find_one({"email": email})
    if not user:
        return jsonify({"success": False, "message": "Invalid email or password"}), 401

    if not verify_password(user.get("passwordHash", ""), password):
        return jsonify({"success": False, "message": "Invalid email or password"}), 401

    token = generate_token(str(user["_id"]), email)
    return jsonify({
        "success": True,
        "message": "Login successful",
        "token": token,
        "user": sanitize_user(user)
    }), 200

@auth_bp.route("/me", methods=["GET"])
@token_required
def get_current_user(current_user_id):
    users_col = get_collection("users")
    obj_id = to_object_id(current_user_id)
    query = {"_id": obj_id} if obj_id else {"_id": str(current_user_id)}
    
    user = users_col.find_one(query)
    if not user:
        return jsonify({"success": False, "message": "User not found"}), 404

    return jsonify({
        "success": True,
        "user": sanitize_user(user)
    }), 200
