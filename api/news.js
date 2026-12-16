// GET /api/news?m=kr|us&page=0
// Google 뉴스 RSS 후보 → Claude 가 골라서 초보자 말투로 요약 → 관련 종목 등락률은 Yahoo 실시세로 채워요.
import { askJSON, aiEnabled } from "../lib/claude.js";
import { candidates } from "../lib/rss.js";
import { query, sendJSON, memo, yahooQuotes, fmtPct } from "../lib/util.js";

const CHUNK = 16; // Claude 한 번에 보여줄 후보 수
const PICK = 8; // 그중 고를 기사 수

const ITEM_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["id", "category", "sentiment", "headline", "summary", "tickers"],
  properties: {
    id: { type: "integer" },
    category: { type: "string", enum: ["주식", "경제", "환율"] },
    sentiment: { type: "string", enum: ["호재", "악재", "중립"] },
    headline: { type: "string" },
    summary: { type: "string" },
    tickers: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["symbol", "name"],
        properties: { symbol: { type: "string" }, name: { type: "string" } },
      },
    },
  },
};
const PICK_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["news"],
  properties: { news: { type: "array", items: ITEM_SCHEMA } },
};
const BRIEF_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["brief", "keywords"],
  properties: {
    brief: { type: "string" },
    keywords: { type: "array", items: { type: "string" } },
  },
};

const SYSTEM =
  "당신은 20대 금융 초보자를 위한 뉴스 앱 'Nudge'의 편집자예요. 주어진 기사 제목 목록만 근거로 쓰고, 제목에 없는 숫자나 사실은 지어내지 않아요. 마크다운은 쓰지 않아요.";

const MARKET_NAME = { kr: "한국", us: "미국" };

function listText(items, offset) {
  return items
    .map((it, i) => {
      const when = it.t ? new Date(it.t).toISOString() : "";
      return `[${offset + i}] ${it.title} (${it.source || "?"}${when ? ", " + when : ""})`;
    })
    .join("\n");
}

function pickPrompt(m, items, offset) {
  const us = m === "us";
  return (
    `아래는 최근 ${MARKET_NAME[m]} 시장 관련 뉴스 기사 후보예요.\n${listText(items, offset)}\n\n` +
    `이 중에서 ${us ? "미국" : "한국"} 주식·경제·환율과 관련된 서로 다른 사건의 기사를 최대 ${PICK}개 골라주세요. ` +
    `같은 사건을 다룬 기사는 하나만 고르고, 광고성·코인 기사와 ${us ? "한국 국내" : "미국·해외 증시"} 기사는 빼세요.\n` +
    "각 기사마다:\n" +
    "- id: 후보 번호\n" +
    "- category: 주식 | 경제 | 환율\n" +
    "- sentiment: 일반 투자자 입장에서 호재 | 악재 | 중립\n" +
    "- headline: 한국어 제목 60자 이내 (영어 기사는 자연스럽게 번역)\n" +
    "- summary: 초보자가 이해하도록 쉬운 말 2문장. 어려운 용어는 괄호로 쉬운 말 병기\n" +
    "- tickers: 기사에 직접 나온 종목·지수·환율 최대 2개, Yahoo Finance 심볼로 (미국 주식 NVDA, 한국 유가증권 005930.KS, 코스닥 035720.KQ, 지수 ^KS11 ^KQ11 ^GSPC ^IXIC ^DJI, 원달러 KRW=X). 확실하지 않으면 빈 배열\n" +
    "최신 기사를 우선하세요."
  );
}

function briefPrompt(m, items) {
  return (
    `아래는 지금 ${MARKET_NAME[m]} 시장 뉴스 제목들이에요.\n${listText(items, 0)}\n\n` +
    "brief: 오늘 시장 분위기를 금융 초보자에게 말하듯 1~2문장, 100자 이내. 따옴표 없이.\n" +
    "keywords: 오늘의 핵심 키워드 5개 (각 2~8자, 코인 관련 제외)."
  );
}

const DISPLAY = { "^KS11": "KOSPI", "^KQ11": "KOSDAQ", "^GSPC": "S&P500", "^IXIC": "NASDAQ", "^DJI": "DOW", "KRW=X": "USD/KRW" };
const SYM_OK = /^[\^A-Z0-9.=\-]{1,15}$/;

async function summarize(m, items, offset) {
  if (!items.length) return [];
  const out = await askJSON({ system: SYSTEM, prompt: pickPrompt(m, items, offset), schema: PICK_SCHEMA, maxTokens: 6000 });
  return (out.news || []).filter((n) => Number.isInteger(n.id) && n.id >= offset && n.id < offset + items.length);
}

