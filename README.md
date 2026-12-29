# BriefReady (frontend)

## Run
    npm install
    npm run dev

Without `VITE_API_URL` the app runs in demo mode and only reads the built-in sample.

## API contract
`POST {VITE_API_URL}/analyze` with `{ "text": "..." }` returns:

    { "points":    [{ "id", "category", "status": "confirmed|unclear|missing", "text", "quote" }],
      "questions": [{ "id", "priority": "High|Medium", "text" }] }

The FastAPI server must allow the frontend's origin (CORSMiddleware). Keep the Gemini key on the backend only.

## Disclosure
Initial frontend structure generated with AI assistance (Claude). Visual effects are hand-written CSS,
inspired by patterns from Aceternity UI and Magic UI.
The visual style follows the team's WatchTogether page. Update this section as the team changes things.
