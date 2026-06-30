import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.tree import DecisionTreeRegressor
from sklearn.linear_model import LinearRegression
import joblib
import os

# Make sure models folder exists outside backend
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "..", "models")
os.makedirs(MODEL_DIR, exist_ok=True)

# Generate a richer synthetic dataset covering all crops (1-5), districts (1-5), and months (1-12)
np.random.seed(42)
num_samples = 1000

crops = np.random.randint(1, 6, num_samples)
months = np.random.randint(1, 13, num_samples)
districts = np.random.randint(1, 6, num_samples)
rainfall = np.random.uniform(5.0, 30.0, num_samples)
temperature = np.random.uniform(15.0, 45.0, num_samples)

# Simple pricing model: base price + crop weight + month variation + district variation + noise
# crop: 1: Rice, 2: Wheat, 3: Maize, 4: Cotton, 5: Sugarcane
# district: 1: Nagpur, 2: Mumbai, 3: Pune, 4: Nashik, 5: Thane
crop_base = {1: 1500, 2: 1800, 3: 1200, 4: 2500, 5: 3200}
district_mult = {1: 1.0, 2: 1.2, 3: 1.1, 4: 0.9, 5: 1.05}

prices = []
for c, m, r, t, d in zip(crops, months, rainfall, temperature, districts):
    base = crop_base[c]
    mult = district_mult[d]
    # some seasonal variation
    season = np.sin(2 * np.pi * m / 12.0) * 100
    # rainfall/temp impact
    weather = (r - 15.0) * 5 + (t - 30.0) * 8
    price = (base * mult) + season + weather + np.random.normal(0, 50)
    prices.append(round(price, 2))

data = pd.DataFrame({
    "crop": crops,
    "month": months,
    "rainfall": rainfall,
    "temperature": temperature,
    "district": districts,
    "price": prices
})

X = data[["crop", "month", "rainfall", "temperature", "district"]]
y = data["price"]

# Train Random Forest Regressor
rf_model = RandomForestRegressor(n_estimators=100, random_state=42)
rf_model.fit(X, y)
joblib.dump(rf_model, os.path.join(MODEL_DIR, "rf_price_model.joblib"))

# Train Decision Tree Regressor
dt_model = DecisionTreeRegressor(random_state=42)
dt_model.fit(X, y)
joblib.dump(dt_model, os.path.join(MODEL_DIR, "dt_price_model.joblib"))

# Train Linear Regression
lr_model = LinearRegression()
lr_model.fit(X, y)
joblib.dump(lr_model, os.path.join(MODEL_DIR, "lr_price_model.joblib"))

print("Training complete. Saved RF, DT, and LR models to ../models/")


