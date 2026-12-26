# EduMind AI

Full-stack AI-powered personalized learning platform built with **React + Vite**, **Node.js + Express**, persistent server-side storage, salted **scrypt** password authentication, and the official **Google Gen AI SDK (`@google/genai`)**.

## Features

- **Real Authentication & Accounts** — Register, sign in, change password, edit profile, and manage your own private study workspace with `HttpOnly` session cookies and salted `scrypt` password hashing.
- **Student Dashboard** — Live metrics calculated from your own quizzes, tasks, chapters, study sessions, and active streak.
- **AI Doubt Solver** — Live Google Gemini tutoring with step-by-step explanations, formulas, takeaways, and per-user persisted conversation history.
- **AI Smart Quiz** — Generate fresh MCQs on any subject/topic/difficulty, graded server-side with full review and history.
- **Weakness Diagnostics** — Low-scoring quiz topics (< 75%) are automatically flagged for focused revision and cleared when mastered (>= 80%).
- **Study Planner & Timer** — Full task CRUD, AI daily study plan generation, manual session logging, and built-in focus timer.
- **Progress Analytics** — Subject mastery vs target charts, Mon–Sun study hours chart, and dynamically unlocked achievement badges.

## Quick Start

### 1. Configure `.env`
Copy `.env.example` to `.env` and add your Gemini API key from [Google AI Studio](https://aistudio.google.com/):
```env
GEMINI_API_KEY=your_actual_gemini_api_key
PORT=5000
GEMINI_MODEL=gemini-3.5-flash-lite
```
Optional default account variables:
```env
ADMIN_EMAIL=admin342@gmail.com
ADMIN_PASSWORD=your_password_here
ADMIN_NAME=Admin
```

### 2. Run Backend & Frontend (Development)
Terminal 1 (backend on `http://localhost:5000`):
```bash
npm run server
```
Terminal 2 (frontend on `http://localhost:3000`):
```bash
npm run dev
```

### 3. Production Build & Single-Server Run
```bash
npm run build
npm start
```
When `dist/` exists, the Express server automatically serves both the API and the built frontend on `http://localhost:5000`.

## Project Structure

```
EduMind-AI/
├── server/
│   ├── index.js        # Express API routes & production static server
│   ├── auth.js         # scrypt hashing, session cookies, auth middleware & rate limiter
│   ├── db.js           # Atomic persistent JSON database (server/data/db.json, gitignored)
│   ├── analytics.js    # Real dashboard, progress, streak & badge calculations
│   └── gemini.js       # Google Gemini AI client with automatic model fallback
├── src/
│   ├── context/AuthContext.jsx
│   ├── utils/api.js
│   ├── utils/constants.js
│   ├── components/     # Navbar, Footer, Icons, ErrorBoundary
│   ├── pages/          # LandingPage, AuthPage, Dashboard, DoubtSolver, SmartQuiz,
│   │                   # WeaknessAnalysis, StudyPlanner, MyProgress, ProfilePage
│   └── styles/index.css
├── .env.example
├── vite.config.js
└── package.json
```

## Security Notes

- Keep `.env` and `server/data/` out of Git (both are listed in `.gitignore`).
- All protected API routes require a valid session cookie and scope queries strictly to the authenticated user's ID.
- If an API key was ever committed or shared, revoke and regenerate it in Google AI Studio immediately.
