const GEMINI_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    topics: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: {
            type: "STRING"
          },
          confidence: {
            type: "NUMBER"
          }
        },
        required: ["name", "confidence"]
      }
    }
  },
  required: ["topics"]
};

function resolveEndpointUrl(baseUrlOption, model) {
  const customBase = baseUrlOption || process.env.GEMINI_BASE_URL;
  const encodedModel = encodeURIComponent(model);

  if (customBase) {
    return `${customBase.replace(/\/$/, "")}/${encodedModel}:generateContent`;
  }

  return `https://generativelanguage.googleapis.com/v1beta/models/${encodedModel}:generateContent`;
}

function buildGeminiPayload(messages) {
  const systemTexts = [];
  const contents = [];

  for (const msg of messages) {
    if (msg.role === "system") {
      systemTexts.push(msg.content);
    } else {
      contents.push({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }]
      });
    }
  }

  const payload = {
    contents,
    generationConfig: {
      temperature: 0.2,
      topP: 0.8,
      topK: 20,
      maxOutputTokens: 384,
      responseMimeType: "application/json",
      responseSchema: GEMINI_RESPONSE_SCHEMA
    }
  };

  if (systemTexts.length > 0) {
    payload.systemInstruction = {
      parts: [{ text: systemTexts.join("\n\n") }]
    };
  }

  return payload;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function parseRetryDelayMs(errorBody, attempt) {
  const fallbackMs = 1000 * (2 ** attempt);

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
    // Ignore JSON parse errors and fall back to exponential backoff
  }

  return fallbackMs;
}

function createGeminiProvider(options = {}) {
  const apiKey = options.apiKey || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is required when using the Gemini provider.");
  }

  const model = options.model || process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const timeoutMs = options.timeoutMs || 60000;
  const maxRetries = options.maxRetries ?? 2;
  const endpointUrl = resolveEndpointUrl(options.baseUrl, model);

  async function classify(messages) {
    const startTime = Date.now();
    const payload = buildGeminiPayload(messages);

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      let retryWaitMs = null;

      try {
        const response = await fetch(endpointUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey
          },
          signal: controller.signal,
          body: JSON.stringify(payload)
        });

        if ((response.status === 429 || response.status === 503) && attempt < maxRetries) {
          const errorBody = await response.text();
          retryWaitMs = parseRetryDelayMs(errorBody, attempt);
        } else if (!response.ok) {
          const errorBody = await response.text();
          throw new Error(`Gemini request failed (${response.status}): ${errorBody}`);
        } else {
          const data = await response.json();
          const parts = data.candidates?.[0]?.content?.parts || [];
          const content = parts
            .filter(part => typeof part.text === "string")
            .map(part => part.text)
            .join("");

          if (!content) {
            throw new Error("Invalid or empty response received from Gemini.");
          }

          return {
            content,
            metrics: {
              model: data.modelVersion || model,
              promptTokens: data.usageMetadata?.promptTokenCount ?? null,
              generatedTokens: data.usageMetadata?.candidatesTokenCount ?? null,
              totalDurationMs: Date.now() - startTime,
              generationDurationMs: null
            }
          };
        }
      } catch (error) {
        if (error.name === "AbortError") {
          throw new Error(`Gemini request timed out after ${timeoutMs}ms.`);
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

  return { classify };
}

module.exports = {
  createGeminiProvider
};
