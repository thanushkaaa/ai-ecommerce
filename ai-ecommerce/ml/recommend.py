import sys
import json
import mysql.connector

def get_popular_products():
    # Fallback to general popular products
    db_config = {
        "host": "localhost",
        "user": "root",
        "password": "root",
        "database": "ai_ecommerce"
    }
    try:
        conn = mysql.connector.connect(**db_config)
        cursor = conn.cursor()
        # Query products with most interactions or highest rating
        query = """
            SELECT p.id, COUNT(ui.id) as interactions 
            FROM products p
            LEFT JOIN user_interactions ui ON p.id = ui.product_id
            GROUP BY p.id
            ORDER BY interactions DESC
            LIMIT 5
        """
        cursor.execute(query)
        pids = [row[0] for row in cursor.fetchall()]
        conn.close()
        return pids
    except:
        # Static fallback if database connection fails
        return [1, 2, 3, 4, 5]

def main():
    if len(sys.argv) < 2:
        print(json.dumps(get_popular_products()))
        return

    try:
        user_id = int(sys.argv[1])
    except ValueError:
        print(json.dumps(get_popular_products()))
        return

    # Attempt to load model and run KNN recommendation
    try:
        import joblib
        import pandas as pd
        import numpy as np

        # Check if files exist
        if not (sys.path.append(".") or (pd.Series(["ml/knn_model.pkl", "ml/pivot_matrix.pkl"]).apply(pd.io.common.file_exists).all() if hasattr(pd.io.common, 'file_exists') else (pd.io.common.os.path.exists("ml/knn_model.pkl") and pd.io.common.os.path.exists("ml/pivot_matrix.pkl")))):
            pass
            
        model_knn = joblib.load("ml/knn_model.pkl")
        pivot_df = joblib.load("ml/pivot_matrix.pkl")
        
        # Check if user has interactions
        if user_id not in pivot_df.columns:
            # New user: recommend popular products
            print(json.dumps(get_popular_products()))
            return

        # Get user's interaction series
        user_vector = pivot_df[user_id]
        interacted_products = user_vector[user_vector > 0].index.tolist()

        if not interacted_products:
            print(json.dumps(get_popular_products()))
            return

        # For each product the user interacted with, find nearest neighbors
        recommendations = {}
        for product_id in interacted_products:
            if product_id not in pivot_df.index:
                continue
            
            # Find the vector position of this product
            prod_idx = pivot_df.index.get_loc(product_id)
            
            # Query KNN for this product
            # n_neighbors=6 because the closest neighbor will be the product itself
            distances, indices = model_knn.kneighbors(
                pivot_df.iloc[prod_idx, :].values.reshape(1, -1), 
                n_neighbors=min(6, len(pivot_df))
            )
            
            # User interaction score with this product (weight)
            user_score = user_vector[product_id]
            
            for i in range(1, len(distances[0])):
                neighbor_idx = indices[0][i]
                neighbor_pid = pivot_df.index[neighbor_idx]
                distance = distances[0][i]
                
                # Convert distance to similarity score
                similarity = 1.0 - distance
                
                # Weight by how much user liked the original product
                score = similarity * user_score
                
                # Accumulate recommendation score
                recommendations[neighbor_pid] = recommendations.get(neighbor_pid, 0) + score

        # Filter out products the user has already purchased (interaction_type = purchase)
        # We can query purchases from DB to filter precisely
        purchased_pids = []
        db_config = {
            "host": "localhost",
            "user": "root",
            "password": "root",
            "database": "ai_ecommerce"
        }
        try:
            conn = mysql.connector.connect(**db_config)
            cursor = conn.cursor()
            cursor.execute(
                "SELECT product_id FROM user_interactions WHERE user_id = %s AND interaction_type = 'purchase'",
                (user_id,)
            )
            purchased_pids = [row[0] for row in cursor.fetchall()]
            conn.close()
        except:
            pass

        # Remove already purchased products from recommendations list
        for pid in purchased_pids:
            if pid in recommendations:
                del recommendations[pid]

        # Sort recommendations by accumulated score
        sorted_recs = sorted(recommendations.items(), key=lambda x: x[1], reverse=True)
        recommended_ids = [pid for pid, score in sorted_recs[:5]]

        # If we don't have enough recommendations, pad with popular products
        if len(recommended_ids) < 5:
            popular = get_popular_products()
            for pid in popular:
                if pid not in recommended_ids and pid not in purchased_pids:
                    recommended_ids.append(pid)
                    if len(recommended_ids) >= 5:
                        break

        print(json.dumps(recommended_ids[:5]))

    except Exception as e:
        # Fallback to popular products on any exception
        print(json.dumps(get_popular_products()))

if __name__ == "__main__":
    main()
