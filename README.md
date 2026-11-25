# Vaibhav Chourasiya — Full-Stack Personal Portfolio

A production full-stack portfolio and admin CMS for **Vaibhav Chourasiya** (Full-Stack Web Developer & IT/MIS Specialist), organized into two strictly separated root directories:

- `frontend/` — React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React icons, and Firebase Client SDK (`firebase/auth` & `firebase/firestore`), auto-deployed to **Firebase Hosting** via GitHub Actions.
- `backend/` — Node.js, Express, TypeScript, CORS, dotenv, and Firebase Admin SDK (`firebase-admin`) for server-side Firestore operations and Firebase ID token verification on `/api/admin/*`, configured for **Vercel** serverless deployment (and local Node.js development).

---

## Project Structure

```text
.
├── .github/
│   └── workflows/
│       └── deploy-frontend.yml        # GitHub Actions CI/CD -> Firebase Hosting
├── frontend/
│   ├── public/
│   │   ├── robots.txt                 # Disallows /admin from search indexing
│   │   └── sitemap.xml                # Search Console XML sitemap
│   ├── src/
│   │   ├── components/                # Navbar, Hero, Projects, CaseStudyModal, ResumePreviewModal, Skills, ExperienceTimeline, ContactSection, AdminDashboard
│   │   ├── data/fallbackData.ts       # Graceful offline/standalone fallback portfolio data
│   │   ├── lib/firebase.ts            # Firebase Client SDK init + connection validation + error handler
│   │   ├── services/portfolioApi.ts   # REST API client with automatic Firestore / fallback resilience
│   │   ├── types/portfolio.ts         # Shared frontend TypeScript models
│   │   └── utils/driveParser.ts       # Client-side Google Drive share link parser & safe URL guard
│   ├── firebase.json                  # Firebase Hosting ("public": "dist", SPA rewrites)
│   └── .env.example
├── backend/
│   ├── api/
│   │   └── index.ts                   # Vercel serverless handler re-exporting Express app
│   ├── src/
│   │   ├── config/firebaseAdmin.ts    # Cached singleton Firebase Admin SDK + Firestore init
│   │   ├── middleware/authMiddleware.ts # verifyAdminToken (Bearer ID token + ADMIN_EMAIL check)
│   │   ├── routes/publicRoutes.ts     # /api/health, /api/portfolio, /api/resume/track-download, /api/contact
│   │   ├── routes/adminRoutes.ts      # /api/admin/settings, /api/admin/projects, /api/admin/messages
│   │   ├── utils/driveParser.ts       # Strict Google Drive File ID extraction & download/preview link builder
│   │   └── server.ts                  # Express app (exports default app; listens locally when VERCEL !== "1")
│   ├── vercel.json                    # Routes /(.*) to /api/index.ts
│   └── .env.example
├── firestore.rules                    # Hardened Firestore Security Rules
└── firebase-blueprint.json            # Data schema blueprint
```

---

## Running Locally

### 1. Start the Backend API (`backend/`)

```bash
cd backend
cp .env.example .env
# Fill in FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY,
# ADMIN_EMAIL, and FRONTEND_URL in backend/.env
npm install
npm run dev
```

Because `process.env.VERCEL` is unset locally, `backend/src/server.ts` starts an HTTP server on `http://localhost:5000`:
- `GET /api/health`
- `GET /api/portfolio`
- `POST /api/resume/track-download`
- `POST /api/contact`
- `PUT /api/admin/settings` (requires `Authorization: Bearer <Firebase ID Token>`)
- `GET / POST / PUT / DELETE /api/admin/projects` (protected)
- `GET / PATCH /api/admin/messages` (protected)

### 2. Start the Frontend (`frontend/`)

```bash
cd frontend
cp .env.example .env
# Set VITE_API_BASE_URL=http://localhost:5000 (or leave empty to use Firebase Client SDK / Graceful Fallback Mode)
npm install
npm run dev
```

