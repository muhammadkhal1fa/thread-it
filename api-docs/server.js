// Serves the Swagger UI docs and forwards every other request to the backend, so that
// "Try it out" runs on the same origin as the docs and the login cookie just works.
// No dependencies: run it with `node api-docs/server.js` while the backend is running.
//
//   DOCS_PORT    port of this docs server   (default 4100)
//   BACKEND_URL  where the backend listens  (default http://localhost:4000)

const http = require("http");
const fs = require("fs");
const path = require("path");

const DOCS_PORT = Number(process.env.DOCS_PORT) || 4100;
const BACKEND_URL = new URL(process.env.BACKEND_URL || "http://localhost:4000");

const STATIC_FILES = {
  "/": ["index.html", "text/html; charset=utf-8"],
  "/index.html": ["index.html", "text/html; charset=utf-8"],
  "/openapi.yaml": ["openapi.yaml", "application/yaml; charset=utf-8"],
  "/thread-it.postman_collection.json": ["thread-it.postman_collection.json", "application/json"],
};

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, "http://docs");
  const file = STATIC_FILES[pathname];

  if (file && req.method === "GET") {
    fs.readFile(path.join(__dirname, file[0]), (err, data) => {
      if (err) {
        res.writeHead(404).end("Not found");
        return;
      }
      res.writeHead(200, { "Content-Type": file[1], "Cache-Control": "no-cache" }).end(data);
    });
    return;
  }

  // anything else is an API call: pass it on to the backend unchanged
  const upstream = http.request(
    {
      hostname: BACKEND_URL.hostname,
      port: BACKEND_URL.port || 80,
      method: req.method,
      path: req.url,
      headers: { ...req.headers, host: BACKEND_URL.host },
    },
    (backendRes) => {
      res.writeHead(backendRes.statusCode, backendRes.headers);
      backendRes.pipe(res);
    },
  );
  upstream.on("error", (err) => {
    if (!res.headersSent) {
      res.writeHead(502, { "Content-Type": "application/json" });
    }
    res.end(JSON.stringify({ error: `Backend not reachable at ${BACKEND_URL.origin}: ${err.code || err.message}` }));
  });
  req.pipe(upstream);
});

server.listen(DOCS_PORT, () => {
  console.log(`API docs: http://localhost:${DOCS_PORT}  (API calls go to ${BACKEND_URL.origin})`);
});
