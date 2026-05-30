# Vercel Deployment Plan for MoodQueue

This document outlines the step-by-step guide and necessary adjustments to deploy **MoodQueue** (Vite frontend + Express backend) onto Vercel.

---

## ⚡ The Architecture Adaptation: Serverless-Ready Sessions

In standard environments (like Render or a VM), an Express backend runs continuously, allowing the use of in-memory sessions (`express-session`). 

However, **Vercel deploys Node.js backends as Serverless Functions**. These functions are ephemeral—they spin up to handle a request and spin down shortly after. Using in-memory sessions on Vercel would cause users to be logged out constantly because session data is lost between serverless invocations.

### The Solution: Stateless `cookie-session`
To make MoodQueue robust on Vercel, we have:
1. **Migrated from `express-session` to `cookie-session`**: This stores the Spotify authorization tokens directly in an encrypted client-side cookie. The server remains completely stateless and can scale to infinite serverless instances without losing login states!
2. **Refactored index.js**: Exported the Express `app` for Vercel to consume as a serverless function, while keeping the local `app.listen` working for development.
3. **Fixed the Callback Bug**: Resolved a syntax error (double comma) and hardcoded `localhost` redirect in `backend/index.js` so it dynamically uses the production callback URL.

---

## 🛠️ Implementation Checklist

Here are the changes that have been applied to your codebase:

- [x] **`backend/package.json`**: Replaced `express-session` with `cookie-session`.
- [x] **`backend/index.js`**:
  - Replaced `express-session` middleware with `cookie-session`.
  - Fixed the double comma syntax error.
  - Dynamically use `SPOTIFY_REDIRECT_URI` in both login and callback routes.
  - Exported `app` at the bottom and wrapped `app.listen` in a `require.main === module` check.
- [x] **`vercel.json` (Root)**: Created a root routing configuration for a unified deployment (Option 1).
- [x] **`backend/vercel.json`**: Created a backend-specific routing configuration for a separate deployment (Option 2).

---

## 🚀 Deployment Options

Your codebase is now configured to support **both** deployment strategies. Choose the one that best fits your workflow:

### Option 1: Unified Single-Project Deployment (Recommended)
This approach deploys both the React frontend and Express backend under a **single Vercel project** using Vercel rewrites.

* **Pros:**
  * Only one Vercel project to deploy and manage.
  * **No CORS Issues**: Frontend and backend live on the exact same domain, meaning cookies work out-of-the-box in all browsers (including Safari with strict Intelligent Tracking Prevention).
  * Easier configuration (relative API pathing is automatically used).

#### Step-by-Step for Option 1:
1. Initialize git, commit your changes, and push to a GitHub repository.
2. Go to [Vercel Dashboard](https://vercel.com/dashboard) -> **Add New** -> **Project**.
3. Import your repository.
4. **Do not** change the Root Directory (keep it as the workspace root).
5. In the **Environment Variables** section, add the backend environment variables:
   * `SPOTIFY_CLIENT_ID` = `your_spotify_client_id`
   * `SPOTIFY_CLIENT_SECRET` = `your_spotify_client_secret`
   * `SPOTIFY_REDIRECT_URI` = `https://your-vercel-domain.vercel.app/auth/callback`
   * `SESSION_SECRET` = `a_long_random_secure_string`
   * `NODE_ENV` = `production`
6. Click **Deploy**!
7. Update your Spotify Developer Dashboard with the new redirect URI: `https://your-vercel-domain.vercel.app/auth/callback`.

---

### Option 2: Separate Multi-Project Deployment
This approach deploys the frontend and backend as **two separate Vercel projects** linked to the same repository.

* **Pros:**
  * Clean separations of logs and builds.
  * Standard setup if you plan to move the backend or frontend to different host providers later.

#### Step-by-Step for Option 2:

#### A. Deploy the Backend
1. Go to Vercel -> **Add New** -> **Project**.
2. Select your repository.
3. In **Root Directory**, select `backend`.
4. Add the backend Environment Variables:
   * `SPOTIFY_CLIENT_ID` = `your_spotify_client_id`
   * `SPOTIFY_CLIENT_SECRET` = `your_spotify_client_secret`
   * `SPOTIFY_REDIRECT_URI` = `https://your-backend-vercel-domain.vercel.app/auth/callback`
   * `FRONTEND_URL` = `https://your-frontend-vercel-domain.vercel.app`
   * `SESSION_SECRET` = `a_long_random_secure_string`
   * `NODE_ENV` = `production`
5. Click **Deploy**. Note down the backend URL.

#### B. Deploy the Frontend
1. Go to Vercel -> **Add New** -> **Project**.
2. Select your repository again.
3. In **Root Directory**, select `frontend`.
4. Vercel will auto-detect Vite.
5. Add the frontend Environment Variables:
   * `VITE_API_URL` = `https://your-backend-vercel-domain.vercel.app` (your backend Vercel URL)
6. Click **Deploy**.
7. Update your Spotify Developer Dashboard with the new redirect URI: `https://your-backend-vercel-domain.vercel.app/auth/callback`.

---

## ⚡ Direct Local Terminal Deployment (Using Vercel CLI)

If you don't want to use Git or GitHub, you can deploy directly from your local terminal using the **Vercel CLI**:

1. Open your terminal in this directory.
2. Install the Vercel CLI globally:
   ```bash
   npm install -g vercel
   ```
3. Log in to Vercel:
   ```bash
   vercel login
   ```
4. To deploy using **Option 1 (Unified)**, simply run:
   ```bash
   vercel
   ```
   * Follow the prompts (use the default settings).
   * After deploying, add your Environment Variables in the Vercel Project Settings dashboard.
   * Run `vercel --prod` to promote the deployment to production.
