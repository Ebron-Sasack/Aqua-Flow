import React from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { Redirect, Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { colors } from "@/theme";

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { user, userProfile, loading } = useAuth();
  if (loading || (user && !userProfile)) {
    return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
      <ActivityIndicator color={colors.blue} size="large" />
    </View>;
  }
  if (!user || !userProfile) return <Redirect href="/login" />;
  return <Tabs screenOptions={{
    headerShown: false,
    tabBarActiveTintColor: colors.blue,
    tabBarInactiveTintColor: "#91A0AE",
    tabBarLabelStyle: { fontSize: 10, fontWeight: "700", paddingBottom: 3 },
    tabBarStyle: {
      height: 64 + insets.bottom,
      paddingTop: 7,
      paddingBottom: Math.max(insets.bottom, 8),
      borderTopColor: colors.border,
      backgroundColor: "#fff",
    },
  }}>
    <Tabs.Screen name="home" options={{ title: "Home", tabBarIcon: () => <TabIcon icon="⌂" /> }} />
    <Tabs.Screen name="catalogue" options={{ title: "Shop", tabBarIcon: () => <TabIcon icon="◈" /> }} />
    <Tabs.Screen name="cart" options={{ title: "Cart", tabBarIcon: () => <TabIcon icon="🛒" /> }} />
    <Tabs.Screen name="orders" options={{ title: "Orders", tabBarIcon: () => <TabIcon icon="▤" /> }} />
    <Tabs.Screen name="profile" options={{ title: "Profile", tabBarIcon: () => <TabIcon icon="♙" /> }} />
  </Tabs>;
}
function TabIcon({ icon }: { icon: string }) {
  return <Text style={{ fontSize: 19, color: colors.blue }}>{icon}</Text>;
}
