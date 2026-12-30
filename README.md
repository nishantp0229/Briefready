# BriefReady

BriefReady converts vague client project requests into structured, evidence-backed project briefs. Paste an informal chat or email to separate **Confirmed**, **Unclear**, and **Missing** requirements with verbatim source quotes, track a **Deliverables Checklist**, manage **Prioritized Client Questions**, and edit, copy, or download a structured **Project Brief**.

## Overview & Problem
Freelancers and small teams frequently receive informal, ambiguous project requests (e.g., *"modern website ASAP"*, *"simple admin dashboard"*). Guessing scope leads to rework, missed deadlines, and disputes. BriefReady makes every gap visible before work begins—without inventing requirements or hiding uncertainty.

## Tech Stack
- **Frontend**: React 19, JavaScript, Vite 7, Tailwind CSS v4 (dual-entry multi-page build: `index.html` + `review.html`)
- **Backend**: Python, FastAPI, Uvicorn, Pydantic v2, python-dotenv (`backend/requirements.txt`)
- **AI Providers (automatic fallback)**:
  1. **NVIDIA NIM** (primary) — `nvidia/nemotron-3.5-lightning-30b-a3b`
  2. **Groq** (backup 1) — `openai/gpt-oss-120b`
  3. **OpenRouter** (backup 2) — `openrouter/free`

## Architecture
```text
React + Vite Frontend (index.html / review.html)
  ├── RequestInput (validation, 12,000-char limit, sample loader, Ctrl/Cmd+Enter)
  ├── SourcePanel + ReviewBoard (linked verbatim quotes ↔ status cards via useLinkedSelection)
  ├── DeliverablesChecklist (completion progress, include/exclude, custom items)
  ├── Questions (High/Medium/Low filters, inline edits, answered toggle, copy selected)
  └── BriefEditor (8-section Structured & Markdown editor, non-destructive edits, .md/.txt download)
          │
          │  POST {VITE_API_URL}/analyze  (JSON, 60s AbortController timeout)
          ▼
FastAPI Backend (backend/main.py)
  ├── ReviewRequest validation (1–12,000 chars, non-empty)
  ├── Provider manager: NVIDIA → Groq → OpenRouter (User-Agent: BriefReady/2.2.0)
  ├── String-aware JSON extraction (direct → code fence → brace scanner; no regex repair)
  ├── Pydantic schema validation (AnalysisResponse)
  ├── Quote verification + safe recovery (find_quote → _recover_quote → _recover_evidence)
  └── Question-coverage guard (_enforce_question_coverage for payment & delivery/pickup)
```

## Features
- Original client request viewer with verbatim quote highlighting, repeated-quote placement, overlapping-quote chips, and keyboard-accessible cross-linking
- Analysis overview with counts, percentages, proportional status bar, and status filters (`All`, `Confirmed`, `Unclear`, `Missing`)
- Interactive deliverables checklist with completion progress bar, include/exclude toggles, and custom items
- Client questions manager with priority filters (`High`, `Medium`, `Low`), inline editing, pending/answered toggles, custom questions, and empty-selection copy guard
- Editable 8-section project brief (`Project Overview`, `Confirmed Requirements`, `Deliverables`, `Unclear Requirements`, `Missing Information`, `Client Responsibilities`, `Questions for the Client`, `Definition of Done`) with Structured/Markdown modes, `Synced`/`Unsaved edits` indicator, non-destructive sync notice, copy, `.md`/`.txt` download, and reset

## Round 3 Improvements
1. **Atomic Requirement Extraction & Bidirectional Question-Coverage Guard (`_enforce_question_coverage`)**: Multi-feature requests are split into separate atomic points with exact quotes, and deterministic backend guards ensure undecided payment or delivery/pickup questions always have matching `MISSING` findings (`quote: null`) while distinguishing confirmed `"pay online"` actions from undecided payment methods.
2. **Multi-Stage Safe Evidence Verification & Recovery (`find_quote`, `_recover_quote`, `_recover_evidence`)**: Normalizes curly/straight quotes, dashes, whitespace, and harmless punctuation (`.,;:!?`) while returning exact source substrings. High-overlap quote recovery (≥80% overlap, ≥4 tokens) and strict distinctive-word sentence containment prevent false downgrades without fabricating evidence.
3. **Resilient Multi-Provider Fallback & Deployment Hardening**: Ordered `NVIDIA → Groq → OpenRouter` fallback with `openai/gpt-oss-120b` on Groq, `User-Agent: BriefReady/2.2.0` to avoid Cloudflare `403/1010` blocks, credential rotation only on `401/403` (never on `429`), env-configurable `CORS_ORIGINS`, `backend/requirements.txt`, `maxLength={12000}` frontend limit, timeout/payload guards in `src/lib/api.js`, and secret-free/content-free server logs.

