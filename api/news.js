// GET /api/news?m=kr|us&page=0
// Google 뉴스 RSS 후보 → Claude 가 골라서 초보자 말투로 요약 → 관련 종목 등락률은 Yahoo 실시세로 채워요.
import { askJSON, aiEnabled } from "../lib/claude.js";
import { candidates } from "../lib/rss.js";
import { query, sendJSON, memo, yahooQuotes, fmtPct } from "../lib/util.js";

const CHUNK = 16; // Claude 한 번에 보여줄 후보 수
const PICK = 6; // 그중 고를 기사 수 (적을수록 토큰 절약)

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
    "- summary: 초보자가 이해하도록 쉬운 말 1문장 (60자 이내)\n" +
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
  const out = await askJSON({ system: SYSTEM, prompt: pickPrompt(m, items, offset), schema: PICK_SCHEMA, maxTokens: 2500 });
  return (out.news || []).filter((n) => Number.isInteger(n.id) && n.id >= offset && n.id < offset + items.length);
}

// ── 무료 모드: Claude 없이 RSS 제목만 규칙으로 분류해서 보여줘요 ──
const UP = /상승|급등|반등|최고|호조|강세|돌파|흑자|개선|순매수|rall(y|ies)|surge|jump|gain|record high/i;
const DOWN = /하락|급락|약세|우려|부진|적자|손실|폭락|순매도|경고|위기|fall|drop|slump|plunge|loss/i;
const FX = /환율|달러|원화|엔화|위안|외환|dollar/i;
const ECON = /금리|한국은행|한은|연준|파월|물가|CPI|고용|GDP|성장률|수출|무역|경기|재정|Fed/i;

const KW_POOL = ["코스피", "코스닥", "반도체", "삼성전자", "SK하이닉스", "금리", "기준금리", "환율", "달러", "수출", "물가", "외국인", "배당", "AI", "2차전지", "현대차", "부동산", "관세", "나스닥", "S&P500", "다우", "연준", "엔비디아", "애플", "테슬라", "국채", "유가", "고용", "실적", "IPO"];
function topKeywords(news) {
  const cnt = KW_POOL.map((k) => [k, news.filter((n) => (n.headline + " " + n.summary).includes(k)).length]);
  return cnt.filter(([, c]) => c > 0).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k]) => k);
}
async function freeBrief(m, news) {
  const q = await yahooQuotes(m === "kr" ? ["^KS11", "KRW=X"] : ["^GSPC", "^IXIC"]);
  const mv = (name, x, josa) => (x && x.pct != null ? `${name}${josa} ${Math.abs(x.pct).toFixed(2)}% ${x.pct >= 0 ? "올랐" : "내렸"}` : "");
  const parts = m === "kr"
    ? [mv("코스피", q["^KS11"], "는"), q["KRW=X"] ? `원달러 환율은 ${Math.round(q["KRW=X"].price).toLocaleString("ko-KR")}원이에요` : ""]
    : [mv("S&P500", q["^GSPC"], "은"), mv("나스닥", q["^IXIC"], "은")];
  const p = parts.filter(Boolean);
  let s1 = p.length === 2 ? (m === "kr" ? `${p[0]}고 ${p[1]}.` : `${p[0]}고 ${p[1]}어요.`) : p.length ? p[0] + (p[0].endsWith("요") ? "." : "어요.") : "";
  const good = news.filter((n) => n.sentiment === "호재").length, bad = news.filter((n) => n.sentiment === "악재").length;
  const mood = good > bad * 1.5 ? "좋은 소식이 더 많아요" : bad > good * 1.5 ? "걱정스러운 소식이 더 많아요" : "좋은 소식과 걱정이 섞여 있어요";
  return (s1 ? s1 + " " : "") + `뉴스 분위기는 호재 ${good}건, 악재 ${bad}건으로 ${mood}.`;
}

// 기사에 이름이 나오면 관련 종목으로 붙여요 (시세는 Yahoo 실시간)
const TICKER_MAP = [
  [/삼성전자/, "005930.KS", "삼성전자"], [/SK하이닉스|하이닉스/, "000660.KS", "SK하이닉스"], [/현대차|현대자동차/, "005380.KS", "현대차"],
  [/기아/, "000270.KS", "기아"], [/LG에너지솔루션|LG엔솔/, "373220.KS", "LG에너지솔루션"], [/네이버|NAVER/, "035420.KS", "NAVER"],
  [/카카오/, "035720.KS", "카카오"], [/셀트리온/, "068270.KS", "셀트리온"], [/삼성바이오/, "207940.KS", "삼성바이오로직스"],
  [/POSCO|포스코/, "005490.KS", "POSCO홀딩스"], [/한화에어로/, "012450.KS", "한화에어로스페이스"], [/KB금융/, "105560.KS", "KB금융"],
  [/엔비디아|NVIDIA/i, "NVDA", "엔비디아"], [/애플|Apple/, "AAPL", "애플"], [/테슬라|Tesla/, "TSLA", "테슬라"],
  [/마이크로소프트|MS\b/, "MSFT", "마이크로소프트"], [/아마존/, "AMZN", "아마존"], [/구글|알파벳/, "GOOGL", "알파벳"], [/메타/, "META", "메타"],
  [/코스피/, "^KS11", "코스피"], [/코스닥/, "^KQ11", "코스닥"], [/나스닥/, "^IXIC", "나스닥"], [/S&P|에스앤피/, "^GSPC", "S&P500"], [/다우/, "^DJI", "다우"],
  [/환율|달러|원화/, "KRW=X", "달러/원"],
];
async function freeTickers(news) {
  const want = news.map((n) => TICKER_MAP.filter(([re]) => re.test(n.headline + " " + n.summary)).slice(0, 2));
  const q = await yahooQuotes(want.flat().map(([, s]) => s));
  news.forEach((n, i) => {
    n.tickers = want[i].filter(([, s]) => q[s] && q[s].pct != null)
      .map(([, s, name]) => ({ symbol: DISPLAY[s] || s.replace(/\.(KS|KQ)$/, ""), name, change: fmtPct(q[s].pct) }));
  });
}

