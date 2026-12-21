const {
  SYSTEM_PROMPT,
  buildUserPrompt,
} = require("../prompts/reportEvaluation.prompt");

const REPORT_EVALUATION_SCHEMA = {
  type: "OBJECT",
  properties: {
    finding: {
      type: "STRING",
    },
    regulation_findings: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          regulation_id: {
            type: "INTEGER",
          },
          version: {
            type: "INTEGER",
          },
          matched: {
            type: "BOOLEAN",
          },
          severity: {
            type: "STRING",
          },
        },
        required: ["regulation_id", "version", "matched", "severity"],
      },
    },
    evidence: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          field: {
            type: "STRING",
          },
          excerpt: {
            type: "STRING",
          },
        },
        required: ["field", "excerpt"],
      },
    },
    explanation: {
      type: "STRING",
    },
    confidence: {
      type: "NUMBER",
    },
  },
  required: ["finding", "regulation_findings", "evidence", "explanation", "confidence"],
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
    // Ignore JSON parse errors and fall back to exponential backoff
  }

  return fallbackMs;
}

function createReportEvaluationProvider(options = {}) {
  const apiKey = options.apiKey || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error("GEMINI_API_KEY is required to run AI report evaluation.");
    err.status = 503;
    throw err;
  }

  const model = options.model || process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const timeoutMs = options.timeoutMs || 60000;
  const maxRetries = options.maxRetries ?? 2;
  const endpointUrl = resolveEndpointUrl(options.baseUrl, model);

  async function evaluate({ report, activeRegulations = [] }) {
    const userPrompt = buildUserPrompt({ report, activeRegulations });
    const payload = {
      systemInstruction: {
        parts: [{ text: SYSTEM_PROMPT }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: userPrompt }],
        },
      ],
      generationConfig: {
        temperature: 0.0,
        topP: 0.8,
        topK: 20,
        maxOutputTokens: 512,
        responseMimeType: "application/json",
        responseSchema: REPORT_EVALUATION_SCHEMA,
      },
    };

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
          const err = new Error(`Gemini evaluation failed (${response.status}): ${errorBody}`);
          err.status = 502;
          throw err;
        } else {
          const data = await response.json();
          const parts = data.candidates?.[0]?.content?.parts || [];
          const content = parts
            .filter((part) => typeof part.text === "string")
            .map((part) => part.text)
            .join("");

          if (!content) {
            const err = new Error("Empty evaluation response received from Gemini.");
            err.status = 502;
            throw err;
          }

          let parsed;
          try {
            parsed = JSON.parse(content);
          } catch {
            const err = new Error("Invalid JSON returned by Gemini report evaluator.");
            err.status = 502;
            throw err;
          }

          return {
            evaluation: parsed,
            modelName: data.modelVersion || model,
          };
        }
      } catch (error) {
        if (error.name === "AbortError") {
          const err = new Error(`Gemini evaluation timed out after ${timeoutMs}ms.`);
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

  return { evaluate };
}

module.exports = {
  createReportEvaluationProvider,
};
