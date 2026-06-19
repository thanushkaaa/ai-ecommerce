# AURA e-Commerce: Deployment Guide for Render

This guide walks you through deploying the AURA e-Commerce application in a production environment using **Render** (for Frontend & Backend) and **Aiven.io** (for MySQL).

---

## 🗺️ Deployment Architecture

```mermaid
graph LR
    Client[React Frontend <br/> Render Static Site] <-->|HTTPS API calls| Backend[Express REST API <br/> Render Docker Web Service]
    Backend <-->|MySQL connection| DB[(Cloud MySQL DB <br/> Aiven / Clever Cloud)]
```

---

## 1. Create a Cloud MySQL Database

Render does not host managed MySQL databases directly. We recommend using **Aiven.io** (which offers a free tier for MySQL) or **Clever Cloud**.

### Setup on Aiven:
1. Sign up for a free account on [Aiven.io](https://aiven.io/).
2. Create a new service and select **MySQL**.
3. Choose the **Free Plan** (or a basic plan) and select your preferred cloud region.
4. Once the service is running, copy the **Service URI** (looks like `mysql://avnadmin:password@mysql-instance.aivencloud.com:port/defaultdb?ssl-mode=REQUIRED`).
5. Keep this URI handy; this is your `DATABASE_URL`.

---

## 2. Seed the Production Database

Before starting the backend, you must seed the cloud database with categories, products, and initial users.

You can run this seeding step directly from your local computer:
1. Open a terminal on your computer and navigate to the `backend` folder.
2. Run the seeding script pointing to your cloud database by setting the `DATABASE_URL` environment variable:

#### On Windows (PowerShell):
```powershell
$env:DATABASE_URL="mysql://avnadmin:PASSWORD@HOST:PORT/defaultdb?ssl-mode=REQUIRED"
node seed.js
```

#### On Linux / macOS (Bash):
```bash
DATABASE_URL="mysql://avnadmin:PASSWORD@HOST:PORT/defaultdb?ssl-mode=REQUIRED" node seed.js
```

You should see logs confirming successful table clearance, category setup, and mockup product/review generation.

---

## 3. Deploy the Backend on Render

The backend utilizes Node.js along with Python machine learning libraries. To support both runtimes, we deploy it using the provided [Dockerfile](file:///c:/Users/thanu/OneDrive/Desktop/New%20folder/ai-ecommerce/ai-ecommerce/Dockerfile).

1. Log in to [Render](https://render.com/).
2. Click **New** > **Web Service**.
3. Connect your GitHub repository.
4. Configure the service:
   - **Name**: `ai-ecommerce-backend`
   - **Environment**: **Docker** (Render will auto-detect the root `Dockerfile`)
   - **Branch**: `main` (or your active branch)
5. Add the following **Environment Variables**:
   - `DATABASE_URL` = `[Your Cloud MySQL connection URI from Step 1]`
   - `JWT_SECRET` = `[Choose a random secure password, e.g. aura_secret_prod_key_7788]`
   - `GEMINI_API_KEY` = `[Your Gemini API Key]` (Optional. If omitted, the server automatically uses a highly realistic static copywriter fallback).
   - `PORT` = `5000` (Render binds to this port automatically)
6. Click **Deploy Web Service**.
7. Once successfully deployed, copy your backend URL (e.g. `https://ai-ecommerce-backend.onrender.com`).

---

## 4. Deploy the Frontend on Render

The frontend is a React Vite client. We deploy it as a performant Static Site.

1. Log in to Render.
2. Click **New** > **Static Site**.
3. Connect your GitHub repository.
4. Configure the service:
   - **Name**: `ai-ecommerce-shop`
   - **Branch**: `main`
   - **Root Directory**: `frontend` (Ensure this points to the `frontend` folder)
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
5. Add the following **Environment Variables**:
   - `VITE_API_URL` = `https://[your-backend-service].onrender.com/api` (use the Backend URL you copied from Step 3, ensuring it ends in `/api`).
6. Click **Deploy Static Site**.

---

## 5. Verify the Production App

- Open the Frontend URL in your browser.
- Log in using either:
  - **Buyer**: `aravind@example.com` / `password123`
  - **Admin**: `admin@admin.com` / `admin123`
- Confirm products render, order checkouts complete, and the AI Picks recommended products load.
