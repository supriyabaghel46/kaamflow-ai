# KaamFlow AI — frontend

React + Vite dashboard for the KaamFlow AI repair-shop app. It talks to the
FastAPI backend in `../backend` through Vite's `/api` proxy.

## Scripts

```bash
npm install
npm run dev      # start the dev server (http://localhost:5173)
npm run build    # production build into dist/
npm run preview  # preview the production build
npm run lint     # run ESLint
```

## Configuration

By default the app calls `/api/...` on the same origin, which Vite proxies to
`http://127.0.0.1:8000` during development.

If the API is hosted somewhere else, create a `.env` file:

```
VITE_API_URL=https://your-api.example.com
```

and rebuild. See `.env.example`.

## Main files

- `src/App.jsx` — page layout, auth state and shared job data
- `src/api.js` — fetch wrapper, token handling and API calls
- `src/components/JobsTable.jsx` — job form, table and payment actions
- `src/components/VoicePanel.jsx` — speech capture and auto-fill
- `src/components/LoginCard.jsx` — owner login
- `src/App.css` — styles

See the root `README.md` for full setup instructions.
