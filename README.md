# AskBot — Ask-anything AI chat (Gemini)

A small demo website: you type any question, it goes to a Node/Express backend, the backend asks **Google Gemini**, and the answer appears in a chat UI.

```
Browser (frontend/, Vercel)  ──POST /api/chat──▶  Express (backend/, Render)  ──▶  Gemini API
          ◀──────────── { reply } ─────────────────────────┘
```

The API key lives only on the backend, so it is never exposed in the browser.

## Project structure

| Path | What it is |
|---|---|
| `backend/server.js` | Express API. `POST /api/chat` sends the chat history to Gemini; `GET /api/health` reports status |
| `backend/.env.example` | Template for your env vars (copy to `.env`) |
| `frontend/index.html`, `style.css`, `app.js` | Static chat UI (no build step) |
| `frontend/config.js` | The backend URL the frontend calls |
| `render.yaml` | Render blueprint for the backend |
| `frontend/vercel.json` | Vercel config for the frontend |

## Where to add the LLM (Gemini) key

1. Get a key at https://aistudio.google.com/apikey
2. **Local:** copy `backend/.env.example` to `backend/.env` and set `GEMINI_API_KEY=...`
3. **Production:** set `GEMINI_API_KEY` in Render → your service → Environment.

## Run locally

```powershell
cd backend; npm install; copy .env.example .env   # then put your key in .env
npm start                                          # http://localhost:3000
```

In a second terminal, serve the frontend:

```powershell
npx serve frontend -l 5500                         # open http://localhost:5500
```

## Deploy

1. Backend → Render (root dir `backend`, uses `render.yaml`). Set `GEMINI_API_KEY`.
2. Put the Render URL in `frontend/config.js`.
3. Frontend → Vercel (root dir `frontend`, framework "Other", no build command).
4. Set `ALLOWED_ORIGINS` on Render to your Vercel URL.
