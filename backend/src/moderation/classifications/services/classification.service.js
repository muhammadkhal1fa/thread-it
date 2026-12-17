const {
  buildClassificationMessages
} = require("../prompts/classification.prompt");

const {
  createOllamaProvider
} = require("../providers/ollama.provider");

const {
  createGeminiProvider
} = require("../providers/gemini.provider");

const {
  validateClassification
} = require("../validators/classification.validator");

function resolveProvider(options = {}) {
  if (options.provider) {
    return options.provider;
  }

  const providerName = (
    options.providerName ||
    process.env.LLM_PROVIDER ||
    (process.env.GEMINI_API_KEY ? "gemini" : "ollama")
  ).toLowerCase();

  if (providerName === "gemini") {
    return createGeminiProvider(options.providerOptions);
  }

  if (providerName === "ollama") {
    return createOllamaProvider(options.providerOptions);
  }

  throw new Error(`Unsupported LLM provider: ${providerName}`);
}

function createClassificationService(options = {}) {
  const provider = resolveProvider(options);

  async function classifyPost(post) {
    if (!post || typeof post !== "object") {
      throw new Error("A valid post object is required.");
    }

    const messages = buildClassificationMessages(post);
    const modelResponse = await provider.classify(messages);
    const classification = validateClassification(
      modelResponse.content,
      { minConfidence: options.minConfidence }
    );

    return {
      postId: post.postId ?? null,
      topics: classification.topics,
      metrics: modelResponse.metrics
    };
  }

  return {
    classifyPost
  };
}

module.exports = {
  createClassificationService
};
