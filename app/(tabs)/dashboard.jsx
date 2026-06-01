import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { MiniTrendChart } from "@/components/finance/MiniTrendChart";
import { ThemeToggle } from "@/components/finance/ThemeToggle";
import { getCurrencyMeta, PERIODS } from "@/constants/currencies";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import { fetchDollarIndex, fetchMarketCards, loadCachedMarketCards } from "@/services/market";

const fmtValue = (value, quote) =>
  new Intl.NumberFormat("pt-BR", {
    style: quote === "INDEX" ? "decimal" : "currency",
    currency: quote === "INDEX" ? "BRL" : quote,
    minimumFractionDigits: quote === "JPY" ? 0 : 2,
    maximumFractionDigits: quote === "USD" ? 2 : 4,
  }).format(Number(value) || 0);

function MarketCard({ item, C }) {
  const base = getCurrencyMeta(item.base);
  const quote = getCurrencyMeta(item.quote);
  const positive = item.change >= 0;
  const color = positive ? C.green : C.red;

  return (
    <View style={[styles.marketCard, { backgroundColor: C.surface, borderColor: C.border }]}>
      <View style={styles.cardTop}>
        <Text style={styles.flag}>{base.flag}</Text>
        <View style={styles.flex}>
          <Text style={[styles.symbol, { color: C.title }]}>{item.label}</Text>
          <Text style={[styles.meta, { color: C.muted }]}>{base.name} · {quote.symbol}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: `${color}22` }]}>
          <Ionicons name={positive ? "trending-up" : "trending-down"} color={color} size={14} />
          <Text style={{ color, fontWeight: "900" }}>{positive ? "+" : ""}{item.change}%</Text>
        </View>
      </View>
      <View style={styles.cardBody}>
        <View>
          <Text style={[styles.value, { color: C.title }]}>{fmtValue(item.value, item.quote)}</Text>
          <Text style={[styles.meta, { color: C.muted }]}>Atualizado em tempo real</Text>
        </View>
        <View style={styles.chartWrap}>
          <MiniTrendChart points={item.points} color={color} height={82} />
        </View>
      </View>
    </View>
  );
}

function SkeletonCard({ C }) {
  return (
    <View style={[styles.marketCard, { backgroundColor: C.surface, borderColor: C.border }]}>
      <View style={[styles.skeleton, { backgroundColor: C.input, width: "48%" }]} />
      <View style={[styles.skeleton, { backgroundColor: C.input, width: "74%" }]} />
      <View style={[styles.skeleton, { backgroundColor: C.input, width: "34%" }]} />
    </View>
  );
}

