import React from "react";
import { ActivityIndicator, View } from "react-native";
import { Redirect } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { colors } from "@/theme";

export default function Index() {
  const { user, userProfile, loading } = useAuth();
  if (loading || (user && !userProfile)) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}><ActivityIndicator size="large" color={colors.blue} /></View>;
  return <Redirect href={user && userProfile ? "/(tabs)/home" : "/login"} />;
}
