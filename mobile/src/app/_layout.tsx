import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { colors } from "@/theme";

export default function RootLayout() {
  return <SafeAreaProvider><AuthProvider><CartProvider>
    <StatusBar style="dark" />
    <Stack screenOptions={{
      headerStyle: { backgroundColor: colors.background },
      headerTintColor: colors.navy,
      headerTitleStyle: { fontWeight: "800" },
      contentStyle: { backgroundColor: colors.background },
    }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ title: "Welcome back" }} />
      <Stack.Screen name="register" options={{ title: "Create account" }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="product/[id]" options={{ title: "Product details" }} />
      <Stack.Screen name="checkout" options={{ title: "Checkout", presentation: "modal" }} />
      <Stack.Screen name="dealer-application" options={{ title: "Dealer application", presentation: "modal" }} />
      <Stack.Screen name="notifications" options={{ title: "Notifications" }} />
      <Stack.Screen name="order-details" options={{ title: "Order details" }} />
      <Stack.Screen name="service" options={{ title: "Book a service" }} />
    </Stack>
  </CartProvider></AuthProvider></SafeAreaProvider>;
}