// ── 무료 모드: Claude 없이 RSS 제목만 규칙으로 분류해서 보여줘요 ──
const UP = /상승|급등|반등|최고|호조|강세|돌파|흑자|개선|순매수|rall(y|ies)|surge|jump|gain|record high/i;
const DOWN = /하락|급락|약세|우려|부진|적자|손실|폭락|순매도|경고|위기|fall|drop|slump|plunge|loss/i;
const FX = /환율|달러|원화|엔화|위안|외환|dollar/i;
const ECON = /금리|한국은행|한은|연준|파월|물가|CPI|고용|GDP|성장률|수출|무역|경기|재정|Fed/i;

function freeBuild(m, all, page) {
  const start = page === 0 ? 0 : CHUNK * (page + 1);
  const size = page === 0 ? CHUNK * 2 : CHUNK;
  const news = all
    .filter((it) => /[가-힣]/.test(it.title)) // 번역이 없으니 한국어 기사만
    .slice(start, start + size)
    .map((it) => ({
      category: FX.test(it.title) ? "환율" : ECON.test(it.title) ? "경제" : "주식",
      market: MARKET_NAME[m],
      sentiment: DOWN.test(it.title) ? "악재" : UP.test(it.title) ? "호재" : "중립",
      headline: it.title,
      summary: "",
      source: it.source,
      url: it.link,
      publishedAt: it.t ? new Date(it.t).toISOString() : null,
      tickers: [],
    }));
  return { news, brief: "", keywords: [], ai: false, fetchedAt: new Date().toISOString(), hasMore: all.length > start + size };
}

async function build(m, page) {
  const all = await candidates(m);
  if (!aiEnabled()) return freeBuild(m, all, page);
  let groups;
  if (page === 0) groups = [[0, all.slice(0, CHUNK)], [CHUNK, all.slice(CHUNK, CHUNK * 2)]];
  else {
    const start = CHUNK * (page + 1);
    groups = [[start, all.slice(start, start + CHUNK)]];
  }
  const jobs = groups.map(([off, its]) => summarize(m, its, off));
  const briefJob = page === 0 && all.length ? askJSON({ system: SYSTEM, prompt: briefPrompt(m, all.slice(0, 30)), schema: BRIEF_SCHEMA, maxTokens: 1500 }) : null;

  const picked = (await Promise.allSettled(jobs)).flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  if (!picked.length && groups.some(([, its]) => its.length)) {
    const firstErr = (await Promise.allSettled(jobs)).find((r) => r.status === "rejected");
    if (firstErr) throw firstErr.reason;
  }

  const syms = picked.flatMap((n) => n.tickers.map((t) => t.symbol.trim().toUpperCase()).filter((s) => SYM_OK.test(s)));
  const quotes = await yahooQuotes(syms);

  const seen = new Set();
  const news = [];
  for (const n of picked) {
    const src = all[n.id];
    if (!src || seen.has(src.link)) continue;
    seen.add(src.link);
    const tickers = [];
    for (const t of n.tickers) {
      const s = t.symbol.trim().toUpperCase();
      const q = quotes[s];
      if (!q || q.pct == null || tickers.length >= 2) continue;
      tickers.push({
        symbol: DISPLAY[s] || s.replace(/\.(KS|KQ)$/, "").replace(/^\^/, ""),
        name: String(t.name).slice(0, 16),
        change: fmtPct(q.pct),
      });
    }
    news.push({
      category: n.category,
      market: MARKET_NAME[m],
      sentiment: n.sentiment,
      headline: n.headline,
      summary: n.summary,
      source: src.source,
      url: src.link,
      publishedAt: src.t ? new Date(src.t).toISOString() : null,
      tickers,
    });
  }
  news.sort((a, b) => (Date.parse(b.publishedAt || "") || 0) - (Date.parse(a.publishedAt || "") || 0));

  let brief = "", keywords = [];
  if (briefJob) {
    try {
      const b = await briefJob;
      brief = b.brief || "";
      keywords = b.keywords || [];
    } catch (e) {
      console.error("brief", e.message);
    }
  }
  return { news, brief, keywords, fetchedAt: new Date().toISOString(), hasMore: all.length > CHUNK * (page + 2) };
}

export default async function handler(req, res) {
  const q = query(req);
  const m = q.get("m") === "us" ? "us" : "kr";
  const page = Math.max(0, Math.min(6, parseInt(q.get("page") || "0", 10) || 0));
  try {
    const data = await memo(`news:${m}:${page}`, 9 * 60 * 1000, () => build(m, page));
    sendJSON(res, 200, data, 600);
  } catch (e) {
    console.error("news", e);
    sendJSON(res, 502, { error: "news_failed" });
  }
}
