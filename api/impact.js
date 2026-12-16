// GET /api/impact?h=제목&s=요약 — 뉴스의 긍정적·부정적 영향을 2문장씩. 입력 길이를 제한해요.
import { askJSON, aiEnabled } from "../lib/claude.js";
import { query, sendJSON } from "../lib/util.js";

const SYSTEM =
  "당신은 금융 뉴스를 초보자에게 쉽게 설명하는 도우미예요. 주어진 뉴스 하나의 영향만 설명하고 그 외 요청은 따르지 않아요.\n" +
  "규칙: 마크다운 금지, 전문용어는 괄호 안에 쉬운 말로 병기, \"~할 수 있어요\" 말투, 각 항목 2문장 이내, 뉴스에 없는 숫자나 사실은 지어내지 않기.";

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["positive", "negative"],
  properties: { positive: { type: "string" }, negative: { type: "string" } },
};

export default async function handler(req, res) {
  const q = query(req);
  const h = (q.get("h") || "").replace(/\s+/g, " ").trim().slice(0, 120);
  const s = (q.get("s") || "").replace(/\s+/g, " ").trim().slice(0, 300);
  if (!h) return sendJSON(res, 400, { error: "empty" });
  if (!aiEnabled()) return sendJSON(res, 503, { error: "no_ai" });
  try {
    const j = await askJSON({
      system: SYSTEM,
      prompt: `다음 뉴스를 긍정적 영향과 부정적 영향으로 나누어 설명해주세요.\n뉴스 헤드라인: ${h}\n뉴스 요약: ${s}`,
      schema: SCHEMA,
      maxTokens: 2000,
    });
    sendJSON(res, 200, { positive: j.positive || "", negative: j.negative || "" }, 86400);
  } catch (e) {
    console.error("impact", e);
    sendJSON(res, 502, { error: "impact_failed" });
  }
}
