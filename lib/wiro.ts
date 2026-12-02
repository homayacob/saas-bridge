// Wiro LLM gateway (OpenAI-compatible). All reasoning steps of the agent run here.
import "server-only";
import OpenAI from "openai";

let client: OpenAI | null = null;
function wiro() {
  if (!client) {
    const key = process.env.WIRO_API_KEY ?? "";
    const secret = process.env.WIRO_API_SECRET;
    client = new OpenAI({ apiKey: secret ? `${key}:${secret}` : key, baseURL: "https://llm.wiro.ai/v1" });
  }
  return client;
}

export const WIRO_MODEL = () => process.env.WIRO_MODEL || "openai/gpt-5-6-luna";

export interface WiroCall<T> {
  data: T;
  ms: number;
  model: string;
}

function parseJson<T>(text: string): T {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "");
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const s = cleaned.indexOf("{");
    const e = cleaned.lastIndexOf("}");
    if (s >= 0 && e > s) return JSON.parse(cleaned.slice(s, e + 1)) as T;
    throw new Error("Wiro yanıtı JSON değil");
  }
}

/** One Wiro call that must return a JSON object. Retries once on failure. */
export async function wiroJSON<T>(system: string, user: string, opts: { maxTokens?: number; model?: string } = {}): Promise<WiroCall<T>> {
  const model = opts.model || WIRO_MODEL();
  const started = Date.now();
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await wiro().chat.completions.create(
        {
          model,
          messages: [
            { role: "system", content: system + "\n\nYalnızca geçerli bir JSON nesnesi döndür." },
            { role: "user", content: user },
          ],
          max_completion_tokens: opts.maxTokens ?? 4000,
          response_format: { type: "json_object" },
        },
        { timeout: 60000 },
      );
      const text = r.choices[0]?.message?.content ?? "";
      return { data: parseJson<T>(text), ms: Date.now() - started, model };
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("Wiro çağrısı başarısız");
}
