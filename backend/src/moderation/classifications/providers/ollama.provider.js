
const {
  getAllTopics
} = require("../config/taxonomy");

const CLASSIFICATION_SCHEMA = {
  type: "object",
  properties: {
    topics: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: {
            type: "string",
            enum: getAllTopics().map(topic => topic.name)
          },
          confidence: {
            type: "number",
            minimum: 0,
            maximum: 1
          }
        },
        required: ["name", "confidence"],
        additionalProperties: false
      }
    }
  },
  required: ["topics"],
  additionalProperties: false
};

function createOllamaProvider(options = {}) {
  const baseUrl = (
    options.baseUrl ||
    process.env.OLLAMA_BASE_URL ||
    "http://localhost:11434"
  ).replace(/\/$/, "");

  const model =
    options.model ||
    process.env.OLLAMA_MODEL ||
    "threadit-classifier";

  const timeoutMs = options.timeoutMs || 120000;

  async function classify(messages) {
    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      timeoutMs
    );

    try {
      const response = await fetch(`${baseUrl}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          messages,
          stream: false,
          think: false,
          format: CLASSIFICATION_SCHEMA,
          options: {
            temperature: 0.2,
            top_p: 0.8,
            top_k: 20,
            repeat_penalty: 1.0,
            num_ctx: 4096,
            num_predict: 384
          }
        })
      });

      if (!response.ok) {
        const errorBody = await response.text();

        throw new Error(
          `Ollama request failed (${response.status}): ${errorBody}`
        );
      }

      const data = await response.json();

      if (!data.message || typeof data.message.content !== "string") {
        throw new Error("Invalid response received from Ollama.");
      }

      return {
        content: data.message.content,
        metrics: {
          model: data.model,
          promptTokens: data.prompt_eval_count,
          generatedTokens: data.eval_count,
          totalDurationMs: data.total_duration
            ? data.total_duration / 1e6
            : null,
          generationDurationMs: data.eval_duration
            ? data.eval_duration / 1e6
            : null
        }
      };
    } catch (error) {
      if (error.name === "AbortError") {
        throw new Error(
          `Ollama request timed out after ${timeoutMs}ms.`
        );
      }

      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  return { classify };
}

module.exports = {
  createOllamaProvider
};
