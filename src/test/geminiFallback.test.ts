import { afterEach, describe, expect, it, vi } from "vitest";

import { getGeminiApiKeys, normalizeGeminiResponse } from "../../supabase/functions/potus-ai/gemini";

describe("gemini fallback helpers", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("prefers the primary Gemini key and avoids blank/duplicate values", () => {
    vi.stubEnv("GEMINI_API_KEY", "gemini-1");
    vi.stubEnv("GOOGLE_API_KEY", "legacy-key");
    vi.stubEnv("GEMINI_API_KEY_2", "gemini-1");
    vi.stubEnv("GEMINI_API_KEY_3", "gemini-3");
    vi.stubEnv("GEMINI_API_KEY_4", "");

    expect(getGeminiApiKeys()).toEqual(["gemini-1", "legacy-key", "gemini-3"]);
  });

  it("normalizes Gemini candidate text into the OpenAI-style chat contract", () => {
    expect(
      normalizeGeminiResponse({
        candidates: [{
          content: {
            parts: [{ text: "hello" }, { text: " world" }],
          },
        }],
      }),
    ).toEqual({
      choices: [{
        message: {
          role: "assistant",
          content: "hello world",
        },
      }],
    });

    expect(
      normalizeGeminiResponse({
        candidates: [{
          content: {
            parts: [{ text: '{"status":"ok"}' }],
          },
        }],
      }),
    ).toEqual({
      choices: [{
        message: {
          role: "assistant",
          content: '{"status":"ok"}',
        },
      }],
    });
  });
});
