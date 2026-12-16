// Claude API 호출을 한곳에 모아둔 모듈. 키는 Vercel 환경변수 ANTHROPIC_API_KEY 에서 SDK가 직접 읽어요.
import Anthropic from "@anthropic-ai/sdk";

export const MODEL = process.env.NUDGE_MODEL || "claude-haiku-5-5";

// 서버 측 refusal fallback 을 지원하는 모델들 (Haiku 는 지원 안 함)
const FALLBACK_MODELS = new Set([
  "claude-opus-5-5",
  "claude-opus-5",
  "claude-sonnet-5-5",
  "claude-fable-5-2",
  "claude-fable-5-1",
]);

/** API 키가 없으면 false → 각 API 가 AI 없이 무료 모드로 동작해요. */
export function aiEnabled() {
  return !!(process.env.ANTHROPIC_API_KEY || globalThis.__nudgeMockClaude);
}

let client = null;
function getClient() {
  if (!client) client = new Anthropic();
  return client;
}

async function create(params) {
  // Haiku 5.5 는 effort low 에서 thinking 을 끌 수 있어요 → 숨은 생각 토큰이 안 나가요
  if (params.model === "claude-haiku-5-5") params = { ...params, thinking: { type: "disabled" } };
  // 로컬 테스트용 가짜 응답 (dev.mjs 에서만 주입)
  if (globalThis.__nudgeMockClaude) return globalThis.__nudgeMockClaude(params);
  const c = getClient();
  if (FALLBACK_MODELS.has(params.model)) {
    return c.beta.messages.create({
      ...params,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });
  }
  return c.messages.create(params);
}

function textOf(res) {
  if (res.stop_reason === "refusal") {
    const err = new Error("refused");
    err.code = "refusal";
    throw err;
  }
  return res.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
}

/** 스키마에 맞는 JSON 을 돌려받아요 (structured outputs). */
export async function askJSON({ system, prompt, schema, maxTokens = 8000, effort = "low" }) {
  const res = await create({
    model: MODEL,
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user", content: prompt }],
    output_config: { effort, format: { type: "json_schema", schema } },
  });
  return JSON.parse(textOf(res));
}

/** 일반 텍스트 응답. tools 에 web_search 같은 서버 도구를 넘길 수 있어요. */
export async function askText({ system, prompt, maxTokens = 2000, effort = "low", tools }) {
  const params = {
    model: MODEL,
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user", content: prompt }],
    output_config: { effort },
  };
  if (tools) params.tools = tools;
  return textOf(await create(params));
}
