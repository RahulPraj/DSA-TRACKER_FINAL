# DSA Tracker — MERN Stack

MongoDB Atlas + Express + React + Node.js

---

## 📁 Structure

```
dsa-tracker/
├── backend/                  ← Node.js + Express API
│   ├── src/
│   │   ├── index.js
│   │   ├── models/           ← User, Question, WeeklyTest
│   │   ├── routes/           ← auth, questions, weeklyTest, stats
│   │   └── middleware/       ← JWT auth
│   ├── .env                  ← ⚠️ Fill before running
│   ├── .env.example
│   ├── .gitignore
│   └── package.json          ← npm install here
│
├── frontend/                 ← React + Vite + Tailwind CSS
│   ├── src/
│   │   ├── pages/            ← Dashboard, Questions, Favourites, WeeklyTest, Login, Register
│   │   ├── components/       ← Layout, QuestionModal, SolutionViewer
│   │   ├── context/          ← AuthContext
│   │   └── utils/api.js
│   ├── public/_redirects     ← Netlify fix
│   ├── .env                  ← VITE_API_URL
│   ├── .env.example
│   ├── .gitignore
│   └── package.json          ← npm install here
│
└── README.md
```

---

## 🚀 Running Locally (Step by Step)

### Step 1 — Install backend packages
```bash
cd backend
npm install
```

### Step 2 — Configure backend .env
Open `backend/.env` and verify your MongoDB URI is correct:
```env
MONGODB_URI=mongodb+srv://rahul971801_db_user:ba0wt1oRij9A0S6t@cluster0.ehjhzit.mongodb.net/dsatracker?retryWrites=true&w=majority
JWT_SECRET=dsa_tracker_super_secret_jwt_key_2024_rahul
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
```

### Step 3 — Start the backend
```bash
# Still inside backend/
npm run dev
```
Backend runs at → http://localhost:5000

### Step 4 — Open a new terminal, install frontend packages
```bash
cd frontend
npm install
```

### Step 5 — Start the frontend
```bash
# Still inside frontend/
npm run dev
```
Frontend runs at → http://localhost:5173

Open http://localhost:5173 in your browser, register and start using the app.

---

## ✨ Features

- ✅ JWT auth (register / login)
- ✅ Add questions with FormData (text + files in one request)
- ✅ Attach solution files and hint images
- ✅ Notion page link support
- ✅ Difficulty cycling, status toggle
- ✅ **Favourite / star questions** for revision
- ✅ **Revision tracker** — see what needs re-visiting
- ✅ **Weekly test** — 5+ random questions every week
- ✅ Test scoring, timer per question, show solution after answering
- ✅ Test history with scores
- ✅ Dashboard with charts, circular progress, platform stats
- ✅ Export to Excel
- ✅ Streak tracker 🔥
- ✅ Modern violet + cyan dark theme

---

## ☁️ Deployment Guide

### Part 1 — Push to GitHub

```bash
# From the root dsa-tracker/ folder
git init
git add .
git commit -m "initial commit"
```

Go to github.com → New repository → name it `dsa-tracker` → create → run:
```bash
git remote add origin https://github.com/YOUR_USERNAME/dsa-tracker.git
git branch -M main
git push -u origin main
```

---

### Part 2 — Deploy Backend on Render (Free)

1. Go to **render.com** → Sign up with GitHub

2. Click **New +** → **Web Service** → Connect your `dsa-tracker` repo

3. Fill settings:
   | Field | Value |
   |---|---|
   | Name | `dsa-tracker-backend` |
   | Root Directory | `backend` |
   | Runtime | `Node` |
   | Build Command | `npm install` |
   | Start Command | `npm start` |
   | Instance Type | `Free` |

4. Scroll to **Environment Variables** and add:
   | Key | Value |
   |---|---|
   | `MONGODB_URI` | `mongodb+srv://rahul971801_db_user:ba0wt1oRij9A0S6t@cluster0.ehjhzit.mongodb.net/dsatracker?retryWrites=true&w=majority` |
   | `JWT_SECRET` | `dsa_tracker_super_secret_jwt_key_2024_rahul` |
   | `JWT_EXPIRE` | `7d` |
   | `NODE_ENV` | `production` |
   | `CLIENT_URL` | `https://your-app.netlify.app` (update after Netlify deploy) |

5. Click **Create Web Service** → wait 2–3 min

6. Copy your backend URL: `https://dsa-tracker-backend.onrender.com`

7. **Fix MongoDB Atlas Network Access:**
   - Go to cloud.mongodb.com → Network Access → Add IP Address
   - Click **Allow Access from Anywhere** (0.0.0.0/0) → Confirm

---

### Part 3 — Deploy Frontend on Netlify (Free)

1. Open `frontend/.env` and update:
   ```env
   VITE_API_URL=https://dsa-tracker-backend.onrender.com/api
   ```

2. Commit and push:
   ```bash
   git add .
   git commit -m "set production api url"
   git push
   ```

3. Go to **netlify.com** → Sign up with GitHub

4. Click **Add new site** → **Import an existing project** → GitHub → select `dsa-tracker`

5. Fill settings:
   | Field | Value |
   |---|---|
   | Base directory | `frontend` |
   | Build command | `npm run build` |
   | Publish directory | `frontend/dist` |

6. Add Environment Variable:
   | Key | Value |
   |---|---|
   | `VITE_API_URL` | `https://dsa-tracker-backend.onrender.com/api` |

7. Click **Deploy site** → wait 1–2 min

8. Copy your Netlify URL: `https://dsa-tracker-xyz.netlify.app`

9. Go back to **Render** → your service → Environment → update:
   ```
   CLIENT_URL = https://dsa-tracker-xyz.netlify.app
   ```
   Save → Render restarts automatically.

---

### Done! Your app is live:

```
Frontend  →  https://dsa-tracker-xyz.netlify.app
Backend   →  https://dsa-tracker-backend.onrender.com
Database  →  MongoDB Atlas (cluster0.ehjhzit.mongodb.net)
```

Every `git push` auto-deploys both frontend and backend.

> ⚠️ Render free tier sleeps after 15 min inactivity. First request after sleep takes ~30 sec.
