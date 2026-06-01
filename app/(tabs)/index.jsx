import { Feather, Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";

import { LineChart } from "@/components/finance/LineChart";
import { ThemeToggle } from "@/components/finance/ThemeToggle";
import { CURRENCY_META, getCurrencyMeta, PERIODS } from "@/constants/currencies";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import { addHistoryItem, rateCacheKey, STORAGE_KEYS } from "@/services/storage";
import { fetchCurrencies, fetchHistory, fetchRate } from "@/services/market";

const fmtMoney = (value, currency) =>
  new Intl.NumberFormat("pt-BR", {
    style: CURRENCY_META[currency]?.kind === "crypto" ? "decimal" : "currency",
    currency: CURRENCY_META[currency]?.kind === "crypto" ? "BRL" : currency,
    minimumFractionDigits: currency === "JPY" ? 0 : 2,
    maximumFractionDigits: CURRENCY_META[currency]?.kind === "crypto" ? 6 : 2,
  }).format(Number(value) || 0);

const fmtRate = (value) =>
  new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 4, maximumFractionDigits: 6 }).format(Number(value) || 0);

const Skeleton = ({ C }) => (
  <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.border }]}>
    <View style={[styles.skeletonLine, { backgroundColor: C.input, width: "58%" }]} />
    <View style={[styles.skeletonLine, { backgroundColor: C.input, width: "82%" }]} />
    <View style={[styles.skeletonLine, { backgroundColor: C.input, width: "40%" }]} />
  </View>
);

