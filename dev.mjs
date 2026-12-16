// 로컬 확인용 서버: public/ 파일을 주고 /api/* 는 api/*.js 핸들러로 넘겨요.
// ANTHROPIC_API_KEY 가 없으면 Claude 응답은 가짜(MOCK)로 대신해요. 배포에는 쓰이지 않아요.
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".png": "image/png", ".webmanifest": "application/manifest+json" };

if (!process.env.ANTHROPIC_API_KEY) {
  console.log("ANTHROPIC_API_KEY 없음 → Claude 응답을 가짜로 대신해요 (MOCK)");
  globalThis.__nudgeMockClaude = async (p) => {
    const prompt = p.messages[0].content;
    const text = (t) => ({ stop_reason: "end_turn", content: [{ type: "text", text: t }] });
    const schema = p.output_config?.format?.schema;
    if (schema?.properties?.news) {
      const ids = [...prompt.matchAll(/^\[(\d+)\] (.+?) \(/gm)].slice(0, 8);
      return text(JSON.stringify({ news: ids.map(([, id, title], i) => ({
        id: +id, category: ["주식", "경제", "환율"][i % 3], sentiment: ["호재", "악재", "중립"][i % 3],
        headline: "[MOCK] " + title.slice(0, 50), summary: "가짜 요약이에요. 실제 배포에서는 Claude가 쉽게 풀어 써요.",
        tickers: i % 2 ? [{ symbol: "005930.KS", name: "삼성전자" }] : [{ symbol: "NVDA", name: "엔비디아" }],
      })) }));
    }
    if (schema?.properties?.brief) return text(JSON.stringify({ brief: "[MOCK] 오늘 시장은 조용한 편이에요.", keywords: ["코스피", "환율", "반도체", "금리", "수출"] }));
    if (schema?.properties?.positive) return text(JSON.stringify({ positive: "[MOCK] 좋은 영향이 있을 수 있어요.", negative: "[MOCK] 나쁜 영향도 있을 수 있어요." }));
    if (p.tools) return text('{"value":42,"prev":40}');
    return text("[MOCK] 쉬운 설명이에요.\n쉽게 말하면 테스트예요.");
  };
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    try {
      if (url.pathname.startsWith("/api/")) {
        const name = url.pathname.slice(5).replace(/[^a-z]/g, "");
        const mod = await import(`./api/${name}.js`);
        return await mod.default(req, res);
      }
      const rel = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
      const file = path.join(here, "public", path.normalize(rel));
      if (!file.startsWith(path.join(here, "public"))) throw new Error("bad path");
      const body = await readFile(file);
      res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
      res.end(body);
    } catch (e) {
      res.writeHead(404);
      res.end("not found");
    }
  })
  .listen(PORT, () => console.log(`http://localhost:${PORT}`));
