# BriefReady — Hackathon Submission

## 1. Project Overview
**BriefReady** turns informal, vague client requests (emails, chats, rough notes) into structured, evidence-backed project briefs before work begins. Freelancers and small teams paste a raw message and immediately see what is **Confirmed**, what is **Unclear**, and what is **Missing**—linked directly back to verbatim client quotes—alongside an interactive deliverables checklist, prioritized client follow-up questions, and an editable brief ready to copy or download.

- **Repository**: https://github.com/nishantp0229/Briefready
- **Problem Solved**: Eliminates guesswork, hidden scope gaps, and rework caused by vague client asks like *"modern website ASAP"* or *"simple admin dashboard"*.

## 2. Core Features
1. **Landing & Onboarding (`index.html`)**: Editorial dark/paper showcase explaining the workflow, vague-request examples, and status taxonomy, with direct navigation to the review workspace.
2. **Request Input (`RequestInput.jsx`)**: Live character counter (`12,000`-char limit matching backend), sample loader (`Bakery website`), `Clear` action, `Ctrl/Cmd+Enter` submit, empty-input validation, loading state, and error handling that preserves user text.
3. **Linked Evidence Viewer & Analysis Overview (`SourcePanel.jsx` + `ReviewBoard.jsx`)**:
   - Proportional status bar, counts, percentages, and 1-line summary.
   - `All` / `Confirmed` / `Unclear` / `Missing` filter pills with counts and empty states.
   - Bidirectional hover + click-to-pin cross-highlighting (`useLinkedSelection.js`) linking finding cards to verbatim `<mark>` quotes in the original request, including repeated-quote placement and clickable chips for overlapping quotes.
4. **Deliverables Checklist (`DeliverablesChecklist.jsx`)**: Extracted deliverables with completion checkboxes, progress bar, `In brief` / `Excluded` toggles, and custom deliverable add/remove.
5. **Client Questions Manager (`Questions.jsx`)**: `All` / `High` / `Medium` / `Low` priority filters, inline editing, `Pending` / `Answered` toggles, custom questions, and priority-tagged `Copy selected (N)` with an empty-selection guard.
6. **Final Project Brief Editor (`BriefEditor.jsx`)**: Eight structured sections (`Project Overview`, `Confirmed Requirements`, `Deliverables`, `Unclear Requirements`, `Missing Information`, `Client Responsibilities`, `Questions for the Client`, `Definition of Done`), **Structured** and **Markdown** modes, `Synced` / `Unsaved edits` indicator, non-destructive preservation of manual edits when selections change, `Copy brief`, `.md` / `.txt` download, and `Reset to generated`.

## 3. Architecture & Technology Stack
- **Frontend**: React 19, JavaScript, Vite 7, Tailwind CSS v4 (dual-entry multi-page build: `index.html` + `review.html`). No extra UI, routing, icon, or state libraries.
- **Backend**: Python, FastAPI, Uvicorn, Pydantic v2, `python-dotenv` (`backend/requirements.txt`).
- **AI Provider Chain (automatic fallback)**:
  1. **NVIDIA NIM** (primary): `nvidia/nemotron-3.5-lightning-30b-a3b`
  2. **Groq** (backup 1): `openai/gpt-oss-120b`
  3. **OpenRouter** (backup 2): `openrouter/free`
- **REST Contract**: `POST {VITE_API_URL}/analyze` with `{ "text": "..." }` (`1`–`12000` chars) returns `{ points: [{ id, category, status, text, quote }], questions: [{ id, priority, text }] }`.
- **Security**: All AI API keys stay strictly in `backend/.env` (gitignored); frontend only reads `VITE_API_URL`. `CORS_ORIGINS` is env-configurable. Logs redact/omit keys, raw assistant output, and client quotes.

## 4. Three Meaningful Round 3 Improvements
1. **Atomic Requirement Extraction & Bidirectional Question-Coverage Guard (`_enforce_question_coverage`)**
   - Updated `SYSTEM_INSTRUCTION` so multi-feature sentences emit separate atomic findings with individual exact quotes instead of bundling unrelated requirements.
   - Added deterministic `_enforce_question_coverage()` post-processing ensuring that if the model asks about undecided payment methods or delivery/pickup in an online ordering request without recording a matching finding, a `MISSING` finding (`quote: null`) is added automatically—without falsely treating `"pay online"` as a decided payment method.
