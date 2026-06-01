import { Feather, Ionicons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useMemo, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { ThemeToggle } from "@/components/finance/ThemeToggle";
import { COUNTRY_PRESETS, CURRENCY_META, DEFAULT_FAVORITES, getCurrencyMeta } from "@/constants/currencies";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useUserPreferences } from "@/hooks/useUserPreferences";

const baseCodes = Object.keys(CURRENCY_META).filter((code) => !["DXY"].includes(code));

export default function Profile() {
  const { C, isDark, toggleTheme } = useAppTheme();
  const { preferences, setPreferences } = useUserPreferences();
  const [country, setCountry] = useState("Brasil");
  const [primaryCurrency, setPrimaryCurrency] = useState("BRL");
  const [favorites, setFavorites] = useState(DEFAULT_FAVORITES);
  const [query, setQuery] = useState("");

  useEffect(() => {
    setCountry(preferences.country);
    setPrimaryCurrency(preferences.primaryCurrency);
    setFavorites(preferences.favoriteCurrencies);
  }, [preferences]);

  const filteredCodes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return baseCodes.filter((code) => {
      const meta = getCurrencyMeta(code);
      return !q || `${code} ${meta.name} ${meta.country}`.toLowerCase().includes(q);
    });
  }, [query]);

  const applyCountry = (nextCountry) => {
    const preset = COUNTRY_PRESETS.find((item) => item.country === nextCountry);
    setCountry(nextCountry);
    if (preset) {
      setPrimaryCurrency(preset.currency);
      setFavorites((current) => [...new Set([preset.currency, ...current])].slice(0, 8));
    }
  };

  const toggleFavorite = (code) => {
    setFavorites((current) =>
      current.includes(code) ? current.filter((item) => item !== code) : [...new Set([...current, code])].slice(0, 10)
    );
  };

  const save = async () => {
    await setPreferences({ country, primaryCurrency, favoriteCurrencies: favorites });
  };

  const main = getCurrencyMeta(primaryCurrency);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: C.bg }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <LinearGradient colors={[C.gradA, C.gradB, C.gradC]} style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.flex}>
              <Text style={[styles.kicker, { color: C.muted }]}>Perfil internacional</Text>
              <Text style={[styles.title, { color: C.title }]}>{main.flag} {country}</Text>
              <Text style={[styles.description, { color: C.text }]}>
                Moeda principal {main.symbol} {primaryCurrency} · {main.name}
              </Text>
            </View>
            <ThemeToggle isDark={isDark} onPress={toggleTheme} C={C} compact />
          </View>
        </LinearGradient>

        <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.border }]}>
          <Text style={[styles.label, { color: C.title }]}>País</Text>
          <View style={[styles.pickerWrap, { backgroundColor: C.input, borderColor: C.border }]}>
            <Picker selectedValue={country} onValueChange={(value) => applyCountry(String(value))} dropdownIconColor={C.text} style={{ color: C.text }}>
              {COUNTRY_PRESETS.map((item) => (
                <Picker.Item key={item.country} label={`${item.flag} ${item.country} → ${item.currency}`} value={item.country} color={C.text} />
              ))}
            </Picker>
          </View>

          <Text style={[styles.label, { color: C.title }]}>Moeda principal</Text>
          <View style={[styles.pickerWrap, { backgroundColor: C.input, borderColor: C.border }]}>
            <Picker selectedValue={primaryCurrency} onValueChange={(value) => setPrimaryCurrency(String(value))} dropdownIconColor={C.text} style={{ color: C.text }}>
              {baseCodes.map((code) => {
                const meta = getCurrencyMeta(code);
                return <Picker.Item key={code} label={`${meta.flag} ${code} · ${meta.name}`} value={code} color={C.text} />;
              })}
            </Picker>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.border }]}>
          <View style={styles.headerRow}>
            <View>
              <Text style={[styles.label, { color: C.title }]}>Moedas favoritas</Text>
              <Text style={[styles.hint, { color: C.muted }]}>Usadas para priorizar listas, cards e dashboard.</Text>
            </View>
            <Ionicons name="star" color={C.amber} size={22} />
          </View>

          <View style={[styles.search, { backgroundColor: C.input, borderColor: C.border }]}>
            <Feather name="search" color={C.muted} size={18} />
            <TextInput value={query} onChangeText={setQuery} placeholder="Buscar moedas" placeholderTextColor={C.muted} style={{ color: C.title, flex: 1, paddingVertical: 10 }} />
          </View>

          <View style={styles.grid}>
            {filteredCodes.map((code) => {
              const meta = getCurrencyMeta(code);
              const active = favorites.includes(code);
              return (
                <TouchableOpacity key={code} onPress={() => toggleFavorite(code)} style={[styles.currencyChip, { backgroundColor: active ? `${C.green}22` : C.input, borderColor: active ? C.green : C.border }]}>
                  <Text style={styles.flag}>{meta.flag}</Text>
                  <View style={styles.flex}>
                    <Text style={[styles.code, { color: C.title }]}>{code}</Text>
                    <Text style={[styles.meta, { color: C.muted }]}>{meta.symbol} · {meta.name}</Text>
                  </View>
                  {active && <Ionicons name="checkmark-circle" color={C.green} size={18} />}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <TouchableOpacity style={[styles.saveButton, { backgroundColor: C.green }]} onPress={save}>
          <Text style={styles.saveText}>Salvar preferências</Text>
        </TouchableOpacity>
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
  card: { borderWidth: 1, borderRadius: 20, padding: 16, gap: 12 },
  label: { fontSize: 17, fontWeight: "900" },
  hint: { fontSize: 12, fontWeight: "700", marginTop: 2 },
  pickerWrap: { borderWidth: 1, borderRadius: 16, overflow: "hidden" },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  search: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 8 },
  grid: { gap: 10 },
  currencyChip: { borderWidth: 1, borderRadius: 16, padding: 12, flexDirection: "row", alignItems: "center", gap: 10 },
  flag: { fontSize: 25, width: 34, textAlign: "center" },
  flex: { flex: 1 },
  code: { fontSize: 16, fontWeight: "900" },
  meta: { fontSize: 12, marginTop: 2 },
  saveButton: { borderRadius: 18, paddingVertical: 16, alignItems: "center" },
  saveText: { color: "#07130B", fontSize: 16, fontWeight: "900" },
});
