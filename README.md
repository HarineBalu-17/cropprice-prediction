# EcoVista - Smarter Market Views (Smart Crop Price Predictor)

EcoVista is a modern, web-based agricultural intelligence platform designed to empower farmers with data-driven insights. By combining Machine Learning predictions, real-time weather profiles, and GIS mapping, EcoVista helps farmers forecast crop prices, choose the best marketplaces (Mandis) to maximize their profits, and plan crop diversification.

---

## 🌟 Key Features

- **Farmer Authentication**: Secure registration and login to save and track agricultural history.
- **ML-Powered Price Prediction**: Predict prices for major crops (Rice, Wheat, Maize, Cotton, Sugarcane) using different algorithms:
  - Random Forest Regressor
  - Decision Tree Regressor
  - Linear Regression
- **Weather-Aware Forecasts**: Automatically factors in monthly seasonal rainfall and temperature profiles for specific regions.
- **Smart Advisor & Mandi Comparison**: Compares predicted prices across 5 major Mandis (Nagpur, Mumbai, Pune, Nashik, Thane) to recommend the most profitable selling location.
- **Crop Diversification Planner**: Visual distribution helper to assist farmers in optimizing land usage.
- **Interactive GIS Map**: Integrates Leaflet.js maps to locate Mandis visually.
- **Prediction History Log**: Access past price predictions and estimated profits to track trends.

---

## 🛠️ Tech Stack

### Frontend
- **HTML5 & Vanilla CSS**: Premium modern interface with smooth gradients, glassmorphism, and responsive grid layouts.
- **JavaScript (ES6+)**: Custom dynamic state management, chart visualizations, and API routing.
- **GIS Mapping**: Leaflet.js API.
- **Icons & Typography**: FontAwesome Icons & Google Fonts (Outfit, Plus Jakarta Sans).

### Backend
- **Flask**: Python micro-framework for API endpoints.
- **Flask-CORS**: Cross-Origin Resource Sharing.
- **SQLite**: Local database storage for user profiles and prediction history.

### Machine Learning
- **Scikit-Learn**: DecisionTreeRegressor, RandomForestRegressor, and LinearRegression models.
- **Pandas & NumPy**: Data generation, processing, and feature scaling.
- **Joblib**: Model serialization and dynamic loading.

---

## 🚀 Getting Started

### Prerequisites
- Python 3.8 or higher
- Git

### Installation & Setup

1. **Clone the repository** (if not already done):
   ```bash
   git clone https://github.com/HarineBalu-17/cropprice-prediction.git
   cd cropprice-prediction
   ```

2. **Navigate to the project folder**:
   ```bash
   cd "Smart Crop Price Predictor"
   ```

3. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Train the ML Models**:
   Run the training script to generate the synthetic agricultural dataset and train the Random Forest, Decision Tree, and Linear Regression models:
   ```bash
   python backend/train.py
   ```
   This will output serialized models (.joblib) inside the `models/` directory.

5. **Run the Flask App**:
   Start the backend application:
   ```bash
   python backend/app.py
   ```
   Alternatively, you can run the batch script `start_app.bat` on Windows.

6. **Access the App**:
   Open your browser and navigate to:
   ```
   http://127.0.0.1:5000
   ```

---

## 📁 Project Structure

```text
Smart Crop Price Predictor/
├── backend/
│   ├── app.py           # Flask Main Application & APIs
│   ├── db.py            # SQLite database helper functions
│   ├── ecovista.db      # SQLite Database File
│   ├── model_utils.py   # ML Model loading & inference logic
│   └── train.py         # ML model training script
├── frontend/
│   ├── index.html       # Single Page Application structure
│   ├── styles.css       # Custom modern responsive styling
│   └── app.js           # Client-side routing, map rendering & API calls
├── models/
│   ├── rf_price_model.joblib  # Trained Random Forest Regressor
│   ├── dt_price_model.joblib  # Trained Decision Tree Regressor
│   └── lr_price_model.joblib  # Trained Linear Regression
├── requirements.txt     # Python libraries
└── start_app.bat        # Windows launcher script
```

---

## 🛡️ License

This project is licensed under the MIT License.
