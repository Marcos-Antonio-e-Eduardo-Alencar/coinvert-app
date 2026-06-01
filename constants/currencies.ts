export type CurrencyMeta = {
  code: string;
  name: string;
  symbol: string;
  flag: string;
  country: string;
  countryCode: string;
  kind?: "fiat" | "crypto" | "index";
};

export const CURRENCY_META: Record<string, CurrencyMeta> = {
  BRL: { code: "BRL", name: "Real brasileiro", symbol: "R$", flag: "🇧🇷", country: "Brasil", countryCode: "BR" },
  USD: { code: "USD", name: "Dólar americano", symbol: "$", flag: "🇺🇸", country: "Estados Unidos", countryCode: "US" },
  EUR: { code: "EUR", name: "Euro", symbol: "€", flag: "🇪🇺", country: "Europa", countryCode: "EU" },
  GBP: { code: "GBP", name: "Libra esterlina", symbol: "£", flag: "🇬🇧", country: "Reino Unido", countryCode: "GB" },
  JPY: { code: "JPY", name: "Iene japonês", symbol: "¥", flag: "🇯🇵", country: "Japão", countryCode: "JP" },
  CAD: { code: "CAD", name: "Dólar canadense", symbol: "C$", flag: "🇨🇦", country: "Canadá", countryCode: "CA" },
  AUD: { code: "AUD", name: "Dólar australiano", symbol: "A$", flag: "🇦🇺", country: "Austrália", countryCode: "AU" },
  CHF: { code: "CHF", name: "Franco suíço", symbol: "CHF", flag: "🇨🇭", country: "Suíça", countryCode: "CH" },
  CNY: { code: "CNY", name: "Yuan chinês", symbol: "¥", flag: "🇨🇳", country: "China", countryCode: "CN" },
  ARS: { code: "ARS", name: "Peso argentino", symbol: "$", flag: "🇦🇷", country: "Argentina", countryCode: "AR" },
  MXN: { code: "MXN", name: "Peso mexicano", symbol: "$", flag: "🇲🇽", country: "México", countryCode: "MX" },
  CLP: { code: "CLP", name: "Peso chileno", symbol: "$", flag: "🇨🇱", country: "Chile", countryCode: "CL" },
  COP: { code: "COP", name: "Peso colombiano", symbol: "$", flag: "🇨🇴", country: "Colômbia", countryCode: "CO" },
  SEK: { code: "SEK", name: "Coroa sueca", symbol: "kr", flag: "🇸🇪", country: "Suécia", countryCode: "SE" },
  NOK: { code: "NOK", name: "Coroa norueguesa", symbol: "kr", flag: "🇳🇴", country: "Noruega", countryCode: "NO" },
  DKK: { code: "DKK", name: "Coroa dinamarquesa", symbol: "kr", flag: "🇩🇰", country: "Dinamarca", countryCode: "DK" },
  NZD: { code: "NZD", name: "Dólar neozelandês", symbol: "NZ$", flag: "🇳🇿", country: "Nova Zelândia", countryCode: "NZ" },
  BTC: { code: "BTC", name: "Bitcoin", symbol: "₿", flag: "₿", country: "Cripto", countryCode: "CR", kind: "crypto" },
  ETH: { code: "ETH", name: "Ethereum", symbol: "Ξ", flag: "◆", country: "Cripto", countryCode: "CR", kind: "crypto" },
  DXY: { code: "DXY", name: "Índice do dólar", symbol: "DXY", flag: "🇺🇸", country: "Mercado", countryCode: "US", kind: "index" },
};

export const COUNTRY_PRESETS = [
  { country: "Brasil", currency: "BRL", flag: "🇧🇷" },
  { country: "Estados Unidos", currency: "USD", flag: "🇺🇸" },
  { country: "Europa", currency: "EUR", flag: "🇪🇺" },
  { country: "Reino Unido", currency: "GBP", flag: "🇬🇧" },
  { country: "Japão", currency: "JPY", flag: "🇯🇵" },
  { country: "Canadá", currency: "CAD", flag: "🇨🇦" },
];

export const DEFAULT_FAVORITES = ["USD", "EUR", "GBP", "BTC", "ETH"];

export const DASHBOARD_PAIRS = [
  { base: "USD", quote: "BRL", label: "USD/BRL" },
  { base: "EUR", quote: "BRL", label: "EUR/BRL" },
  { base: "GBP", quote: "BRL", label: "GBP/BRL" },
  { base: "BTC", quote: "USD", label: "BTC/USD" },
  { base: "ETH", quote: "USD", label: "ETH/USD" },
];

export const PERIODS = [
  { key: "1D", days: 1 },
  { key: "7D", days: 7 },
  { key: "1M", days: 30 },
  { key: "1Y", days: 365 },
] as const;

export const getCurrencyMeta = (code: string): CurrencyMeta => {
  return CURRENCY_META[code] ?? {
    code,
    name: code,
    symbol: code,
    flag: "🏳️",
    country: "Internacional",
    countryCode: "UN",
  };
};
