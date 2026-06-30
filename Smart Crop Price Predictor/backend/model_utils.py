import joblib
import numpy as np
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))  # backend folder

def load_model(algorithm="rf"):
    # algorithm can be: "rf" (Random Forest), "dt" (Decision Tree), "lr" (Linear Regression)
    filename = f"{algorithm}_price_model.joblib"
    model_path = os.path.join(BASE_DIR, "..", "models", filename)
    if not os.path.exists(model_path):
        raise FileNotFoundError(f"Model not found at {model_path}")
    return joblib.load(model_path)

def predict_price(model, features):
    data = np.array(features).reshape(1, -1)
    return float(model.predict(data)[0])




