import { Ionicons } from "@expo/vector-icons";
import { Redirect, Tabs } from "expo-router";
import { ActivityIndicator, View } from "react-native";

import { useAppTheme } from "@/hooks/useAppTheme";
import { useAuth } from "@/hooks/useAuth";

const iconFor = {
  index: "swap-horizontal",
  dashboard: "analytics",
  profile: "person-circle",
  explore: "time",
};

const TAB_BLUE = "#0055ff";

export default function Layout() {
  const { C } = useAppTheme();
  const { user, initializing } = useAuth();

  if (initializing) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: C.bg }}>
        <ActivityIndicator color={C.green} />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/auth" />;
  }

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: "#FFFFFF",
        tabBarInactiveTintColor: "rgba(255, 255, 255, 0.68)",
        tabBarLabelStyle: {
          fontWeight: "800",
        },
        tabBarStyle: {
          backgroundColor: TAB_BLUE,
          borderTopColor: TAB_BLUE,
        },
        tabBarIcon: ({ color, size }) => (
          <Ionicons name={iconFor[route.name] ?? "ellipse"} size={size} color={color} />
        ),
      })}
    >
      <Tabs.Screen name="index" options={{ title: "Converter" }} />
      <Tabs.Screen name="dashboard" options={{ title: "Dashboard" }} />
      <Tabs.Screen name="profile" options={{ title: "Perfil" }} />
      <Tabs.Screen name="explore" options={{ title: "Histórico" }} />
    </Tabs>
  );
}
