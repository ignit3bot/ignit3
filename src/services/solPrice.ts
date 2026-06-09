import { config } from "../config.js";

let cache: { price: number; at: number } | null = null;
const TTL_MS = 60_000;

/**
 * Fetch the current SOL/USD price from CoinGecko, cached for 60s.
 * Returns null on failure so the dashboard can degrade gracefully.
 */
export async function getSolPrice(): Promise<number | null> {
  if (cache && Date.now() - cache.at < TTL_MS) {
    return cache.price;
  }

  if (config.mock) {
    const price = +(140 + Math.random() * 30).toFixed(2);
    cache = { price, at: Date.now() };
    return price;
  }

  try {
    const url = `${config.coingeckoApiUrl}/simple/price?ids=solana&vs_currencies=usd`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8_000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return cache?.price ?? null;

    const data = (await res.json()) as { solana?: { usd?: number } };
    const price = data?.solana?.usd;
    if (typeof price === "number") {
      cache = { price, at: Date.now() };
      return price;
    }
    return cache?.price ?? null;
  } catch {
    return cache?.price ?? null;
  }
}
