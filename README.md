# BODYVERSE

BODYVERSE is an educational lifestyle simulation built with React, TypeScript, Vite, Zustand, Recharts, and Three.js. Its scores are illustrative model outputs, not clinical measurements.

## AI Mentor

The AI Mentor sends chat messages and a small, question-relevant snapshot of the current BODYVERSE simulation to `api/chat.ts`. That serverless function calls Groq's OpenAI-compatible chat completions endpoint. `GROQ_API_KEY` is read only by the server. If it is missing or the upstream request fails, the frontend uses the local rule-based mentor.

The default model is `llama-3.3-70b-versatile`; set `GROQ_MODEL` to another model currently available to your Groq account if needed.

### Local development

1. Copy `.env.example` to `.env.local`.
2. Set `GROQ_API_KEY` to a key from [Groq Console](https://console.groq.com/keys). Keep it server-side; do not rename it to `VITE_GROQ_API_KEY`.
3. Optionally set `GROQ_MODEL` to a model enabled for your account.
4. Run `npm install`, then `npm run dev`.

The Vite development middleware serves `/api/chat`. Without a real API key, the chat uses its local fallback. `.env.local` is ignored by Git. Do not paste credentials into source files or commit them.

### Vercel deployment

In the Vercel project, open **Settings → Environment Variables** and add:

- `GROQ_API_KEY` — the Groq API key.
- `GROQ_MODEL` — optional; defaults to `llama-3.3-70b-versatile`.

Apply the variables to the desired environments, then redeploy. Vercel serves `api/chat.ts` as a Node serverless function; `vercel.json` keeps SPA routes on the Vite entry while leaving `/api/*` available to functions.

If no key is configured, the site still works and the mentor falls back to local rules.

### Verification

- `npm run build` type-checks the React app, Vite configuration, and serverless API, then creates the production `dist/` bundle.
- `npm run dev` starts the local UI and API bridge.
- Chat conversation history is stored in this browser's localStorage and can be cleared from the chat panel.