2. **Multi-Stage Safe Evidence Verification & Quote Recovery (`find_quote`, `_recover_quote`, `_recover_evidence`)**
   - Both backend and frontend normalize curly/straight quotes, dashes, whitespace, and harmless punctuation (`.,;:!?`) while returning the **exact original substring** from the client request.
   - Added conservative recovery in `_verify_points()`: `_recover_quote()` remaps near-miss quotes only at ≥80% stemmed content-word overlap (≥4 tokens), and `_recover_evidence()` attaches an exact source sentence only when **all** distinctive content words appear in one sentence. Unmatched quotes downgrade safely with client-text-free diagnostics (`reason=missing_quote|unmatched_quote`).
3. **Production-Ready Multi-Provider Fallback & Hardening**
   - Implemented `ProviderConfig` / `analyze_with_fallback()` across `NVIDIA → Groq → OpenRouter`, updated Groq default to `openai/gpt-oss-120b`, added `User-Agent: BriefReady/2.2.0` to prevent Cloudflare `403/1010` blocks, restricted NVIDIA key rotation to `401/403` only (moving straight to Groq on `429`), separated JSON parse errors from Pydantic schema validation errors, added `backend/requirements.txt`, env-configurable `CORS_ORIGINS`, `maxLength={12000}` on the frontend textarea, and `AbortController` timeout + response validation in `src/lib/api.js`.

## 5. Testing & Verification Results
- **Stage 3 Regression Tests (prior stage)**: Six live regression runs across bakery, photography studio, clothing ecommerce, and complex management system passed.
- **Stage 4 Backend Fallback & Reliability Suite (mocked, `venv/bin/python` + `TestClient`)**: `9/9 PASS`
  - Provider order, default models (`nvidia/nemotron-3.5-lightning-30b-a3b`, `openai/gpt-oss-120b`, `openrouter/free`), and 3 NVIDIA key slots
  - Primary NVIDIA call with `User-Agent: BriefReady/2.2.0`, `chat_template_kwargs`, and `_enforce_question_coverage`
  - NVIDIA `429` → Groq (no NVIDIA key rotation, clean payload without `chat_template_kwargs`)
  - NVIDIA `401`/`403` rotates keys `#1 → #2 → #3` with zero key leaks
  - NVIDIA `503` → Groq `429` → OpenRouter
  - Malformed JSON → schema error → OpenRouter (no raw assistant text logged)
  - All-fail `502`, no-keys `500`, empty/oversized `422`, unrelated `TypeError` propagation
  - `_recover_quote` & `_recover_evidence` positive/negative checks
  - Default & comma-separated `CORS_ORIGINS` parsing
- **Stage 5 Frontend Build & Logic**:
  - `npm run build`: **PASS** (`50` modules, `1.05s`)
  - Local `vite preview` HTTP checks: `GET /` → `200`, `GET /review.html` → `200` (both render `id="root"`)
  - Node logic checks: `verifyQuotes`, deliverables progress, question formatting/exclusions, and brief section generation **PASS**
- **Stage 6 Security Scan**:
  - `git check-ignore -v .env backend/.env`: **both ignored**
  - Regex scan of `src/`, `dist/`, `README.md`, `backend/.env.example`, and `backend/main.py`: **no secret patterns found**

## 6. Known Limitations & Honest Notes
- **No client-side persistence**: Reloading `review.html` resets pasted input, findings, checklist progress, and brief edits (`useState` only).
- **Automated browser testing**: Not executed in this environment because headless Chrome/Firefox DevTools automation was unavailable. Manual visual verification in a desktop/mobile browser is recommended.
- **LLM variability**: Live model outputs can vary slightly between runs; quote verification and `_enforce_question_coverage` guard the core failure modes.
- **Pre-existing landing page detail**: `Accordion.jsx` on the marketing landing page lacks keyboard `tabIndex`/key handler polish and was left untouched to preserve the completed landing page.

## 7. Team & AI Disclosure
Initial frontend structure generated with AI assistance (Claude). Visual styling follows the team's WatchTogether aesthetic using hand-written CSS inspired by Aceternity UI and Magic UI patterns. Development, debugging, testing, and Round 3 hardening performed iteratively with AI coding assistants.
