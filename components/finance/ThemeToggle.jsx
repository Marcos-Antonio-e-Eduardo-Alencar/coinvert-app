import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity } from "react-native";

export function ThemeToggle({ isDark, onPress, C, compact = false }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.button,
        {
          backgroundColor: isDark ? "rgba(0,85,255,0.16)" : "rgba(0,85,255,0.08)",
          borderColor: C.border,
        },
        compact && styles.compact,
      ]}
    >
      <Ionicons name={isDark ? "sunny" : "moon"} color={isDark ? "#FDE68A" : C.blue} size={18} />
      {!compact && (
        <Text style={[styles.text, { color: isDark ? C.title : C.blue }]}>
          {isDark ? "Tema claro" : "Tema escuro"}
        </Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    alignSelf: "flex-start",
  },
  compact: {
    width: 42,
    height: 42,
    paddingHorizontal: 0,
    paddingVertical: 0,
    justifyContent: "center",
  },
  text: {
    fontWeight: "900",
    fontSize: 13,
  },
});
