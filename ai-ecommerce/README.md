# AURA e-Commerce: AI-Enhanced e-Commerce Platform

AURA e-Commerce is a full-stack online shopping application featuring a custom Machine Learning (KNN) recommendation engine and a Generative AI copywriting helper powered by the Gemini API.

---

## 1. Project Overview & Problem Statement

Modern e-commerce platforms require personalized experiences to convert browser clicks into orders. Static catalogs fail to engage users. 
AURA e-Commerce addresses this challenge through two primary intelligent integrations:
1. **Personalized Product Recommendations**: An item-to-item collaborative filtering system using a K-Nearest Neighbors (KNN) algorithm that models user interactions (clicks, views, purchases) to suggest similar products in real time.
2. **Generative AI Shopping Copilot**: A feature integrated into the product detail view that calls Google's Gemini LLM to write engaging sales descriptions, extract key feature highlights, and provide customer shopping insights.

---

## 2. System Architecture

```mermaid
graph TD
    subgraph Frontend [React Vite Client]
        UI[Shop UI / Admin Dashboard]
        LS[Local Storage Session]
    end

    subgraph Backend [Express Node.js Server]
        API[Express REST API]
        JWT[JWT Auth Middleware]
        SEED[Database Seeding Script]
    end

    subgraph Database [MySQL Database]
        DB[(ai_ecommerce)]
        T_Users[users]
        T_Prod[products]
        T_Inter[user_interactions]
        T_Orders[orders & order_items]
        T_Reviews[reviews]
    end

    subgraph ML_AI [Python ML & GenAI]
        KNN[train_knn.py / recommend.py]
        GEMINI[Gemini 1.5 Flash API]
        PKL[knn_model.pkl & pivot_matrix.pkl]
    end

    UI <-->|HTTPS REST| API
    API <-->|SQL Queries| DB
    API <-->|spawns child process| KNN
    KNN <-->|read/write| PKL
    KNN <-->|reads| DB
    API <-->|fetch| GEMINI
```

### Database Schema Tables
- **`users`**: Customer credentials, roles (`user`, `admin`), and creation timestamps.
- **`categories`**: Product categories (Electronics, Fashion, Home, Books, Beauty).
- **`products`**: Item names, base descriptions, price parameters, stock units, and image links.
- **`user_interactions`**: Behavioral logging table tracking `view`, `click`, and `purchase` events.
- **`reviews`**: Ratings (1 to 5 stars) and customer comment logs.
- **`orders` & `order_items`**: Order logs tracking customer payments, transactions, and quantities.
- **`cart` & `cart_items`**: Active user shopping baskets.

---

## 3. Machine Learning Recommendation (KNN)

The recommendation engine uses **Item-to-Item Collaborative Filtering**:
1. **Interaction Weighting**: User behavior is quantified as an interaction score:
   - `view` = 1 point
   - `click` = 2 points
   - `purchase` = 5 points
   - `review` = Rating score (1-5) is added to the score.
2. **User-Item Matrix**: A pivot matrix is generated with **Product IDs** as rows and **User IDs** as columns. A product's vector represents its user interest distribution.
3. **Similarity Metric**: We fit a `NearestNeighbors` model from `scikit-learn` using **Cosine Similarity**:
   $$\text{Cosine Similarity}(A, B) = \frac{A \cdot B}{\|A\| \|B\|}$$
4. **Cold Start Fallback**: If a user is new (zero interactions), the system automatically defaults to showing the most popular items based on overall click and purchase velocity.

---

## 4. Setup & Running Instructions

### Prerequisites
- **Node.js** (v18+)
- **Python** (3.8+)
- **MySQL Server** running locally on port 3306

---

### Step 1: Database Setup
Create a MySQL database named `ai_ecommerce` on your local server.

```sql
CREATE DATABASE ai_ecommerce;
```

*(Note: The tables are generated automatically by your database migration schema. If the schema is already present, proceed directly).*

---

### Step 2: Backend Setup
1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Create a `.env` file in the `backend` folder:
   ```env
   PORT=5000
   JWT_SECRET=ai_ecommerce_secret_key_12345
   GEMINI_API_KEY=YOUR_GEMINI_API_KEY_HERE
   ```
   *(Note: If `GEMINI_API_KEY` is not provided, the server uses a highly realistic dynamic text fallback so the app works perfectly).*
3. Install dependencies:
   ```bash
   npm install
   ```
4. Run the database seeder to populate all mock tables, users, reviews, and interaction records:
   ```bash
   node seed.js
   ```
5. Start the API server:
   ```bash
   npm start
   ```
   The server will run on `http://localhost:5000`.

---

### Step 3: Python ML Environment Setup
Install the Python packages needed for training the recommendation model:
```bash
pip install pandas numpy scikit-learn mysql-connector-python joblib
```

---

### Step 4: Model Training
Train the initial KNN recommendation model by running:
```bash
python ml/train_knn.py
```
This script connects to MySQL, trains the model, and creates three files:
- `ml/knn_model.pkl` (fitted KNN model)
- `ml/pivot_matrix.pkl` (interaction pivot mapping)
- `ml/dataset.csv` (extracted training dataset)

*(Note: You can also retrain the model dynamically from the Admin Dashboard in the UI).*

---

### Step 5: Frontend Client Setup
1. Navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install client dependencies:
   ```bash
   npm install
   ```
3. Run the Vite developer server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

---

## 5. Walkthrough of Application Views

### 1. Authenticated User Experience
- **Sign In / Sign Up**: Simple, gorgeous credentials card. Use `admin@admin.com` with password `admin123` to log in as an Admin, or `aravind@example.com` with password `password123` to log in as a regular buyer.
- **Shop Catalog**: Filter by category, sort by price/newest, and use the search bar.
- **AI Picks**: A personalized slider displaying item recommendations computed dynamically by the KNN Python model based on your profile interactions.
- **Generative AI Copilot**: Click a product card's sparkles icon to open details, and hit "Generate AI Insights" to command Gemini to output custom highlights, description copy, and user insights.
- **Cart & Order Flow**: Edit quantity levels, view checkout breakdowns, and check out securely. Your order details will be logged under **My Orders**.

### 2. Admin & Seller Dashboard
- **Store KPIs**: Sales revenue, orders, catalog size, and buyer counts are calculated in real time.
- **Inventory CRUD**: Add, edit, or delete items in the database catalog.
- **Orders Tracking**: Review all customer checkouts and change order statuses (Pending, Shipped, Delivered) using dropdown controls.
- **ML Retrain Control Console**: Trigger the training script `ml/train_knn.py` asynchronously. Log outputs print in a terminal panel, and recommendations refresh instantly!
