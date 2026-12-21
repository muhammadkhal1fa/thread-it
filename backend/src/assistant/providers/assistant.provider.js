const { buildCipherSystemPrompt } = require("../prompts/cipher.prompt");
const {
  SUMMARIZER_SYSTEM_PROMPT,
  buildSummarizerUserPrompt,
} = require("../prompts/summarizer.prompt");

const SUMMARIZER_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    tldr: { type: "STRING" },
    keyPoints: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    discussionPulse: { type: "STRING" },
  },
  required: ["tldr", "keyPoints", "discussionPulse"],
};

function resolveEndpointUrl(baseUrlOption, model) {
  const customBase = baseUrlOption || process.env.GEMINI_BASE_URL;
  const encodedModel = encodeURIComponent(model);

  if (customBase) {
    return `${customBase.replace(/\/$/, "")}/${encodedModel}:generateContent`;
  }

  return `https://generativelanguage.googleapis.com/v1beta/models/${encodedModel}:generateContent`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryDelayMs(errorBody, attempt) {
  const fallbackMs = 1000 * 2 ** attempt;

  try {
    const parsed = JSON.parse(errorBody);
    const details = parsed?.error?.details;
    if (Array.isArray(details)) {
      for (const detail of details) {
        if (typeof detail?.retryDelay === "string") {
          const seconds = parseFloat(detail.retryDelay);
          if (Number.isFinite(seconds) && seconds > 0) {
            return Math.min(Math.ceil(seconds * 1000) + 1500, 65000);
          }
        }
      }
    }
  } catch {
    // Ignore parse errors and fall back to exponential backoff
  }

  return fallbackMs;
}

function createAssistantProvider(options = {}) {
  const apiKey = options.apiKey || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error("GEMINI_API_KEY is required for Cipher and AI post summaries.");
    err.status = 503;
    throw err;
  }

  const model = options.model || process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const timeoutMs = options.timeoutMs || 60000;
  const maxRetries = options.maxRetries ?? 2;
  const endpointUrl = resolveEndpointUrl(options.baseUrl, model);

  async function callGemini(payload) {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      let retryWaitMs = null;

      try {
        const response = await fetch(endpointUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          signal: controller.signal,
          body: JSON.stringify(payload),
        });

        if ((response.status === 429 || response.status === 503) && attempt < maxRetries) {
          const errorBody = await response.text();
          retryWaitMs = parseRetryDelayMs(errorBody, attempt);
        } else if (!response.ok) {
          const errorBody = await response.text();
          const err = new Error(`Gemini assistant request failed (${response.status}): ${errorBody}`);
          err.status = 502;
          throw err;
        } else {
          const data = await response.json();
          const parts = data.candidates?.[0]?.content?.parts || [];
          const text = parts
            .filter((part) => typeof part.text === "string")
            .map((part) => part.text)
            .join("")
            .trim();

          if (!text) {
            const err = new Error("Empty response received from Gemini.");
            err.status = 502;
            throw err;
          }

          return {
            text,
            model: data.modelVersion || model,
          };
        }
      } catch (error) {
        if (error.name === "AbortError") {
          const err = new Error(`Gemini request timed out after ${timeoutMs}ms.`);
          err.status = 504;
          throw err;
        }
        throw error;
      } finally {
        clearTimeout(timeout);
      }

      if (retryWaitMs !== null) {
        await sleep(retryWaitMs);
      }
    }
  }

  async function chatWithCipher({ messages, context = {} }) {
    const systemPrompt = buildCipherSystemPrompt(context);
    const contents = messages.map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }],
    }));

    const { text, model: usedModel } = await callGemini({
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      contents,
      generationConfig: {
        temperature: 0.3,
        topP: 0.85,
        topK: 20,
        maxOutputTokens: 512,
      },
    });

    return {
      reply: text,
      model: usedModel,
    };
  }

  async function summarizePost({ post, comments = [] }) {
    const userPrompt = buildSummarizerUserPrompt({ post, comments });
    const { text, model: usedModel } = await callGemini({
      systemInstruction: {
        parts: [{ text: SUMMARIZER_SYSTEM_PROMPT }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: userPrompt }],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        topP: 0.8,
        topK: 20,
        maxOutputTokens: 220,
        responseMimeType: "application/json",
        responseSchema: SUMMARIZER_RESPONSE_SCHEMA,
      },
    });

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      const err = new Error("Invalid JSON returned by post summarizer.");
      err.status = 502;
      throw err;
    }

    return {
      summary: parsed,
      model: usedModel,
    };
  }

  return {
    chatWithCipher,
    summarizePost,
  };
}

module.exports = {
  createAssistantProvider,
};
