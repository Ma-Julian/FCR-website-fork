// USD prices at the moments transfers started, from DefiLlama's free coins API (no key needed):
// for each token and timestamp, the price point nearest to it, at most 6 hours away (for the big
// tokens it is usually seconds to minutes). Anyone can fetch the same prices again:
// https://coins.llama.fi/batchHistorical?coins={"ethereum:0x…":[timestamps]}
const API = 'https://coins.llama.fi/batchHistorical'
const WIDTH = 6 * 3600
const BATCH = 250 // timestamps per request, which keeps the URL around 4 kB
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const iso = (t) => new Date(t * 1000).toISOString().replace('.000', '')

async function getJson(url) {
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(60_000) })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return await res.json()
    } catch (e) {
      if (i >= 5) throw new Error(`DefiLlama prices: ${e.message}`)
      await sleep(3000 * (i + 1))
    }
  }
}

// lookups: [{ coin, t }] with DefiLlama coin ids (e.g. "ethereum:0xa0b8…") and unix seconds.
// Returns a Map from `${coin}@${t}` to the USD price. Fails if any price is missing, so the
// integration keeps its last good numbers rather than counting a transfer as $0 for good.
export async function pricesAt(lookups) {
  const want = new Map()
  for (const { coin, t } of lookups) {
    if (!want.has(coin)) want.set(coin, new Set())
    want.get(coin).add(t)
  }
  const pairs = [...want].flatMap(([coin, ts]) => [...ts].sort((a, b) => a - b).map((t) => [coin, t]))
  const out = new Map()
  for (let i = 0; i < pairs.length; i += BATCH) {
    const query = {}
    for (const [coin, t] of pairs.slice(i, i + BATCH)) (query[coin] ||= []).push(t)
    const res = await getJson(`${API}?coins=${encodeURIComponent(JSON.stringify(query))}&searchWidth=6h`)
    for (const [coin, ts] of Object.entries(query)) {
      // The answer lists the points it found, not which request each answers (a request with no
      // point nearby is left out), so each timestamp takes the nearest point within the width.
      const points = (res.coins?.[coin]?.prices || []).filter((p) => p.price > 0)
      for (const t of ts) {
        let best = null
        for (const p of points) if (!best || Math.abs(p.timestamp - t) < Math.abs(best.timestamp - t)) best = p
        if (best && Math.abs(best.timestamp - t) <= WIDTH) out.set(`${coin}@${t}`, best.price)
      }
    }
  }
  const missing = pairs.filter(([coin, t]) => !out.has(`${coin}@${t}`))
  if (missing.length) throw new Error(`no DefiLlama price within 6 h for ${missing.length} transfer(s), e.g. ${missing[0][0]} at ${iso(missing[0][1])}`)
  return out
}
