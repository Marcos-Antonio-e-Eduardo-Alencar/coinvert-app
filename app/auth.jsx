import { Ionicons } from "@expo/vector-icons";
import { Redirect } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { ThemeToggle } from "@/components/finance/ThemeToggle";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useAuth } from "@/hooks/useAuth";

export default function AuthScreen() {
  const { C, isDark, toggleTheme } = useAppTheme();
  const { user, initializing, authLoading, login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  if (!initializing && user) {
    return <Redirect href="/" />;
  }

  const submit = async () => {
    if (!email.trim() || !password) {
      Alert.alert("Campos obrigatórios", "Digite seu e-mail e senha.");
      return;
    }

    try {
      if (mode === "register") {
        await register(email, password);
        setPassword("");
        setMode("login");
        Alert.alert("Conta criada", "Agora faça login com seu e-mail e senha para acessar o aplicativo.");
      } else {
        await login(email, password);
      }
    } catch (error) {
      Alert.alert("Atenção", error instanceof Error ? error.message : "Não foi possível continuar.");
    }
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: C.bg }]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.keyboard}>
        <LinearGradient colors={[C.gradA, C.gradB, C.gradC]} style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.logo}>
              <Ionicons name="cash-outline" size={28} color={isDark ? C.green : C.blue} />
            </View>
            <ThemeToggle isDark={isDark} onPress={toggleTheme} C={C} compact />
          </View>
          <Text style={[styles.title, { color: C.title }]}>Coinvert</Text>
          <Text style={[styles.subtitle, { color: C.text }]}>
            {mode === "login" ? "Entre para acessar seu conversor financeiro." : "Crie sua conta para começar."}
          </Text>
        </LinearGradient>

        <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.border }]}>
          <View style={[styles.segment, { backgroundColor: C.input }]}>
            <TouchableOpacity onPress={() => setMode("login")} style={[styles.segmentButton, mode === "login" && { backgroundColor: C.green }]}>
              <Text style={[styles.segmentText, { color: mode === "login" ? "#FFFFFF" : C.text }]}>Login</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setMode("register")} style={[styles.segmentButton, mode === "register" && { backgroundColor: C.green }]}>
              <Text style={[styles.segmentText, { color: mode === "register" ? "#FFFFFF" : C.text }]}>Cadastro</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.inputWrap, { backgroundColor: C.input, borderColor: C.border }]}>
            <Ionicons name="mail-outline" color={C.muted} size={18} />
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="E-mail"
              placeholderTextColor={C.muted}
              autoCapitalize="none"
              keyboardType="email-address"
              style={[styles.input, { color: C.title }]}
            />
          </View>

          <View style={[styles.inputWrap, { backgroundColor: C.input, borderColor: C.border }]}>
            <Ionicons name="lock-closed-outline" color={C.muted} size={18} />
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Senha"
              placeholderTextColor={C.muted}
              secureTextEntry
              style={[styles.input, { color: C.title }]}
            />
          </View>

          <TouchableOpacity disabled={authLoading || initializing} onPress={submit} style={[styles.submit, { backgroundColor: C.green, opacity: authLoading ? 0.72 : 1 }]}>
            {authLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitText}>{mode === "login" ? "Entrar" : "Criar conta"}</Text>
            )}
          </TouchableOpacity>

          <Text style={[styles.note, { color: C.muted }]}>
            {mode === "register" ? "Depois do cadastro você será enviado para o login." : "As funções do app são liberadas após o login."}
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  keyboard: { flex: 1, justifyContent: "center", padding: 16, gap: 14 },
  hero: { borderRadius: 22, padding: 22, gap: 8 },
  heroTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  logo: { width: 52, height: 52, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center" },
  title: { fontSize: 34, fontWeight: "900", marginTop: 12 },
  subtitle: { fontSize: 15, fontWeight: "700", lineHeight: 21 },
  card: { borderWidth: 1, borderRadius: 22, padding: 16, gap: 12 },
  segment: { borderRadius: 16, padding: 4, flexDirection: "row", gap: 4 },
  segmentButton: { flex: 1, borderRadius: 12, alignItems: "center", paddingVertical: 11 },
  segmentText: { fontWeight: "900" },
  inputWrap: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, minHeight: 54, flexDirection: "row", alignItems: "center", gap: 8 },
  input: { flex: 1, fontSize: 16, fontWeight: "700" },
  submit: { borderRadius: 16, minHeight: 54, alignItems: "center", justifyContent: "center", marginTop: 4 },
  submitText: { color: "#FFFFFF", fontWeight: "900", fontSize: 16 },
  note: { textAlign: "center", fontSize: 12, fontWeight: "700" },
});
