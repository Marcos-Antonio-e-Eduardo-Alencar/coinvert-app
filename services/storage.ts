import AsyncStorage from "@react-native-async-storage/async-storage";
import { DEFAULT_FAVORITES } from "@/constants/currencies";

export const STORAGE_KEYS = {
  preferences: "@conv/preferences",
  history: "@conv/history",
  themeMode: "@conv/themeMode",
  lastFrom: "@conv/lastFrom",
  lastTo: "@conv/lastTo",
  lastAmount: "@conv/lastAmount",
  marketCache: "@conv/marketCache",
};

export type ThemeMode = "system" | "light" | "dark";

export type UserPreferences = {
  country: string;
  primaryCurrency: string;
  favoriteCurrencies: string[];
};

export type ConversionHistoryItem = {
  id: string;
  origem: string;
  destino: string;
  valor: number;
  resultado: number;
  taxa?: number;
  data: string;
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  country: "Brasil",
  primaryCurrency: "BRL",
  favoriteCurrencies: DEFAULT_FAVORITES,
};

export async function loadPreferences(): Promise<UserPreferences> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.preferences);
  if (!raw) return DEFAULT_PREFERENCES;

  try {
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export async function savePreferences(preferences: UserPreferences) {
  await AsyncStorage.setItem(STORAGE_KEYS.preferences, JSON.stringify(preferences));
}

export async function loadHistory(): Promise<ConversionHistoryItem[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.history);
  if (!raw) return [];

  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export async function saveHistory(history: ConversionHistoryItem[]) {
  await AsyncStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history.slice(0, 80)));
}

export async function clearHistory() {
  await AsyncStorage.removeItem(STORAGE_KEYS.history);
}

export async function addHistoryItem(item: ConversionHistoryItem) {
  const current = await loadHistory();
  const next = [item, ...current].slice(0, 80);
  await saveHistory(next);
  return next;
}

export const rateCacheKey = (base: string, quote: string) => `@conv/rate:${base}>${quote}`;
