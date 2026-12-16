// 공용 도우미: 쿼리 읽기, JSON 응답, 타임아웃 fetch, 짧은 메모리 캐시, Yahoo 시세

export function query(req) {
  return new URL(req.url, "http://localhost").searchParams;
}

export function sendJSON(res, status, body, cacheSeconds = 0) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (status === 200 && cacheSeconds > 0) {
    // Vercel CDN 이 cacheSeconds 동안 같은 응답을 나눠줘요 → Claude 호출이 몇 분에 한 번만 일어나요
    res.setHeader(
      "Cache-Control",
      `public, max-age=60, s-maxage=${cacheSeconds}, stale-while-revalidate=${cacheSeconds * 3}`
    );
  } else {
    res.setHeader("Cache-Control", "no-store");
  }
  res.end(JSON.stringify(body));
}

export async function fetchText(url, ms = 10000, headers = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, {
      signal: ctl.signal,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; NudgeNews/1.0)", ...headers },
    });
    if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`);
    return await r.text();
  } finally {
    clearTimeout(t);
  }
}

// 함수 인스턴스가 살아있는 동안만 유지되는 작은 캐시 (CDN 캐시를 보조)
const MEM = new Map();
export async function memo(key, ttlMs, fn) {
  const hit = MEM.get(key);
  if (hit && Date.now() - hit.t < ttlMs) return hit.p;
  const p = fn();
  MEM.set(key, { t: Date.now(), p });
  p.catch(() => MEM.delete(key));
  return p;
}

/** Yahoo Finance spark 로 심볼별 {price, pct} 를 가져와요. 실패한 심볼은 빠져요. */
export async function yahooQuotes(symbols) {
  const out = {};
  const uniq = [...new Set(symbols.filter(Boolean))];
  for (let i = 0; i < uniq.length; i += 20) {
    const chunk = uniq.slice(i, i + 20);
    const url =
      "https://query1.finance.yahoo.com/v7/finance/spark?range=5d&interval=1d&symbols=" +
      chunk.map(encodeURIComponent).join(",");
    try {
      const j = JSON.parse(await fetchText(url, 8000));
      for (const r of j?.spark?.result || []) {
        const resp = r?.response?.[0];
        const meta = resp?.meta;
        if (!meta || typeof meta.regularMarketPrice !== "number") continue;
        let pct = meta.regularMarketChangePercent;
        if (typeof pct !== "number") {
          const closes = (resp.indicators?.quote?.[0]?.close || []).filter((x) => typeof x === "number");
          const prev = closes.length >= 2 ? closes[closes.length - 2] : null;
          pct = prev ? ((meta.regularMarketPrice - prev) / prev) * 100 : null;
        }
        out[r.symbol] = { price: meta.regularMarketPrice, pct: typeof pct === "number" ? pct : null };
      }
    } catch (e) {
      console.error("yahoo", e.message);
    }
  }
  return out;
}

export function fmtPct(p) {
  if (typeof p !== "number" || !isFinite(p)) return "";
  return (p > 0 ? "+" : p < 0 ? "-" : "") + Math.abs(p).toFixed(2) + "%";
}