export default function HomeScreen() {
  const { C, isDark, toggleTheme } = useAppTheme();
  const { preferences, refreshPreferences } = useUserPreferences();

  const [symbols, setSymbols] = useState({});
  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("BRL");
  const [amount, setAmount] = useState("1");
  const [rate, setRate] = useState(null);
  const [period, setPeriod] = useState("7D");
  const [series, setSeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [target, setTarget] = useState("from");
  const [query, setQuery] = useState("");
  const rotation = useSharedValue(0);
  const intervalRef = useRef(null);

  const allCodes = useMemo(() => {
    const apiCodes = Object.keys(symbols);
    return [...new Set([...preferences.favoriteCurrencies, preferences.primaryCurrency, ...apiCodes])].filter(Boolean);
  }, [symbols, preferences]);

  const orderedCodes = useMemo(() => {
    const fav = new Set(preferences.favoriteCurrencies);
    return [...allCodes].sort((a, b) => {
      const fa = fav.has(a) ? -1 : 0;
      const fb = fav.has(b) ? -1 : 0;
      return fa - fb || a.localeCompare(b);
    });
  }, [allCodes, preferences.favoriteCurrencies]);

  const selectedPeriod = PERIODS.find((item) => item.key === period) ?? PERIODS[1];
  const parsedAmount = Number(String(amount).replace(",", ".")) || 0;
  const converted = rate ? parsedAmount * rate : 0;
  const fromMeta = getCurrencyMeta(from);
  const toMeta = getCurrencyMeta(to);

  const swapStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const loadInitial = useCallback(async () => {
    setLoading(true);
    const [loadedPrefs, apiSymbols, savedFrom, savedTo, savedAmount] = await Promise.all([
      refreshPreferences(),
      fetchCurrencies().catch(() => ({})),
      AsyncStorage.getItem(STORAGE_KEYS.lastFrom),
      AsyncStorage.getItem(STORAGE_KEYS.lastTo),
      AsyncStorage.getItem(STORAGE_KEYS.lastAmount),
    ]);

    setSymbols(apiSymbols);
    setFrom(savedFrom || "USD");
    setTo(savedTo || loadedPrefs.primaryCurrency || "BRL");
    setAmount(savedAmount || "1");
    setLoading(false);
  }, [refreshPreferences]);

  const updateRate = useCallback(async () => {
    try {
      const cached = await AsyncStorage.getItem(rateCacheKey(from, to));
      if (cached) setRate(Number(cached));
      const nextRate = await fetchRate(from, to);
      setRate(nextRate);
      await AsyncStorage.multiSet([
        [STORAGE_KEYS.lastFrom, from],
        [STORAGE_KEYS.lastTo, to],
        [STORAGE_KEYS.lastAmount, amount],
      ]);
    } catch {
      setRate(null);
    }
  }, [from, to, amount]);

  const recordHistory = async () => {
    if (!rate || parsedAmount <= 0) return;
    await addHistoryItem({
      id: Date.now().toString(),
      origem: from,
      destino: to,
      valor: parsedAmount,
      resultado: Number(converted.toFixed(6)),
      taxa: rate,
      data: new Date().toISOString(),
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const updateSeries = useCallback(async () => {
    const points = await fetchHistory(from, to, selectedPeriod.days).catch(() => []);
    setSeries(points);
  }, [from, to, selectedPeriod.days]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    updateRate();
    updateSeries();
  }, [updateRate, updateSeries]);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      updateRate();
      updateSeries();
    }, 60000);
    return () => clearInterval(intervalRef.current);
  }, [updateRate, updateSeries]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([updateRate(), updateSeries(), refreshPreferences()]);
    setRefreshing(false);
  };

  const onSwap = () => {
    rotation.value = withSpring(rotation.value + 180);
    setFrom(to);
    setTo(from);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const copyConversion = async () => {
    const text = `${fmtMoney(parsedAmount, from)} ${from} = ${fmtMoney(converted, to)} ${to}`;
    await Clipboard.setStringAsync(text);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const filtered = orderedCodes.filter((code) => {
    const meta = getCurrencyMeta(code);
    const label = `${code} ${meta.name} ${symbols[code] ?? ""}`.toLowerCase();
    return label.includes(query.trim().toLowerCase());
  });

  if (loading) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: C.bg }]}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={C.green} />
          <Text style={[styles.muted, { color: C.muted }]}>Carregando mercado...</Text>
          <Skeleton C={C} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: C.bg }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.green} />}
      >
        <LinearGradient colors={[C.gradA, C.gradB, C.gradC]} style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.flex}>
              <Text style={[styles.eyebrow, { color: C.muted }]}>Conta internacional</Text>
              <Text style={[styles.title, { color: C.title }]}>Conversor premium</Text>
              <Text style={[styles.heroText, { color: C.text }]}>
                {preferences.country} · moeda principal {getCurrencyMeta(preferences.primaryCurrency).flag} {preferences.primaryCurrency}
              </Text>
            </View>
            <ThemeToggle isDark={isDark} onPress={toggleTheme} C={C} compact />
          </View>
        </LinearGradient>

        <View style={[styles.card, styles.glass, { backgroundColor: C.surface, borderColor: C.border }]}>
          <View style={styles.currencyRow}>
            <TouchableOpacity style={[styles.currencyBox, { backgroundColor: C.input }]} onPress={() => { setTarget("from"); setModalOpen(true); }}>
              <Text style={styles.flag}>{fromMeta.flag}</Text>
              <View style={styles.flex}>
                <Text style={[styles.code, { color: C.title }]}>{from}</Text>
                <Text style={[styles.meta, { color: C.muted }]}>{fromMeta.symbol} · {fromMeta.name}</Text>
              </View>
              <Feather name="chevron-down" color={C.muted} size={18} />
            </TouchableOpacity>

            <Animated.View style={swapStyle}>
              <TouchableOpacity style={[styles.swap, { backgroundColor: C.green }]} onPress={onSwap}>
                <Ionicons name="swap-vertical" color="#07130B" size={22} />
              </TouchableOpacity>
            </Animated.View>

            <TouchableOpacity style={[styles.currencyBox, { backgroundColor: C.input }]} onPress={() => { setTarget("to"); setModalOpen(true); }}>
              <Text style={styles.flag}>{toMeta.flag}</Text>
              <View style={styles.flex}>
                <Text style={[styles.code, { color: C.title }]}>{to}</Text>
                <Text style={[styles.meta, { color: C.muted }]}>{toMeta.symbol} · {toMeta.name}</Text>
              </View>
              <Feather name="chevron-down" color={C.muted} size={18} />
            </TouchableOpacity>
          </View>

          <TextInput
            style={[styles.amountInput, { backgroundColor: C.input, color: C.title, borderColor: C.border }]}
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholder="0,00"
            placeholderTextColor={C.muted}
            onSubmitEditing={updateRate}
          />

          <TouchableOpacity onLongPress={copyConversion} style={[styles.resultBox, { backgroundColor: C.input }]}>
            <Text style={[styles.muted, { color: C.muted }]}>Resultado</Text>
            <Text style={[styles.result, { color: C.title }]}>{fmtMoney(converted, to)} {to}</Text>
            <Text style={[styles.muted, { color: C.muted }]}>1 {from} = {rate ? fmtRate(rate) : "--"} {to}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.historyButton, { borderColor: C.border }]} onPress={recordHistory}>
            <Ionicons name="receipt-outline" color={C.green} size={18} />
            <Text style={[styles.historyButtonText, { color: C.text }]}>Salvar no histórico</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.border }]}>
          <View style={styles.sectionHead}>
            <Text style={[styles.sectionTitle, { color: C.title }]}>Histórico cambial</Text>
            <View style={styles.periods}>
              {PERIODS.map((item) => (
                <TouchableOpacity key={item.key} onPress={() => setPeriod(item.key)} style={[styles.period, { backgroundColor: period === item.key ? C.green : C.input }]}>
                  <Text style={{ color: period === item.key ? "#07130B" : C.text, fontWeight: "800" }}>{item.key}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {series.length >= 2 ? (
            <LineChart
              points={series}
              color={series[series.length - 1].y >= series[0].y ? C.green : C.red}
              muted={C.muted}
              grid={C.border}
            />
          ) : (
            <Skeleton C={C} />
          )}
        </View>

        <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.border }]}>
          <Text style={[styles.sectionTitle, { color: C.title }]}>Favoritas priorizadas</Text>
          <View style={styles.chips}>
            {preferences.favoriteCurrencies.map((code) => {
              const meta = getCurrencyMeta(code);
              return (
                <TouchableOpacity key={code} style={[styles.chip, { backgroundColor: C.input }]} onPress={() => setTo(code)}>
                  <Text style={{ color: C.text, fontWeight: "800" }}>{meta.flag} {code}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <Modal visible={modalOpen} animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <SafeAreaView style={[styles.root, { backgroundColor: C.bg }]}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setModalOpen(false)}>
              <Feather name="arrow-left" color={C.title} size={24} />
            </TouchableOpacity>
            <Text style={[styles.sectionTitle, { color: C.title }]}>Selecionar moeda</Text>
          </View>
          <View style={[styles.searchInput, { backgroundColor: C.input, borderColor: C.border }]}>
            <Feather name="search" color={C.muted} size={18} />
            <TextInput placeholder="Buscar por código ou nome" placeholderTextColor={C.muted} value={query} onChangeText={setQuery} style={{ color: C.title, flex: 1, paddingVertical: 10 }} autoFocus />
          </View>
          <FlatList
            data={filtered}
            keyExtractor={(item) => item}
            renderItem={({ item }) => {
              const meta = getCurrencyMeta(item);
              return (
                <TouchableOpacity
                  style={[styles.currencyListItem, { borderBottomColor: C.border }]}
                  onPress={() => {
                    if (target === "from") {
                      setFrom(item);
                    } else {
                      setTo(item);
                    }
                    setModalOpen(false);
                  }}
                >
                  <Text style={styles.flag}>{meta.flag}</Text>
                  <View style={styles.flex}>
                    <Text style={[styles.code, { color: C.title }]}>{item} · {meta.symbol}</Text>
                    <Text style={[styles.meta, { color: C.muted }]}>{meta.name}</Text>
                  </View>
                  {preferences.favoriteCurrencies.includes(item) && <Ionicons name="star" color={C.amber} size={18} />}
                </TouchableOpacity>
              );
            }}
          />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, paddingBottom: 28, gap: 14 },
  loadingWrap: { flex: 1, justifyContent: "center", padding: 18, gap: 12 },
  hero: { padding: 20, borderRadius: 20, overflow: "hidden" },
  heroTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  eyebrow: { fontSize: 12, fontWeight: "900", textTransform: "uppercase" },
  title: { fontSize: 28, fontWeight: "900", marginTop: 4 },
  heroText: { marginTop: 8, fontSize: 14, fontWeight: "700" },
  card: { borderWidth: 1, borderRadius: 20, padding: 16, gap: 14 },
  glass: { shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 20, shadowOffset: { width: 0, height: 12 }, elevation: 5 },
  currencyRow: { gap: 12 },
  currencyBox: { minHeight: 72, borderRadius: 16, padding: 14, flexDirection: "row", alignItems: "center", gap: 12 },
  flag: { fontSize: 28, width: 36, textAlign: "center" },
  flex: { flex: 1 },
  code: { fontSize: 17, fontWeight: "900" },
  meta: { fontSize: 12, marginTop: 2 },
  swap: { alignSelf: "center", width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  amountInput: { borderWidth: 1, borderRadius: 16, padding: 16, fontSize: 24, fontWeight: "900" },
  resultBox: { borderRadius: 16, padding: 16, gap: 4 },
  historyButton: { borderWidth: 1, borderRadius: 16, padding: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  historyButtonText: { fontWeight: "900" },
  muted: { fontSize: 13, fontWeight: "700" },
  result: { fontSize: 26, fontWeight: "900" },
  sectionHead: { gap: 12 },
  sectionTitle: { fontSize: 18, fontWeight: "900" },
  periods: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  period: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  chips: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  chip: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 999 },
  skeletonLine: { height: 16, borderRadius: 999 },
  modalHeader: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16 },
  searchInput: { marginHorizontal: 16, marginBottom: 8, borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 8 },
  currencyListItem: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1 },
});
