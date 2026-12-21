// Rebuilds thread-it.postman_collection.json from openapi.yaml.
// Run after changing the spec:   node api-docs/build-postman.js
// (downloads Postman's official converter, openapi-to-postmanv2, through npx the first time)

const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const spec = path.join(__dirname, "openapi.yaml");
const out = path.join(__dirname, "thread-it.postman_collection.json");

execFileSync(
  "npx",
  [
    "-y", "openapi-to-postmanv2@5",
    "-s", spec,
    "-o", out,
    "-p",
    "-O", "folderStrategy=Tags,parametersResolution=Example",
  ],
  { stdio: ["ignore", "ignore", "inherit"] },
);

const collection = JSON.parse(fs.readFileSync(out, "utf8"));

// Login is a session cookie (connect.sid). Postman keeps cookies by itself: after "Log in", it sends the
// cookie with every request to the same host. So no request needs an auth setting; the converter
// would otherwise send connect.sid as a *header*, which the backend ignores.
const fixRequests = (items) => {
  for (const item of items) {
    if (item.item) {
      fixRequests(item.item);
      continue;
    }
    item.request.auth = null;
    for (const res of item.response || []) {
      if (res.originalRequest) res.originalRequest.auth = null;
    }
    // log in / register with the collection variables instead of placeholder values
    if (/^\/?auth\/(login|register)$/.test(item.request.url.path.join("/")) && item.request.body?.raw) {
      const body = JSON.parse(item.request.body.raw);
      body.email = "{{email}}";
      body.password = "{{password}}";
      if ("username" in body) body.username = "{{username}}";
      if (item.request.url.path[1] === "login") delete body.username;
      item.request.body.raw = JSON.stringify(body, null, 2);
    }
  }
};
fixRequests(collection.item);

collection.auth = { type: "noauth" };
collection.info.description =
  "Thread-it backend API (generated from api-docs/openapi.yaml).\n\n" +
  "1. Start the backend (`npm run dev:api`, port 4000).\n" +
  "2. Set the collection variables email / password (and username for Register).\n" +
  "3. Run Auth > Log in. Postman stores the session cookie and sends it with the other requests.\n" +
  "4. Change the example IDs in the URLs to ones in your database.";
collection.variable = [
  { key: "baseUrl", value: "http://localhost:4000" },
  { key: "email", value: "user@example.com" },
  { key: "username", value: "testuser" },
  { key: "password", value: "password123" },
];

fs.writeFileSync(out, JSON.stringify(collection, null, 2) + "\n");
console.log(`Wrote ${path.relative(process.cwd(), out)}`);
