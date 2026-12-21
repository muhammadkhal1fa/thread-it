const express = require("express");

function createAssistantRoutes(assistantController) {
  const router = express.Router();

  router.post("/cipher/chat", assistantController.chatWithCipher);
  router.post("/posts/:postId/summarize", assistantController.summarizePost);

  return router;
}

module.exports = createAssistantRoutes;
