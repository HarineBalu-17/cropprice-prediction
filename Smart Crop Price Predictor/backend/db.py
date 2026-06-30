import sqlite3
import hashlib
import os

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ecovista.db")

def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_connection()
    cursor = conn.cursor()
    
    # Create Users table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        name TEXT NOT NULL
    )
    """)
    
    # Create Prediction History table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS prediction_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        crop TEXT NOT NULL,
        month TEXT NOT NULL,
        district TEXT NOT NULL,
        quantity REAL NOT NULL,
        predicted_price REAL NOT NULL,
        best_mandi TEXT NOT NULL,
        estimated_profit REAL NOT NULL,
        algorithm TEXT NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
    )
    """)
    
    conn.commit()
    conn.close()
    print("Database initialized successfully at:", DB_PATH)

def hash_password(password):
    return hashlib.sha256(password.encode('utf-8')).hexdigest()

def create_user(username, password, name):
    conn = get_connection()
    cursor = conn.cursor()
    pwd_hash = hash_password(password)
    try:
        cursor.execute("INSERT INTO users (username, password_hash, name) VALUES (?, ?, ?)", 
                       (username, pwd_hash, name))
        conn.commit()
        success = True
    except sqlite3.IntegrityError:
        success = False
    finally:
        conn.close()
    return success

def validate_user(username, password):
    conn = get_connection()
    cursor = conn.cursor()
    pwd_hash = hash_password(password)
    cursor.execute("SELECT id, username, name FROM users WHERE username = ? AND password_hash = ?", 
                   (username, pwd_hash))
    user = cursor.fetchone()
    conn.close()
    if user:
        return {"id": user["id"], "username": user["username"], "name": user["name"]}
    return None

def add_prediction(user_id, crop, month, district, quantity, predicted_price, best_mandi, estimated_profit, algorithm):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO prediction_history 
        (user_id, crop, month, district, quantity, predicted_price, best_mandi, estimated_profit, algorithm) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (user_id, crop, month, district, quantity, predicted_price, best_mandi, estimated_profit, algorithm))
    conn.commit()
    conn.close()

def get_user_history(user_id):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT crop, month, district, quantity, predicted_price, best_mandi, estimated_profit, algorithm, timestamp 
        FROM prediction_history 
        WHERE user_id = ? 
        ORDER BY timestamp DESC
    """, (user_id,))
    rows = cursor.fetchall()
    conn.close()
    
    history = []
    for r in rows:
        history.append({
            "crop": r["crop"],
            "month": r["month"],
            "district": r["district"],
            "quantity": r["quantity"],
            "predicted_price": r["predicted_price"],
            "best_mandi": r["best_mandi"],
            "estimated_profit": r["estimated_profit"],
            "algorithm": r["algorithm"],
            "timestamp": r["timestamp"]
        })
    return history

if __name__ == "__main__":
    init_db()
