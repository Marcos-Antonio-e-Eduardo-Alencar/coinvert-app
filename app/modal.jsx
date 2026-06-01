import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Redirect, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { CoinvertLogo } from "@/components/finance/CoinvertLogo";
import { ThemeToggle } from "@/components/finance/ThemeToggle";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useAuth } from "@/hooks/useAuth";
import { STORAGE_KEYS } from "@/services/storage";

const LEGACY_KEYS = ["@conv/favorites:v1", "@conv/history:v1", "@conv/favorites"];

export default function ModalScreen() {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const { C, isDark, effectiveTheme, setThemeMode, toggleTheme } = useAppTheme();
  const { logout, user, initializing } = useAuth();

  if (!initializing && !user) {
    return <Redirect href="/auth" />;
  }

  const clearHistory = async () => {
    await AsyncStorage.setItem(STORAGE_KEYS.history, JSON.stringify([])).catch(() => {});
    Alert.alert("Pronto", "Histórico apagado.");
  };

  const clearPreferences = async () => {
    await AsyncStorage.removeItem(STORAGE_KEYS.preferences).catch(() => {});
    Alert.alert("Pronto", "Preferências apagadas.");
  };

  const resetAll = async () => {
    if (!confirming) {
      setConfirming(true);
      setTimeout(() => setConfirming(false), 4000);
      Alert.alert("Confirmação", "Toque novamente em Resetar tudo para confirmar.");
      return;
    }

    const keys = [...Object.values(STORAGE_KEYS), ...LEGACY_KEYS];
    await AsyncStorage.multiRemove(keys).catch(() => {});
    Alert.alert("Aplicativo reiniciado", "Preferências, cache e histórico foram limpos.");
    router.back();
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: C.bg }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: C.input }]}>
          <Ionicons name="close" size={22} color={C.title} />
        </TouchableOpacity>
        <CoinvertLogo C={C} />
        <View style={{ width: 44 }} />
      </View>

      <Text style={[styles.title, { color: C.title }]}>Ajustes</Text>

      <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.border }]}>
        <Text style={[styles.cardTitle, { color: C.title }]}>Tema</Text>
        <ThemeToggle isDark={isDark} onPress={toggleTheme} C={C} />
        <View style={styles.row}>
          <ThemeChip label="Claro" active={effectiveTheme === "light"} onPress={() => setThemeMode("light")} C={C} />
          <ThemeChip label="Escuro" active={effectiveTheme === "dark"} onPress={() => setThemeMode("dark")} C={C} />
        </View>
        <Text style={[styles.note, { color: C.muted }]}>A preferência é salva no aparelho.</Text>
      </View>

      <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.border }]}>
        <Text style={[styles.cardTitle, { color: C.title }]}>Dados</Text>
        {user?.email && <Text style={[styles.note, { color: C.muted }]}>Logado como {user.email}</Text>}
        <ActionRow icon="log-out-outline" text="Sair da conta" onPress={logout} C={C} />
        <ActionRow icon="time-outline" text="Limpar histórico de conversões" onPress={clearHistory} C={C} />
        <ActionRow icon="person-circle-outline" text="Limpar perfil internacional" onPress={clearPreferences} C={C} />
        <ActionRow icon="trash-bin-outline" text={confirming ? "Toque novamente para confirmar" : "Resetar tudo"} danger onPress={resetAll} C={C} />
      </View>

      <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.border }]}>
        <Text style={[styles.cardTitle, { color: C.title }]}>Sobre</Text>
        <Text style={[styles.p, { color: C.text }]}>
          Conversor de moedas com perfil internacional, dashboard financeiro, favoritos, histórico, cache offline e gráficos.
        </Text>
      </View>
    </SafeAreaView>
  );
}

function ThemeChip({ label, active, onPress, C }) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.chip, { backgroundColor: active ? C.green : C.input, borderColor: active ? C.green : C.border }]}>
      <Text style={[styles.chipText, { color: active ? "#FFFFFF" : C.text }]}>{label}</Text>
    </TouchableOpacity>
  );
}

function ActionRow({ icon, text, onPress, danger, C }) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.rowBetween}>
      <View style={styles.row}>
        <Ionicons name={icon} size={18} color={danger ? C.red : C.text} />
        <Text style={[styles.rowText, { color: danger ? C.red : C.text }, danger && { fontWeight: "800" }]}>{text}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={C.muted} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 8 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  backBtn: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 20, fontWeight: "900", marginTop: 2 },
  card: { borderRadius: 16, padding: 16, marginTop: 12, borderWidth: 1 },
  cardTitle: { fontSize: 16, fontWeight: "800", marginBottom: 10 },
  p: { lineHeight: 20 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 10 },
  rowText: { marginLeft: 8, fontSize: 14 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, marginTop: 12 },
  chipText: { fontWeight: "700" },
  note: { marginTop: 8, fontSize: 12 },
});
