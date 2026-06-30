from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from model_utils import load_model, predict_price
from db import create_user, validate_user, add_prediction, get_user_history
import os
import math

# Path to the frontend folder
frontend_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "frontend")

app = Flask(__name__, static_folder=frontend_path)
CORS(app)

def get_weather_profile(district_id, month_id):
    # Base temperature and rainfall for each district
    # 1: Nagpur (Hot, moderate rain)
    # 2: Mumbai (Humid, very heavy rain in monsoon)
    # 3: Pune (Moderate temp, moderate rain)
    # 4: Nashik (Cooler, dry-moderate rain)
    # 5: Thane (Humid, heavy rain)
    base_temp = {1: 28, 2: 27, 3: 24, 4: 22, 5: 27}
    base_rain = {1: 80, 2: 180, 3: 60, 4: 40, 5: 150}
    
    # Monthly seasonal offsets (January is index 0)
    # Rainfall peaks in June-Sept (months 6-9)
    # Temp peaks in March-May (months 3-5)
    temp_offset = [0, 1, 3, 6, 8, 5, 2, 1, 0, -1, -2, -3]
    rain_offset = [5, 5, 10, 15, 30, 180, 280, 240, 120, 40, 10, 5]
    
    temp = base_temp[district_id] + temp_offset[month_id - 1]
    rain = base_rain[district_id] * (rain_offset[month_id - 1] / 100.0)
    return round(rain, 1), round(temp, 1)

# Serve the main page
@app.route("/")
def home():
    return send_from_directory(frontend_path, "index.html")

# Authentication APIs
@app.route("/register", methods=["POST"])
def register():
    data = request.json
    username = data.get("username")
    password = data.get("password")
    name = data.get("name")
    if not username or not password or not name:
        return jsonify({"error": "Missing fields"}), 400
    
    success = create_user(username, password, name)
    if success:
        return jsonify({"message": "User registered successfully"}), 201
    else:
        return jsonify({"error": "Username already exists"}), 400

@app.route("/login", methods=["POST"])
def login():
    data = request.json
    username = data.get("username")
    password = data.get("password")
    if not username or not password:
        return jsonify({"error": "Missing fields"}), 400
        
    user = validate_user(username, password)
    if user:
        return jsonify({"message": "Login successful", "user": user}), 200
    else:
        return jsonify({"error": "Invalid username or password"}), 401

# Serve predict API
@app.route("/predict", methods=["POST"])
def predict():
    data = request.json
    user_id = data.get("user_id")
    crop_id = int(data["crop"])
    month_id = int(data["month"])
    district_id = int(data["district"])
    quantity = float(data.get("quantity", 1.0))
    algorithm = data.get("algorithm", "rf").lower()
    
    # 1. Look up seasonal weather based on district & month
    rainfall, temperature = get_weather_profile(district_id, month_id)
    
    # 2. Load the dynamic model
    try:
        model = load_model(algorithm)
    except Exception as e:
        return jsonify({"error": f"Model loading failed: {str(e)}"}), 500
        
    # 3. Predict price per KG
    features = [crop_id, month_id, rainfall, temperature, district_id]
    price_per_kg = predict_price(model, features)
    if price_per_kg < 0:
        price_per_kg = 15.0 # default baseline
    
    # 4. Compare prices across all 5 mandis (districts)
    mandi_predictions = []
    best_mandi_id = None
    max_price = -1
    
    district_names = {
        1: "Nagpur Mandi",
        2: "Mumbai Mandi",
        3: "Pune Mandi",
        4: "Nashik Mandi",
        5: "Thane Mandi"
    }
    
    for d_id in range(1, 6):
        r_val, t_val = get_weather_profile(d_id, month_id)
        temp_features = [crop_id, month_id, r_val, t_val, d_id]
        p_val = predict_price(model, temp_features)
        if p_val < 0:
            p_val = 15.0
            
        mandi_predictions.append({
            "district_id": d_id,
            "mandi_name": district_names[d_id],
            "predicted_price": round(p_val, 2)
        })
        
        if p_val > max_price:
            max_price = p_val
            best_mandi_id = d_id
            
    selected_price = round(price_per_kg, 2)
    selected_mandi = district_names[district_id]
    best_mandi_name = district_names[best_mandi_id]
    best_price = round(max_price, 2)
    
    estimated_profit = round(selected_price * quantity, 2)
    best_estimated_profit = round(best_price * quantity, 2)
    
    crop_names = {
        1: "Rice",
        2: "Wheat",
        3: "Maize",
        4: "Cotton",
        5: "Sugarcane"
    }
    month_names = {
        1: "January", 2: "February", 3: "March", 4: "April", 5: "May", 6: "June",
        7: "July", 8: "August", 9: "September", 10: "October", 11: "November", 12: "December"
    }
    
    # 5. Add prediction to user's history if logged in
    if user_id:
        add_prediction(
            user_id=int(user_id),
            crop=crop_names[crop_id],
            month=month_names[month_id],
            district=district_names[district_id].replace(" Mandi", ""),
            quantity=quantity,
            predicted_price=selected_price,
            best_mandi=best_mandi_name.replace(" Mandi", ""),
            estimated_profit=estimated_profit,
            algorithm=algorithm.upper()
        )
        
    return jsonify({
        "crop": crop_names[crop_id],
        "month": month_names[month_id],
        "selected_mandi": selected_mandi,
        "predicted_price": selected_price,
        "quantity": quantity,
        "estimated_profit": estimated_profit,
        "weather": {
            "rainfall": rainfall,
            "temperature": temperature
        },
        "recommendation": {
            "mandi_id": best_mandi_id,
            "mandi_name": best_mandi_name,
            "price": best_price,
            "estimated_profit": best_estimated_profit
        },
        "mandi_comparisons": mandi_predictions
    })

# Prediction History API
@app.route("/history", methods=["GET"])
def history():
    user_id = request.args.get("user_id")
    if not user_id:
        return jsonify({"error": "Unauthorized"}), 401
    try:
        logs = get_user_history(int(user_id))
        return jsonify({"history": logs}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# Serve any static file (JS, CSS)
@app.route("/<path:path>")
def static_files(path):
    return send_from_directory(frontend_path, path)

if __name__ == "__main__":
    app.run(debug=True)




