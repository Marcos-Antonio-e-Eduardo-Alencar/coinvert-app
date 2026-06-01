import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { LinearGradient } from "expo-linear-gradient";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { ThemeToggle } from "@/components/finance/ThemeToggle";
import { getCurrencyMeta } from "@/constants/currencies";
import { useAppTheme } from "@/hooks/useAppTheme";
import { loadHistory, saveHistory } from "@/services/storage";

const fmt = (value, currency) =>
  new Intl.NumberFormat("pt-BR", {
    style: currency ? "currency" : "decimal",
    currency: currency || "BRL",
    maximumFractionDigits: 4,
  }).format(Number(value) || 0);

export default function Explore() {
  const { C, isDark, toggleTheme } = useAppTheme();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setItems(await loadHistory());
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const clearAll = () => {
    Alert.alert("Limpar histórico", "Deseja remover todas as conversões?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Limpar",
        style: "destructive",
        onPress: async () => {
          await saveHistory([]);
          load();
        },
      },
    ]);
  };

  const copyItem = async (item) => {
    const line = `${fmt(item.valor, item.origem)} ${item.origem} = ${fmt(item.resultado, item.destino)} ${item.destino}`;
    await Clipboard.setStringAsync(line);
    Alert.alert("Copiado", line);
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: C.bg }]}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={items.length ? styles.list : styles.emptyList}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.green} />}
        ListHeaderComponent={
          <LinearGradient colors={[C.gradA, C.gradB, C.gradC]} style={styles.hero}>
            <View style={styles.headerRow}>
              <View>
                <Text style={[styles.kicker, { color: C.muted }]}>Registro local</Text>
                <Text style={[styles.title, { color: C.title }]}>Histórico</Text>
              </View>
              <View style={styles.headerActions}>
                <ThemeToggle isDark={isDark} onPress={toggleTheme} C={C} compact />
                {items.length > 0 && (
                  <TouchableOpacity onPress={clearAll} style={[styles.clearBtn, { backgroundColor: C.red }]}>
                    <Ionicons name="trash-outline" size={18} color="#fff" />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </LinearGradient>
        }
        ListEmptyComponent={
          <View style={styles.center}>
            {loading ? (
              <>
                <ActivityIndicator color={C.green} />
                <Text style={[styles.muted, { color: C.muted }]}>Carregando...</Text>
              </>
            ) : (
              <>
                <Ionicons name="receipt-outline" color={C.muted} size={34} />
                <Text style={[styles.muted, { color: C.muted }]}>Sem conversões registradas.</Text>
              </>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const from = getCurrencyMeta(item.origem);
          const to = getCurrencyMeta(item.destino);
          return (
            <TouchableOpacity onLongPress={() => copyItem(item)} style={[styles.row, { backgroundColor: C.surface, borderColor: C.border }]}>
              <View style={styles.route}>
                <Text style={styles.flag}>{from.flag}</Text>
                <View style={styles.flex}>
                  <Text style={[styles.main, { color: C.title }]}>{fmt(item.valor, item.origem)} {item.origem}</Text>
                  <Text style={[styles.date, { color: C.muted }]}>{new Date(item.data).toLocaleString("pt-BR")}</Text>
                </View>
                <Ionicons name="arrow-forward" color={C.muted} size={18} />
                <Text style={styles.flag}>{to.flag}</Text>
              </View>
              <Text style={[styles.result, { color: C.green }]}>{fmt(item.resultado, item.destino)} {item.destino}</Text>
              {item.taxa && <Text style={[styles.date, { color: C.muted }]}>Taxa: {Number(item.taxa).toFixed(6)}</Text>}
            </TouchableOpacity>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  list: { padding: 16, paddingBottom: 28, gap: 12 },
  emptyList: { flexGrow: 1, padding: 16, gap: 12 },
  hero: { borderRadius: 20, padding: 20, marginBottom: 2 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  kicker: { fontSize: 12, fontWeight: "900", textTransform: "uppercase" },
  title: { fontSize: 28, fontWeight: "900", marginTop: 4 },
  clearBtn: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  center: { flex: 1, minHeight: 320, justifyContent: "center", alignItems: "center", gap: 8 },
  muted: { fontWeight: "700" },
  row: { borderWidth: 1, borderRadius: 18, padding: 15, gap: 9 },
  route: { flexDirection: "row", alignItems: "center", gap: 10 },
  flag: { fontSize: 25, width: 34, textAlign: "center" },
  flex: { flex: 1 },
  main: { fontSize: 16, fontWeight: "900" },
  result: { fontSize: 18, fontWeight: "900" },
  date: { fontSize: 12, fontWeight: "700" },
});
