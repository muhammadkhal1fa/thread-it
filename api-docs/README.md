# Thread-it API documentation

| File | What it is |
| --- | --- |
| `openapi.yaml` | The OpenAPI 3.0 (Swagger) spec: all 83 backend endpoints, their parameters, bodies, responses and who may call them. **This is the source of truth.** |
| `index.html` | Swagger UI page that renders `openapi.yaml`. |
| `server.js` | Tiny docs server (no dependencies): serves the page and forwards API calls to the backend, so "Try it out" works with the login cookie. |
| `thread-it.postman_collection.json` | Postman collection generated from the spec. |
| `build-postman.js` | Regenerates the Postman collection after the spec changes. |
| `api-docs.tex` | LaTeX version of the documentation (overview, endpoint summary table, every endpoint, data models). |
| `build-latex.py` | Regenerates `api-docs.tex` from the spec (needs PyYAML). |

## LaTeX / PDF

```bash
cd api-docs && pdflatex api-docs.tex && pdflatex api-docs.tex   # twice, for the table of contents
```

Or upload `api-docs.tex` to Overleaf. It only uses standard packages (longtable, booktabs, xcolor,
listings, hyperref).

## Swagger UI

```bash
npm run dev:api              # backend on :4000 (from the project root)
node api-docs/server.js      # docs on http://localhost:4100
```

Open http://localhost:4100, run **Auth → POST /auth/login → Try it out**, and the other endpoints will
then run as that user. (`BACKEND_URL` and `DOCS_PORT` env vars change the defaults.)

## Postman

1. Postman → **Import** → `api-docs/thread-it.postman_collection.json`
   (or import `openapi.yaml` directly).
2. In the collection's **Variables**, set `email` / `password` (and `username` for Register).
3. Run **Auth → Log in**. Postman keeps the `connect.sid` cookie and sends it with every other request.
4. Replace the example IDs in the URLs (`:id`, `:postId`, ...) with IDs from your database.

## Keeping it up to date

When you add or change a route, update `openapi.yaml`, then:

```bash
npx @redocly/cli lint api-docs/openapi.yaml   # check the spec
node api-docs/build-postman.js                # regenerate the Postman collection
python3 api-docs/build-latex.py               # regenerate the LaTeX document
```

Socket.IO chat events (`join chat`, `new message`, ...) are not REST, so they are described in the
spec's introduction text rather than as endpoints.
