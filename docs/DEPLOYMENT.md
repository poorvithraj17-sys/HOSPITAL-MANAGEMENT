# Cloud Deployment Guide (Aiven MySQL + Render + Vercel)

Follow these steps in order: **1. Aiven (MySQL) → 2. Render (Spring Boot) → 3. Vercel (Angular)**.

First, push this repository (`backend/` and `frontend/`) to **GitHub**.

---

## Step 1: Create MySQL 8 Database on Aiven
1. Sign in to **Aiven Console** → **Create Service** → **MySQL** (Free plan).
2. Choose a nearby region and name the service (e.g., `hospital-mysql`), then wait for status **Running**.
3. Open the service **Overview** tab and note:
   - **Host** (e.g., `mysql-xxxx.aivencloud.com`)
   - **Port** (e.g., `25432`)
   - **Database name** (default is `defaultdb`, or create `hospital_admin_db` in Aiven's Databases tab)
   - **User** (`avnadmin`)
   - **Password**
4. Build your JDBC URL with SSL required (using your Aiven host, port, and database):
   ```text
   jdbc:mysql://<AIVEN_HOST>:<AIVEN_PORT>/defaultdb?sslMode=REQUIRED&serverTimezone=UTC
   ```
   *(If you created a database named `hospital_admin_db` in Aiven, replace `defaultdb` with `hospital_admin_db`.)*

---

## Step 2: Deploy Spring Boot Backend on Render
1. Sign in to **Render** → **New +** → **Web Service** → connect your GitHub repository.
2. Configure the service:
   - **Name:** `hospital-admin-backend`
   - **Root Directory:** `backend`
   - **Language / Runtime:** **Docker** (uses `backend/Dockerfile`)
   - **Instance Type:** Free
3. Add **Environment Variables** on Render:
   - `DB_URL` = `jdbc:mysql://<AIVEN_HOST>:<AIVEN_PORT>/defaultdb?sslMode=REQUIRED&serverTimezone=UTC`
   - `DB_USERNAME` = `avnadmin`
   - `DB_PASSWORD` = `<your-aiven-password>`
   - `CORS_ALLOWED_ORIGINS` = `http://localhost:4200,https://*.vercel.app` *(after Step 3, you can tighten `https://*.vercel.app` to your exact Vercel domain)*
4. Click **Create Web Service**.
5. Once live, copy your Render URL (e.g., `https://hospital-admin-backend.onrender.com`) and verify `https://hospital-admin-backend.onrender.com/api/dashboard` returns JSON.

---

## Step 3: Deploy Angular Frontend on Vercel
1. Update `frontend/src/environments/environment.prod.ts` with your real Render backend URL:
   ```ts
   export const environment = {
     production: true,
     apiBaseUrl: 'https://<your-render-service>.onrender.com/api'
   };
   ```
   Commit and push to GitHub.
2. Sign in to **Vercel** → **Add New… → Project** → import your GitHub repository.
3. Configure **Project Settings**:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Angular
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist/frontend/browser`
4. Click **Deploy**.
   - `frontend/vercel.json` handles Angular client-side routes (`/dashboard`, `/appointments`, `/patients`, etc.) so page refreshes never 404.
5. Open your live `https://<your-app>.vercel.app` URL and test creating a patient or booking an appointment—confirm it persists in Aiven MySQL!

> **Note on Render Free Tier:** Free Render web services spin down after ~15 minutes of inactivity, so the first request after idle may take ~30–50 seconds to wake up.