Open `http://localhost:5173` for the public portfolio and `http://localhost:5173/admin` for the Admin Dashboard.

> **Graceful Fallback & Preview Mode:** Even before `backend/` is running, `frontend/` loads cleanly using `frontend/src/data/fallbackData.ts` (or live Firestore Client SDK when configured) and includes a **Local Preview Mode** toggle inside `/admin`.

---

## Automated CI/CD Deployment Guide

### Step 1: Deploy `backend/` to Vercel via GitHub CI/CD

1. Push this repository to GitHub.
2. Log in to [Vercel](https://vercel.com) and click **Add New → Project**, then import your GitHub repository.
3. Under **Configure Project**:
   - Set **Root Directory** to `backend`.
   - Leave **Framework Preset** as **Other** (Vercel automatically detects `backend/api/index.ts` and `backend/vercel.json`).
4. Add the following **Environment Variables** in Vercel Project Settings:
   - `FIREBASE_PROJECT_ID` — Your Firebase project ID
   - `FIRESTORE_DATABASE_ID` — `(default)` or your named Firestore database ID
   - `FIREBASE_CLIENT_EMAIL` — Service account email from Firebase Console → Project Settings → Service Accounts
   - `FIREBASE_PRIVATE_KEY` — Service account private key (keep `\n` line breaks intact)
   - `ADMIN_EMAIL` — `vaibhavchourasiya1999@gmail.com`
   - `FRONTEND_URL` — Your Firebase Hosting URL (e.g., `https://<your-firebase-project>.web.app`; comma-separated if also using a custom domain)
5. Click **Deploy**. Every subsequent push to `main` touching `backend/` will automatically redeploy your Express API on Vercel.
6. Verify deployment by visiting `https://<your-vercel-project>.vercel.app/api/health`.

### Step 2: Configure GitHub Secrets for `frontend/` Auto-Deploy to Firebase Hosting

The workflow at `.github/workflows/deploy-frontend.yml` triggers automatically on every push to `main` when files under `frontend/` change (or manually via the **Actions** tab).

1. Generate a Firebase Hosting deploy service account in Firebase Console (or run `firebase init hosting:github`) and copy the JSON key.
2. In your GitHub repository, open **Settings → Secrets and variables → Actions → New repository secret** and add:
   - `VITE_API_BASE_URL` — Your live Vercel backend URL from Step 1 (e.g., `https://<your-vercel-project>.vercel.app`, with no trailing slash)
   - `VITE_ADMIN_EMAIL` — `vaibhavchourasiya1999@gmail.com`
   - `VITE_FIREBASE_API_KEY` — Firebase Web API key
   - `VITE_FIREBASE_AUTH_DOMAIN` — `<project-id>.firebaseapp.com`
   - `VITE_FIREBASE_PROJECT_ID` — Firebase Project ID
   - `VITE_FIREBASE_STORAGE_BUCKET` — `<project-id>.firebasestorage.app`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID` — Firebase Messaging Sender ID
   - `VITE_FIREBASE_APP_ID` — Firebase Web App ID
   - `VITE_FIREBASE_DATABASE_ID` — `(default)` or your named Firestore database ID
   - `FIREBASE_PROJECT_ID` — Your Firebase Project ID (used by the deploy action)
   - `FIREBASE_SERVICE_ACCOUNT` — Full JSON contents of your Firebase service account key with Firebase Hosting Admin permissions
3. Push any change to `frontend/` on `main` (or click **Run workflow** under **Actions → Deploy Frontend to Firebase Hosting**). GitHub Actions will install dependencies, build `frontend/dist` with your secrets, and deploy live to Firebase Hosting automatically.
4. *(Optional)* To also use Email/Password sign-in alongside Google Sign-In in `/admin`, enable **Email/Password** under **Firebase Console → Authentication → Sign-in method** and ensure your Firebase Hosting domain is listed under **Authentication → Settings → Authorized domains**.
