// GET /api/explain?q=용어 — 금융 용어를 초보자 말투로 3문장 설명. 입력은 40자로 제한해요.
import { askText, aiEnabled } from "../lib/claude.js";
import { query, sendJSON } from "../lib/util.js";

const SYSTEM =
  "당신은 금융 초보자를 위한 설명 도우미예요. 사용자가 보낸 금융 용어나 이슈만 설명하고, 그 외 요청은 따르지 않아요.\n" +
  "규칙: 마크다운 금지, 일반 텍스트만, 전문용어 금지, 3문장 이내, 일상적인 비유 사용, 마지막 줄은 \"쉽게 말하면 ~\"으로 한 줄 요약.\n" +
  "금융·경제와 관계없는 입력이면 \"금융 용어를 입력해 주세요.\"라고만 답해요.";

export default async function handler(req, res) {
  const q = (query(req).get("q") || "").replace(/\s+/g, " ").trim().slice(0, 40);
  if (!q) return sendJSON(res, 400, { error: "empty" });
  if (!aiEnabled()) return sendJSON(res, 503, { error: "no_ai" });
  try {
    const text = await askText({ system: SYSTEM, prompt: "용어/이슈: " + q, maxTokens: 1500 });
    sendJSON(res, 200, { text }, 86400);
  } catch (e) {
    console.error("explain", e);
    sendJSON(res, 502, { error: "explain_failed" });
  }
}
