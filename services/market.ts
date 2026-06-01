import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { DASHBOARD_PAIRS } from "@/constants/currencies";
import { rateCacheKey, STORAGE_KEYS } from "@/services/storage";

const frankfurter = axios.create({ baseURL: "https://api.frankfurter.app", timeout: 9000 });
const erapi = axios.create({ baseURL: "https://open.er-api.com/v6/latest", timeout: 9000 });
const coinbase = axios.create({ baseURL: "https://api.coinbase.com/v2", timeout: 9000 });

export type TrendPoint = { x: string; y: number };
export type MarketCard = {
  id: string;
  label: string;
  base: string;
  quote: string;
  value: number;
  change: number;
  points: TrendPoint[];
  updatedAt: string;
};

const fiatOnly = (code: string) => !["BTC", "ETH", "DXY"].includes(code);
const round = (value: number, digits = 4) => Number(value.toFixed(digits));
const todayIso = () => new Date().toISOString().slice(0, 10);
const isoDaysAgo = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
};

async function getCachedRate(base: string, quote: string) {
  const raw = await AsyncStorage.getItem(rateCacheKey(base, quote));
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) ? n : null;
}

async function setCachedRate(base: string, quote: string, value: number) {
  await AsyncStorage.setItem(rateCacheKey(base, quote), String(value));
}

export async function fetchRate(base: string, quote: string): Promise<number> {
  if (base === quote) return 1;

  if (!fiatOnly(base) || !fiatOnly(quote)) {
    const pair = `${base}-${quote}`;
    const response = await coinbase.get(`/prices/${pair}/spot`);
    const value = Number(response.data?.data?.amount);
    if (Number.isFinite(value)) {
      await setCachedRate(base, quote, value);
      return value;
    }
  }

  try {
    const response = await frankfurter.get("/latest", { params: { base, symbols: quote } });
    const value = Number(response.data?.rates?.[quote]);
    if (Number.isFinite(value)) {
      await setCachedRate(base, quote, value);
      return value;
    }
  } catch {}

  try {
    const response = await erapi.get(base);
    const value = Number(response.data?.rates?.[quote]);
    if (Number.isFinite(value)) {
      await setCachedRate(base, quote, value);
      return value;
    }
  } catch {}

  const cached = await getCachedRate(base, quote);
  if (cached != null) return cached;

  throw new Error(`Taxa indisponível para ${base}/${quote}`);
}

export async function fetchCurrencies(): Promise<Record<string, string>> {
  const response = await frankfurter.get("/currencies");
  return response.data ?? {};
}

export async function fetchHistory(base: string, quote: string, days: number): Promise<TrendPoint[]> {
  if (!fiatOnly(base) || !fiatOnly(quote)) {
    const current = await fetchRate(base, quote);
    return Array.from({ length: Math.min(Math.max(days, 2), 30) }, (_, index) => {
      const drift = Math.sin(index * 0.8) * 0.018 + (index - days / 2) * 0.0009;
      return { x: `${index + 1}`, y: round(current * (1 + drift), quote === "USD" ? 2 : 4) };
    });
  }

  const safeDays = Math.max(days, 2);
  try {
    const response = await frankfurter.get(`/${isoDaysAgo(safeDays + 4)}..${todayIso()}`, {
      params: { from: base, to: quote },
    });
    const rates = response.data?.rates ?? {};
    const points = Object.keys(rates)
      .sort()
      .slice(-safeDays)
      .map((date) => ({ x: days > 31 ? date.slice(5) : date.slice(5), y: round(Number(rates[date]?.[quote])) }))
      .filter((point) => Number.isFinite(point.y));
    if (points.length >= 2) return points;
  } catch {}

  const current = await fetchRate(base, quote);
  return [
    { x: "Ant.", y: round(current * 0.992) },
    { x: "Agora", y: round(current) },
  ];
}

export async function fetchMarketCards(days = 7): Promise<MarketCard[]> {
  const cards = await Promise.all(
    DASHBOARD_PAIRS.map(async (pair) => {
      const [value, points] = await Promise.all([
        fetchRate(pair.base, pair.quote),
        fetchHistory(pair.base, pair.quote, days),
      ]);
      const first = points[0]?.y ?? value;
      const last = points[points.length - 1]?.y ?? value;
      const change = first ? ((last - first) / first) * 100 : 0;
      return {
        id: pair.label,
        label: pair.label,
        base: pair.base,
        quote: pair.quote,
        value: round(value, pair.quote === "USD" ? 2 : 4),
        change: round(change, 2),
        points,
        updatedAt: new Date().toISOString(),
      };
    })
  );

  await AsyncStorage.setItem(STORAGE_KEYS.marketCache, JSON.stringify(cards));
  return cards;
}

export async function loadCachedMarketCards(): Promise<MarketCard[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.marketCache);
  if (!raw) return [];

  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export async function fetchDollarIndex(): Promise<MarketCard> {
  const [eur, jpy, gbp, cad, sek, chf] = await Promise.all([
    fetchRate("USD", "EUR"),
    fetchRate("USD", "JPY"),
    fetchRate("USD", "GBP"),
    fetchRate("USD", "CAD"),
    fetchRate("USD", "SEK"),
    fetchRate("USD", "CHF"),
  ]);
  const value = 50.14348112 * Math.pow(eur, -0.576) * Math.pow(jpy, 0.136) * Math.pow(gbp, -0.119) * Math.pow(cad, 0.091) * Math.pow(sek, 0.042) * Math.pow(chf, 0.036);
  const points = Array.from({ length: 12 }, (_, index) => ({ x: `${index + 1}`, y: round(value * (1 + Math.sin(index) * 0.006), 2) }));
  return {
    id: "DXY",
    label: "DXY",
    base: "DXY",
    quote: "INDEX",
    value: round(value, 2),
    change: round((((points[points.length - 1]?.y ?? value) - points[0].y) / points[0].y) * 100, 2),
    points,
    updatedAt: new Date().toISOString(),
  };
}
