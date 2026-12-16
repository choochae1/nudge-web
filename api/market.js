// GET /api/market — 시장 지표 9개. 숫자는 Yahoo Finance 실시세, 공포탐욕지수는 CNN.
import { sendJSON, memo, yahooQuotes, fmtPct, fetchText } from "../lib/util.js";

const SYMBOLS = {
  SPX: "^GSPC",
  IXIC: "^IXIC",
  KOSPI: "^KS11",
  USDKRW: "KRW=X",
  US10Y: "^TNX",
  BTC: "BTC-USD",
  WTI: "CL=F",
  GOLD: "GC=F",
};
const LABELS = ["극단적 공포", "공포", "중립", "탐욕", "극단적 탐욕"];
function fgLabel(v) {
  return v < 25 ? LABELS[0] : v < 45 ? LABELS[1] : v <= 55 ? LABELS[2] : v <= 75 ? LABELS[3] : LABELS[4];
}

async function fearGreed() {
  // 1) CNN 공개 데이터 먼저 시도
  try {
    const j = JSON.parse(await fetchText("https://production.dataviz.cnn.io/index/fearandgreed/graphdata", 6000));
    const v = j?.fear_and_greed?.score;
    const prev = j?.fear_and_greed?.previous_close;
    if (typeof v === "number") {
      return { value: Math.round(v), label: fgLabel(v), prev: typeof prev === "number" ? Math.round(prev) : null };
    }
  } catch (e) {
    /* 막히면 아래 웹검색으로 */
  }
  // CNN 이 막히면 비워둬요 (웹검색은 토큰이 많이 들어서 안 써요)
  return null;
}

async function build() {
  const [quotes, fg] = await Promise.all([
    yahooQuotes(Object.values(SYMBOLS)),
    fearGreed().catch((e) => {
      console.error("fg", e.message);
      return null;
    }),
  ]);
  const items = [];
  for (const [key, sym] of Object.entries(SYMBOLS)) {
    const q = quotes[sym];
    if (!q) continue;
    let change = fmtPct(q.pct);
    if (key === "US10Y" && q.pct != null) {
      // 금리는 %가 아니라 bp(0.01%p) 변화로 보여줘요
      const prev = q.price / (1 + q.pct / 100);
      const bp = (q.price - prev) * 100;
      change = (bp > 0 ? "+" : bp < 0 ? "-" : "") + Math.abs(bp).toFixed(1) + "bp";
    }
    items.push({ key, value: q.price, change });
  }
  if (!items.length && !fg) throw new Error("no market data");
  return { items, fg, fetchedAt: new Date().toISOString() };
}

export default async function handler(req, res) {
  try {
    const data = await memo("market", 4 * 60 * 1000, build);
    sendJSON(res, 200, data, 300);
  } catch (e) {
    console.error("market", e);
    sendJSON(res, 502, { error: "market_failed" });
  }
}