## Local Setup

### 1. Frontend
```bash
npm install
npm run dev
```

Without `VITE_API_URL` configured in a root `.env` file, the frontend runs in **demo mode** and only accepts the built-in bakery sample request.

To connect to the local backend, set this variable in `.env` at the project root:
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
- `GROQ_API_KEY`, `GROQ_URL`, `GROQ_MODEL` — Groq fallback credentials and optional overrides (default model: `openai/gpt-oss-120b`)
- `OPENROUTER_API_KEY`, `OPENROUTER_URL`, `OPENROUTER_MODEL` — OpenRouter fallback credentials and optional overrides (default model: `openrouter/free`)
- `AI_TIMEOUT_SECONDS` — Optional per-provider request timeout in seconds (default: `90`)
- `CORS_ORIGINS` — Comma-separated list of allowed frontend origins (defaults to `http://localhost:5173,http://127.0.0.1:5173`)

## Deployment (`CORS_ORIGINS`)
Set `CORS_ORIGINS` in your backend hosting environment to your deployed frontend URL(s), comma-separated and without trailing slashes:
```text
CORS_ORIGINS=https://your-app.example.com,https://preview.your-app.example.com
```
Restart or redeploy the backend after updating environment variables. No Python code changes are required.

## API Contract
`POST {VITE_API_URL}/analyze` with `{ "text": "..." }` (`1`–`12000` characters) returns:
```json
{
  "points": [{ "id": "p1", "category": "Website", "status": "confirmed|unclear|missing", "text": "...", "quote": "...|null" }],
  "questions": [{ "id": "q1", "priority": "High|Medium|Low", "text": "..." }]
}
```
All AI keys remain strictly on the backend.

## Testing Summary
- **Backend syntax & mocked fallback suite (`venv/bin/python` + `TestClient`)**: `9/9` passed — provider order & defaults, `User-Agent: BriefReady/2.2.0`, `429 → Groq` (no key rotation), `401/403` key rotation `#1→#2→#3`, `503 → 429 → OpenRouter`, malformed JSON & schema fallback with clean logs, `502`/`500`/`422`/`TypeError` handling, `_recover_quote` & `_recover_evidence`, `_enforce_question_coverage`, and `CORS_ORIGINS`.
- **Stage 3 regression tests (prior stage)**: Six live regression runs across bakery, photography studio, clothing ecommerce, and complex management system passed.
- **Frontend build & logic**: `npm run build` passed (`50` modules); `vite preview` served HTTP `200` on `/` and `/review.html`; Node checks passed for `verifyQuotes`, deliverables progress, question formatting/exclusions, and brief generation.
- **Security**: `git check-ignore` confirmed `.env` and `backend/.env` are ignored; no API key patterns found in `src/`, `dist/`, `README.md`, `backend/.env.example`, or `backend/main.py`.

## Known Limitations
- **No persistence**: Refreshing `review.html` clears pasted input, analysis results, checklist progress, custom items, and brief edits (`useState` only).
- **Automated browser QA**: Not executed in this environment because no headless browser / DevTools remote debugging session was available.
- **LLM non-determinism**: Minor wording/grouping variance can occur across live runs; deterministic quote verification and question-coverage guards mitigate the main failure modes.
- **Landing page `Accordion.jsx`**: Pre-existing keyboard-focus (`tabIndex`/key handler) and CSS-border indicator quirks remain unchanged to avoid modifying the landing page unnecessarily.

## Disclosure
Initial frontend structure generated with AI assistance (Claude). Visual effects are hand-written CSS inspired by patterns from Aceternity UI and Magic UI, following the team's WatchTogether visual style.