async function freeBuild(m, all, page) {
  const start = page === 0 ? 0 : CHUNK * (page + 1);
  const size = page === 0 ? CHUNK * 2 : CHUNK;
  const ko = all.filter((it) => /[가-힣]/.test(it.title)); // 번역이 없으니 한국어 기사만
  // 요약 문구(기사 첫 문장)가 있는 기사를 먼저, 각각 최신순으로
  const news = [...ko.filter((it) => it.desc), ...ko.filter((it) => !it.desc)]
    .slice(start, start + size)
    .map((it) => ({
      category: FX.test(it.title) ? "환율" : ECON.test(it.title) ? "경제" : "주식",
      market: MARKET_NAME[m],
      sentiment: DOWN.test(it.title) ? "악재" : UP.test(it.title) ? "호재" : "중립",
      headline: it.title,
      summary: it.desc || "",
      source: it.source,
      url: it.link,
      publishedAt: it.t ? new Date(it.t).toISOString() : null,
      tickers: [],
    }));
  await freeTickers(news).catch(() => {});
  const brief = page === 0 && news.length ? await freeBrief(m, news).catch(() => "") : "";
  return { news, brief, keywords: page === 0 ? topKeywords(news) : [], ai: false, fetchedAt: new Date().toISOString(), hasMore: all.length > start + size };
}

// ── AI 모드: 이미 요약한 기사는 다시 보내지 않아요 → 새로 올라온 기사만큼만 토큰이 들어요 ──
const DONE = new Map(); // 기사 링크 → 요약 결과 (Claude 가 뺀 기사는 null)
function remember(link, v) {
  DONE.set(link, v);
  if (DONE.size > 3000) DONE.delete(DONE.keys().next().value);
}

async function summarizeNew(m, items) {
  const fresh = items.filter((it) => !DONE.has(it.link));
  const jobs = [];
  for (let i = 0; i < fresh.length; i += CHUNK) {
    const part = fresh.slice(i, i + CHUNK);
    jobs.push(
      summarize(m, part, 0).then((picked) => {
        const byId = new Map(picked.map((n) => [n.id, n]));
        part.forEach((it, j) => remember(it.link, byId.get(j) || null));
      })
    );
  }
  const rs = await Promise.allSettled(jobs);
  const err = rs.find((r) => r.status === "rejected");
  if (err && !items.some((it) => DONE.get(it.link))) throw err.reason;
}

const briefMemo = (m, items) =>
  memo(`brief:${m}`, 30 * 60 * 1000, () =>
    askJSON({ system: SYSTEM, prompt: briefPrompt(m, items.slice(0, 15)), schema: BRIEF_SCHEMA, maxTokens: 400 })
  );

async function build(m, page) {
  const all = await candidates(m);
  if (!aiEnabled()) return freeBuild(m, all, page);
  const start = page === 0 ? 0 : CHUNK * (page + 1);
  const size = page === 0 ? CHUNK * 2 : CHUNK;
  const window = all.slice(start, start + size);
  const briefJob = page === 0 && all.length ? briefMemo(m, all).catch((e) => (console.error("brief", e.message), null)) : null;
  await summarizeNew(m, window);

  const rows = window.map((it) => [it, DONE.get(it.link)]).filter(([, n]) => n);
  const syms = rows.flatMap(([, n]) => n.tickers.map((t) => t.symbol.trim().toUpperCase()).filter((x) => SYM_OK.test(x)));
  const quotes = await yahooQuotes(syms); // 시세는 매번 새로 (무료)

  const news = rows.map(([src, n]) => {
    const tickers = [];
    for (const t of n.tickers) {
      const sym = t.symbol.trim().toUpperCase();
      const q = quotes[sym];
      if (!q || q.pct == null || tickers.length >= 2) continue;
      tickers.push({ symbol: DISPLAY[sym] || sym.replace(/\.(KS|KQ)$/, "").replace(/^\^/, ""), name: String(t.name).slice(0, 16), change: fmtPct(q.pct) });
    }
    return {
      category: n.category, market: MARKET_NAME[m], sentiment: n.sentiment, headline: n.headline, summary: n.summary,
      source: src.source, url: src.link, publishedAt: src.t ? new Date(src.t).toISOString() : null, tickers,
    };
  });
  news.sort((a, b) => (Date.parse(b.publishedAt || "") || 0) - (Date.parse(a.publishedAt || "") || 0));
  const b = briefJob ? await briefJob : null;
  return { news, brief: b?.brief || "", keywords: b?.keywords || [], fetchedAt: new Date().toISOString(), hasMore: all.length > start + size };
}

export default async function handler(req, res) {
  const q = query(req);
  const m = q.get("m") === "us" ? "us" : "kr";
  const page = Math.max(0, Math.min(6, parseInt(q.get("page") || "0", 10) || 0));
  try {
    // 5분마다 새 기사 확인 (AI 모드도 새 기사만 요약하니 토큰이 적게 들어요)
    const ttl = 5 * 60;
    const data = await memo(`news:${m}:${page}`, (ttl - 30) * 1000, () => build(m, page));
    sendJSON(res, 200, data, ttl);
  } catch (e) {
    console.error("news", e);
    sendJSON(res, 502, { error: "news_failed" });
  }
}
