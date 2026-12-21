function createAssistantController(assistantService) {
  if (!assistantService) {
    throw new Error("Assistant service is required.");
  }

  async function chatWithCipher(req, res, next) {
    try {
      const data = await assistantService.chatWithCipher(req.body, {
        isLoggedIn: Boolean(req.session?.userId),
      });
      return res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  async function summarizePost(req, res, next) {
    try {
      const data = await assistantService.summarizePost(
        req.params.postId,
        req.session?.userId ?? null
      );
      return res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  return {
    chatWithCipher,
    summarizePost,
  };
}

module.exports = createAssistantController;
