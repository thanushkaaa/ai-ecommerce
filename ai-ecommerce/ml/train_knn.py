import mysql.connector
import pandas as pd
import numpy as np
from sklearn.neighbors import NearestNeighbors
import joblib
import os

def train():
    print("[INFO] Starting KNN Model Training...")
    
    # 1. Connect to MySQL database
    import urllib.parse as urlparse
    
    db_url = os.environ.get("DATABASE_URL")
    if db_url:
        url = urlparse.urlparse(db_url)
        db_config = {
            "host": url.hostname,
            "user": urlparse.unquote(url.username or ""),
            "password": urlparse.unquote(url.password or ""),
            "database": url.path.lstrip('/'),
            "port": url.port or 3306
        }
    else:
        db_config = {
            "host": os.environ.get("DB_HOST", "localhost"),
            "user": os.environ.get("DB_USER", "root"),
            "password": os.environ.get("DB_PASSWORD", "root"),
            "database": os.environ.get("DB_DATABASE", "ai_ecommerce"),
            "port": int(os.environ.get("DB_PORT", 3306))
        }

    
    try:
        conn = mysql.connector.connect(**db_config)
        cursor = conn.cursor()
        print("[SUCCESS] Database connected successfully")
    except Exception as e:
        print(f"[ERROR] Database connection failed: {e}")
        return False

    # 2. Fetch all products and all interactions
    try:
        products_query = "SELECT id FROM products"
        cursor.execute(products_query)
        product_ids = [row[0] for row in cursor.fetchall()]

        interactions_query = "SELECT user_id, product_id, interaction_type FROM user_interactions"
        cursor.execute(interactions_query)
        interactions = cursor.fetchall()
    except Exception as e:
        print(f"[ERROR] Failed to fetch data: {e}")
        conn.close()
        return False
    finally:
        conn.close()

    print(f"[INFO] Loaded {len(product_ids)} products and {len(interactions)} interaction records.")

    if not interactions:
        print("[WARNING] No interaction data available to train model.")
        return False

    # 3. Calculate interaction scores
    # Weights: view = 1, click = 2, purchase = 5
    weights = {"view": 1, "click": 2, "purchase": 5}
    
    user_item_data = {}
    for user_id, product_id, interaction_type in interactions:
        key = (user_id, product_id)
        score = weights.get(interaction_type, 1)
        user_item_data[key] = user_item_data.get(key, 0) + score

    # Convert to DataFrame list
    data_list = []
    for (user_id, product_id), score in user_item_data.items():
        data_list.append({
            "user_id": user_id,
            "product_id": product_id,
            "score": score
        })
    
    df = pd.DataFrame(data_list)
    
    # Create pivot table: products as rows, users as columns
    # We want to represent each product as a vector of user interactions
    pivot_df = df.pivot(index="product_id", columns="user_id", values="score").fillna(0)
    
    # Reindex to ensure all products are included, even those with zero interactions
    for pid in product_ids:
        if pid not in pivot_df.index:
            # Add product with 0 interactions across existing users
            pivot_df.loc[pid] = np.zeros(len(pivot_df.columns) if len(pivot_df.columns) > 0 else 1)
            
    pivot_df = pivot_df.fillna(0)
    
    # 4. Train KNN Model
    # Fit NearestNeighbors on product vectors
    # Using cosine similarity, brute-force search is suitable for smaller datasets
    model_knn = NearestNeighbors(metric="cosine", algorithm="brute", n_neighbors=5)
    model_knn.fit(pivot_df.values)
    
    # Save the files in the ml directory
    script_dir = os.path.dirname(os.path.abspath(__file__))
    
    joblib.dump(model_knn, os.path.join(script_dir, "knn_model.pkl"))
    joblib.dump(pivot_df, os.path.join(script_dir, "pivot_matrix.pkl"))
    
    print("[SUCCESS] KNN Model and Pivot Matrix saved successfully!")
    
    # Save a CSV dataset for requirements submission
    df.to_csv(os.path.join(script_dir, "dataset.csv"), index=False)
    print("[SUCCESS] Dataset saved to ml/dataset.csv")
    return True

if __name__ == "__main__":
    train()
