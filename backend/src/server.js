const path = require("path");
const http = require("http");
const { Server } = require("socket.io");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });
const express = require("express");
const session = require("express-session");
const PgSession = require("connect-pg-simple")(session);
const db = require("./config/db");
const authRoutes = require("./auth/auth");
const communityRoutes = require("./communities/community.routes");
const voteRoutes = require("./votes/vote.routes");
const userRoutes = require("./user/user.routes");
const postRoutes = require("./posts/post.routes");
const chatRoutes = require("./chats/chat.routes");
const commentRoutes = require("./comments/comment.routes");
const chatService = require("./chats/chat.service");
const searchRoutes = require("./search/search.routes");
const reccRoutes = require("./ReccSys/reccsys.routes");
const suspensionRoutes = require("./suspensions/suspension.routes");
const createAnalyticsRepository = require("./moderation/analytics/repositories/analytics.repositories");
const createAnalyticsService = require("./moderation/analytics/services/analytics.service");
const createAnalyticsController = require("./moderation/analytics/controllers/analytics.controllers");
const createAnalyticsRoutes = require("./moderation/analytics/routes/analytics.route");
const createReportsRepository = require("./moderation/reports/repositories/reports.repository");
const createReportsService = require("./moderation/reports/services/reports.service");
const createReportsController = require("./moderation/reports/controllers/reports.controller");
const createReportsRoutes = require("./moderation/reports/routes/reports.route");
const createAssistantRepository = require("./assistant/repositories/assistant.repository");
const createAssistantService = require("./assistant/services/assistant.service");
const createAssistantController = require("./assistant/controllers/assistant.controller");
const createAssistantRoutes = require("./assistant/routes/assistant.route");

if (!process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET must be set in the project root .env file");
}

const app = express();
// when deployed, requests reach us through proxies (Vercel, then Railway's edge) that tell us the visit used https.
// trusting them lets express-session send the secure (https only) login cookie below
app.set("trust proxy", true);
app.use(express.json());

const server = http.createServer(app); //wraps express app into http server
// keep idle connections open for 65s (node's default is 5s). the vite dev proxy reuses idle connections,
// and with 5s it could reuse one the server had just closed: the request failed with ECONNRESET
// (e.g. the first "Post" after typing for a while failed, the second worked)
server.keepAliveTimeout = 65000;
server.headersTimeout = 66000; // has to be bigger than keepAliveTimeout
const io = new Server(server); //socket.io server that wraps the http server
app.set("io", io); // make the socket.io instance available to other modules

const sessionnn = session({
  store: new PgSession({ pool: db }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    // on the live site (NODE_ENV=production, set in the Dockerfile) the cookie is only sent over https.
    // locally it stays off, because the dev servers use plain http
    secure: process.env.NODE_ENV === "production",
  },
});

io.engine.use(sessionnn);
app.use(sessionnn);

io.on("connection", (socket) => {
  //once per client connection
  const userId = socket.request.session.userId;
  if (!userId) return socket.disconnect(); // not logged in

  // a room for just this user, so the server can tell them their chat list changed
  socket.join(`user_${userId}`);

  // the frontend calls this when the user opens a chat
  socket.on("join chat", async (chatId) => {
    if (await chatService.isParticipant(userId, Number(chatId))) {
      socket.join(`chat_${chatId}`);
    }
  });

  socket.on("leave chat", (chatId) => socket.leave(`chat_${chatId}`));
});

app.use("/auth", authRoutes);
app.use("/communities", communityRoutes);
app.use("/posts", voteRoutes);
app.use("/users", userRoutes);
app.use("/post", postRoutes);
app.use("/posts/:postId/comments", commentRoutes);
app.use("/chats", chatRoutes);
app.use("/search", searchRoutes);
app.use("/recommendations", reccRoutes);
app.use("/suspensions", suspensionRoutes);

// Initialize moderation analytics module
const analyticsRepository = createAnalyticsRepository();
const analyticsService = createAnalyticsService(analyticsRepository);
const analyticsController = createAnalyticsController(analyticsService);
const analyticsRoutes = createAnalyticsRoutes(analyticsController);
app.use("/moderation/analytics", analyticsRoutes);

// Initialize moderation reports module
const reportsRepository = createReportsRepository();
const reportsService = createReportsService(reportsRepository);
const reportsController = createReportsController(reportsService);
const reportsRoutes = createReportsRoutes(reportsController);
app.use("/moderation/reports", reportsRoutes);

// Initialize Cipher assistant & AI post summarizer module
const assistantRepository = createAssistantRepository();
const assistantService = createAssistantService(assistantRepository);
const assistantController = createAssistantController(assistantService);
const assistantRoutes = createAssistantRoutes(assistantController);
app.use("/assistant", assistantRoutes);

app.use((err, req, res, next) => {
  const message = err?.message || "Internal server error";
  const isValidationError =
    /Invalid community ID|Invalid date range|Start date cannot be after end date|Trending topics limit|Invalid user ID/i.test(
      message
    );
  const status = err?.status || (isValidationError ? 400 : 500);
  if (status >= 500) {
    console.error(err);
  }
  res.status(status).json({ error: message });
});

const port = process.env.PORT || 4000;
server.listen(port, () => console.log(`server running on port ${port}`));
