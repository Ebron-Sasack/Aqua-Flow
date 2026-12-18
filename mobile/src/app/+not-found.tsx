import React from "react";
import { Text } from "react-native";
import { Link } from "expo-router";
import { Screen } from "@/components/ui";
import { colors } from "@/theme";
export default function NotFound() {
  return <Screen style={{ justifyContent: "center", alignItems: "center" }}>
    <Text style={{ fontSize: 22, fontWeight: "900", color: colors.navy }}>Page not found</Text>
    <Link href="/(tabs)/home" style={{ color: colors.blue, marginTop: 12 }}>Go to home</Link>
  </Screen>;
}
