export function getGeminiApiKeys(): string[] {
  const runtime = globalThis as typeof globalThis & {
    Deno?: { env?: { get(name: string): string | undefined } };
    process?: { env?: Record<string, string | undefined> };
  };
  const env = runtime.Deno?.env ?? runtime.process?.env ?? {};
  const names = [
    "GEMINI_API_KEY",
    "GOOGLE_API_KEY",
    "GEMINI_API_KEY_2",
    "GEMINI_API_KEY_3",
    "GEMINI_API_KEY_4",
    "GEMINI_API_KEY_5",
    "GEMINI_API_KEY_6",
  ];

  const out: string[] = [];
  const seen = new Set<string>();

  for (const name of names) {
    const value = typeof env.get === "function" ? env.get(name) : env[name];
    const trimmed = typeof value === "string" ? value.trim() : "";
    if (trimmed && !seen.has(trimmed)) {
      out.push(trimmed);
      seen.add(trimmed);
    }
  }

  return out;
}

export function normalizeGeminiResponse(data: any): any {
  if (data?.choices?.[0]?.message) return data;

  const candidateText = Array.isArray(data?.candidates?.[0]?.content?.parts)
    ? data.candidates[0].content.parts.map((part: any) => part?.text ?? "").join("")
    : typeof data?.candidates?.[0]?.content === "string"
      ? data.candidates[0].content
      : "";

  const text = candidateText.trim();
  if (!text) return { choices: [{ message: { role: "assistant", content: "" } }] };

  try {
    const parsed = JSON.parse(text);
    if (typeof parsed === "object" && parsed !== null) {
      return { choices: [{ message: { role: "assistant", content: JSON.stringify(parsed) } }] };
    }
    if (typeof parsed === "string") {
      return { choices: [{ message: { role: "assistant", content: parsed } }] };
    }
  } catch {
    // fall through to plain text
  }

  return { choices: [{ message: { role: "assistant", content: text } }] };
}
