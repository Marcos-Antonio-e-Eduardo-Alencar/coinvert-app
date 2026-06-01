import { Stack } from "expo-router";

import { AppThemeProvider } from "@/hooks/useAppTheme";
import { AuthProvider } from "@/hooks/useAuth";

export default function RootLayout() {
  return (
    <AppThemeProvider>
      <AuthProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="auth" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="modal" options={{ presentation: "modal", headerShown: false }} />
        </Stack>
      </AuthProvider>
    </AppThemeProvider>
  );
}
