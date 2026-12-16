// Google 뉴스 RSS 를 읽어 기사 후보 목록을 만들어요.
import { fetchText } from "./util.js";

const FEEDS = {
  kr: [
    ["코스피 OR 코스닥", "ko"],
    ["증시 특징주", "ko"],
    ["한국은행 OR 기준금리 OR 소비자물가", "ko"],
    ["원달러 환율", "ko"],
    ["수출 OR 무역수지 OR 경제성장률", "ko"],
  ],
  us: [
    ["뉴욕증시 OR 나스닥 OR S&P500", "ko"],
    ["엔비디아 OR 애플 OR 테슬라 OR 마이크로소프트 주가", "ko"],
    ["연준 OR 파월 OR 미국 물가", "ko"],
    ["달러 강세 OR 달러 약세 OR 달러인덱스", "ko"],
    ["stock market", "en"],
    ["Federal Reserve", "en"],
  ],
};

const SKIP = /코인|비트코인|이더리움|가상자산|암호화폐|리플|도지|crypto|bitcoin|ethereum/i;

function decode(s) {
  return String(s || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/&amp;/g, "&")
    .trim();
}
function tag(xml, name) {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return m ? decode(m[1]) : "";
}

function feedUrl(q, lang) {
  const base = "https://news.google.com/rss/search?q=" + encodeURIComponent(q + " when:1d");
  return lang === "en" ? base + "&hl=en-US&gl=US&ceid=US:en" : base + "&hl=ko&gl=KR&ceid=KR:ko";
}

function parse(xml) {
  const out = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const it = m[1];
    const source = tag(it, "source");
    let title = tag(it, "title");
    if (source && title.endsWith(" - " + source)) title = title.slice(0, -(source.length + 3));
    const link = tag(it, "link");
    const t = Date.parse(tag(it, "pubDate"));
    if (!title || !/^https:\/\//.test(link)) continue;
    out.push({ title, link, source, t: isNaN(t) ? 0 : t });
  }
  return out;
}

function bigrams(s) {
  const x = s.replace(/[\s\p{P}]/gu, "").toLowerCase();
  const set = new Set();
  for (let i = 0; i < x.length - 1; i++) set.add(x.slice(i, i + 2));
  return set;
}
function similar(a, b) {
  let inter = 0;
  for (const g of a) if (b.has(g)) inter++;
  return inter / Math.max(1, Math.min(a.size, b.size));
}

/** 시장(kr|us)의 최신 기사 후보를 최신순으로, 비슷한 제목은 하나만 남겨 돌려줘요. */
export async function candidates(m) {
  const lists = await Promise.allSettled(
    FEEDS[m].map(([q, lang]) => fetchText(feedUrl(q, lang), 8000).then(parse))
  );
  const all = lists.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  const dayAgo = Date.now() - 36 * 3600 * 1000;
  all.sort((a, b) => b.t - a.t);
  const kept = [];
  for (const it of all) {
    if (SKIP.test(it.title)) continue;
    if (it.t && it.t < dayAgo) continue;
    const g = bigrams(it.title);
    if (kept.some((k) => similar(k.g, g) > 0.6)) continue;
    kept.push({ ...it, g });
  }
  return kept.map(({ g, ...rest }) => rest);
}
