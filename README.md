# Reddit Clone Web-dev Project
```
                    _.-.
                   /    (_)
                  |
            _..---+---.._
         .-'             '-.
       .'                   '.
   .-'|                       |'-.
  /   |       O       O       |   \
  \   |                       |   /
   '-'|       \_______/       |'-'
       '.                   .'
         '-.             .-'
            `'---------'`
```

## Run locally

Needs Node 20+, Python 3.10–3.12 (for the recommender) and the `.env` file in the repo root.

```
npm run setup   # first time, or after pulling new packages
npm run dev     # starts everything in one terminal
```

`npm run dev` starts:

| Label | What | Port |
|---|---|---|
| `api` | Express backend | 4000 (`PORT`) |
| `web` | React frontend (Vite) | 5173 |
| `rec` | Python recommender: search embeddings and the "for you" feed | 8001 |

- `npm run dev:api`, `npm run dev:web` or `npm run dev:rec` starts only one of them. Ctrl+C stops all of them.
- `npm run setup` installs the root, backend and frontend packages, and creates `Recommender/venv` with the Python packages (the first time downloads PyTorch, about 1–2 GB). `npm run setup:rec` redoes only the Python part. If your default Python is too new, set `PYTHON` to a 3.10–3.12 interpreter.
- If the recommender isn't set up, only `rec` stops; the API and frontend keep running (search and the feed won't work).

`.env` (repo root) needs:

| Variable | Used for |
|---|---|
| `DATABASE_URL` | Postgres (backend and recommender) |
| `SESSION_SECRET` | login sessions |
| `PORT` | API port (default 4000) |
| `RECOMMENDER_URL` | `http://localhost:8001` |
| `REDIS_URL` | optional, default `redis://localhost:6379`; without Redis the app still works, just uncached |
| `AWS_*`, `AVATAR_BUCKET` | image and video uploads |
