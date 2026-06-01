import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";

import { financeTheme } from "@/constants/financeTheme";
import { STORAGE_KEYS, ThemeMode } from "@/services/storage";

type AppThemeContextValue = {
  C: typeof financeTheme.light;
  colors: typeof financeTheme.light;
  themeMode: ThemeMode;
  effectiveTheme: "light" | "dark";
  isDark: boolean;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  toggleTheme: () => Promise<void>;
};

const AppThemeContext = createContext<AppThemeContextValue | null>(null);

export function AppThemeProvider({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>("light");

  useEffect(() => {
    (async () => {
      const saved = await AsyncStorage.getItem(STORAGE_KEYS.themeMode);
      if (saved === "light" || saved === "dark" || saved === "system") {
        setThemeModeState(saved);
      }
    })();
  }, []);

  const effectiveTheme = themeMode === "system" ? systemScheme ?? "light" : themeMode;
  const colors = effectiveTheme === "dark" ? financeTheme.dark : financeTheme.light;

  const setThemeMode = useCallback(async (mode: ThemeMode) => {
    setThemeModeState(mode);
    await AsyncStorage.setItem(STORAGE_KEYS.themeMode, mode);
  }, []);

  const toggleTheme = useCallback(async () => {
    const next = effectiveTheme === "dark" ? "light" : "dark";
    await setThemeMode(next);
  }, [effectiveTheme, setThemeMode]);

  const value = useMemo(
    () => ({
      C: colors,
      colors,
      themeMode,
      effectiveTheme,
      isDark: effectiveTheme === "dark",
      setThemeMode,
      toggleTheme,
    }),
    [colors, themeMode, effectiveTheme, setThemeMode, toggleTheme]
  );

  return <AppThemeContext.Provider value={value}>{children}</AppThemeContext.Provider>;
}

export function useAppTheme() {
  const context = useContext(AppThemeContext);
  if (!context) throw new Error("useAppTheme precisa ser usado dentro de AppThemeProvider.");
  return context;
}