export default function Dashboard() {
  const { C, isDark, toggleTheme } = useAppTheme();
  const { preferences, refreshPreferences } = useUserPreferences();
  const [cards, setCards] = useState([]);
  const [dxy, setDxy] = useState(null);
  const [period, setPeriod] = useState("7D");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const selectedPeriod = PERIODS.find((item) => item.key === period) ?? PERIODS[1];

  const loadDashboard = useCallback(async (useCache = true) => {
    if (useCache) {
      const cached = await loadCachedMarketCards();
      if (cached.length) setCards(cached);
    }

    setLoading(true);
    try {
      const [market, dollarIndex] = await Promise.all([
        fetchMarketCards(selectedPeriod.days),
        fetchDollarIndex().catch(() => null),
        refreshPreferences(),
      ]);
      setCards(market);
      setDxy(dollarIndex);
    } finally {
      setLoading(false);
    }
  }, [refreshPreferences, selectedPeriod.days]);

  useEffect(() => {
    loadDashboard();
    const id = setInterval(() => loadDashboard(false), 60000);
    return () => clearInterval(id);
  }, [loadDashboard]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboard(false);
    setRefreshing(false);
  };

  const sorted = useMemo(() => {
    const favoriteSet = new Set(preferences.favoriteCurrencies);
    return [...cards].sort((a, b) => {
      const af = favoriteSet.has(a.base) ? -1 : 0;
      const bf = favoriteSet.has(b.base) ? -1 : 0;
      return af - bf || b.change - a.change;
    });
  }, [cards, preferences.favoriteCurrencies]);

  const rising = sorted.filter((item) => item.change >= 0);
  const falling = sorted.filter((item) => item.change < 0);
  const crypto = sorted.filter((item) => ["BTC", "ETH"].includes(item.base));

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: C.bg }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.green} />}
      >
        <LinearGradient colors={[C.gradA, C.gradB, C.gradC]} style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.flex}>
              <Text style={[styles.kicker, { color: C.muted }]}>Trading desk</Text>
              <Text style={[styles.title, { color: C.title }]}>Dashboard financeiro</Text>
              <Text style={[styles.description, { color: C.text }]}>
                {getCurrencyMeta(preferences.primaryCurrency).flag} {preferences.primaryCurrency} como referência · favoritos primeiro
              </Text>
            </View>
            <ThemeToggle isDark={isDark} onPress={toggleTheme} C={C} compact />
          </View>
          <View style={styles.periods}>
            {PERIODS.map((item) => (
              <TouchableOpacity key={item.key} onPress={() => setPeriod(item.key)} style={[styles.period, { backgroundColor: period === item.key ? C.green : "rgba(255,255,255,0.08)" }]}>
                <Text style={{ color: period === item.key ? "#07130B" : C.text, fontWeight: "900" }}>{item.key}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </LinearGradient>

        {loading && cards.length === 0 ? (
          <>
            <SkeletonCard C={C} />
            <SkeletonCard C={C} />
            <SkeletonCard C={C} />
          </>
        ) : (
          <>
            {dxy && <MarketCard item={dxy} C={C} />}

            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: C.title }]}>Moedas em alta</Text>
              <Feather name="arrow-up-right" color={C.green} size={18} />
            </View>
            {(rising.length ? rising : sorted.slice(0, 2)).map((item) => <MarketCard key={item.id} item={item} C={C} />)}

            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: C.title }]}>Moedas em queda</Text>
              <Feather name="arrow-down-right" color={C.red} size={18} />
            </View>
            {(falling.length ? falling : sorted.slice(-2)).map((item) => <MarketCard key={`${item.id}-fall`} item={item} C={C} />)}

            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: C.title }]}>Criptomoedas populares</Text>
              <Ionicons name="flash" color={C.amber} size={18} />
            </View>
            {crypto.map((item) => <MarketCard key={`${item.id}-crypto`} item={item} C={C} />)}
          </>
        )}

        <Text style={[styles.footer, { color: C.muted }]}>
          Dados com cache offline e atualização automática a cada 60s.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, paddingBottom: 28, gap: 14 },
  hero: { borderRadius: 20, padding: 20, gap: 8 },
  heroTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  kicker: { fontSize: 12, fontWeight: "900", textTransform: "uppercase" },
  title: { fontSize: 28, fontWeight: "900" },
  description: { fontSize: 14, fontWeight: "700" },
  periods: { flexDirection: "row", gap: 8, marginTop: 8, flexWrap: "wrap" },
  period: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  marketCard: { borderWidth: 1, borderRadius: 18, padding: 15, gap: 12, shadowColor: "#000", shadowOpacity: 0.14, shadowRadius: 16, shadowOffset: { width: 0, height: 10 }, elevation: 4 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  flag: { fontSize: 28, width: 36, textAlign: "center" },
  flex: { flex: 1 },
  symbol: { fontSize: 17, fontWeight: "900" },
  meta: { fontSize: 12, marginTop: 2 },
  badge: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 6, flexDirection: "row", alignItems: "center", gap: 4 },
  cardBody: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  value: { fontSize: 22, fontWeight: "900" },
  chartWrap: { width: 132, height: 82, overflow: "hidden" },
  sectionHeader: { marginTop: 8, flexDirection: "row", alignItems: "center", gap: 8 },
  sectionTitle: { fontSize: 18, fontWeight: "900" },
  skeleton: { height: 16, borderRadius: 999, marginVertical: 6 },
  footer: { textAlign: "center", fontSize: 12, fontWeight: "700", marginTop: 4 },
});
