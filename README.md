# BriefReady

BriefReady converts vague client project requests into structured project briefs. Paste an informal chat or email to review **Confirmed**, **Unclear**, and **Missing** requirements with verbatim source evidence, track a **Deliverables Checklist**, manage **Prioritized Client Questions**, and edit/copy/download a structured **Project Brief**.

## Tech Stack
- **Frontend**: React 19, JavaScript, Vite 7, Tailwind CSS v4
- **Backend**: Python, FastAPI, Uvicorn, Pydantic, python-dotenv
- **AI Providers (with automatic fallback)**:
  1. **NVIDIA NIM** (primary) — `nvidia/nemotron-3.5-lightning-30b-a3b`
  2. **Groq** (backup 1) — `llama-3.3-70b-versatile`
  3. **OpenRouter** (backup 2) — `openrouter/free`

## Features
- Original client request viewer with verbatim quote highlighting and cross-linking
- Analysis overview with counts, status bar, and status filters (`All`, `Confirmed`, `Unclear`, `Missing`)
- Interactive deliverables checklist with completion progress, include/exclude toggles, and custom items
- Client questions manager with priority filters (`High`, `Medium`, `Low`), inline editing, answered toggle, custom questions, and copy-selected action
- Editable project brief with Structured and Markdown modes, unsaved-edits indicator, non-destructive sync notice, copy, `.md`/`.txt` download, and reset

## Local Setup

### 1. Frontend
```bash
npm install
npm run dev
```

Without `VITE_API_URL` configured in a root `.env` file, the frontend runs in **demo mode** and only accepts the built-in bakery sample request.

To connect to the local backend, add this variable to `.env` in the project root:
```text
VITE_API_URL=http://127.0.0.1:8000
```

Production build:
```bash
npm run build
```

### 2. Backend
```bash
python3 -m venv venv
source venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload
```

Copy `backend/.env.example` to `backend/.env` and fill in your credentials locally. **Never commit `.env` or `backend/.env`.**

## Environment Variables

### Frontend (root `.env`)
- `VITE_API_URL` — Base URL of the FastAPI backend (trailing slashes are stripped automatically)

### Backend (`backend/.env`)
- `NVIDIA_API_KEY` — Primary NVIDIA NIM key
- `NVIDIA_API_KEY_2`, `NVIDIA_API_KEY_3` — Optional backup NVIDIA keys (used only on `401`/`403` invalid-key errors; `429` rate limits fall back to Groq)
- `NVIDIA_URL`, `NVIDIA_MODEL` — Optional overrides for NVIDIA endpoint and model ID
- `GROQ_API_KEY`, `GROQ_URL`, `GROQ_MODEL` — Groq fallback credentials and optional overrides
- `OPENROUTER_API_KEY`, `OPENROUTER_URL`, `OPENROUTER_MODEL` — OpenRouter fallback credentials and optional overrides
- `AI_TIMEOUT_SECONDS` — Optional per-provider request timeout in seconds (default: `90`)
- `CORS_ORIGINS` — Comma-separated list of allowed frontend origins (defaults to `http://localhost:5173,http://127.0.0.1:5173`)

## Deployment (`CORS_ORIGINS`)
Set `CORS_ORIGINS` in your backend hosting environment to your deployed frontend URL(s), comma-separated and without trailing slashes:
```text
CORS_ORIGINS=https://your-app.example.com,https://preview.your-app.example.com
```
Restart the backend after updating environment variables. No Python code changes are required.

## API Contract
`POST {VITE_API_URL}/analyze` with `{ "text": "..." }` (`1`–`12000` characters) returns:
```json
{
  "points": [{ "id": "p1", "category": "Website", "status": "confirmed|unclear|missing", "text": "...", "quote": "...|null" }],
  "questions": [{ "id": "q1", "priority": "High|Medium|Low", "text": "..." }]
}
```
All AI keys remain strictly on the backend.

## Disclosure
Initial frontend structure generated with AI assistance (Claude). Visual effects are hand-written CSS inspired by patterns from Aceternity UI and Magic UI, following the team's WatchTogether visual style.
