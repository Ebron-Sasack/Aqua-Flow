import React, { useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { Button, Heading, Screen, Surface } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { colors } from "@/theme";

export default function ProfileScreen() {
  const { user, userProfile, logout } = useAuth();
  const [busy, setBusy] = useState(false);

  const signOut = async () => {
    try {
      setBusy(true);
      await logout();
      router.replace("/login");
    } catch (error) {
      Alert.alert("Logout failed", error instanceof Error ? error.message : "Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
      >
        <Heading title="My profile" subtitle="Your Aqua Flow account information." />
        <Surface style={{ alignItems: "center", paddingVertical: 25, marginBottom: 16 }}>
          <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: colors.aqua, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 34 }}>👤</Text>
          </View>
          <Text style={{ color: colors.navy, fontSize: 20, fontWeight: "900", marginTop: 12 }}>{userProfile?.displayName || "Aqua Flow customer"}</Text>
          <Text style={{ color: colors.muted, marginTop: 4 }}>{userProfile?.email || user?.email}</Text>
        </Surface>
        <Button title="Notifications" onPress={() => router.push("/notifications")} secondary />
        <View style={{ height: 12 }} />
        <Surface style={{ marginBottom: 18 }}>
          <ProfileRow label="Account role" value={userProfile?.role || "customer"} />
          <ProfileRow label="Account status" value={userProfile?.status || "active"} />
          <ProfileRow label="Customer ID" value={userProfile?.uid || user?.uid || "—"} />
        </Surface>
        {userProfile?.role === "customer" && <Button title="Apply to become a dealer" onPress={() => router.push("/dealer-application")} secondary />}
        {userProfile?.role === "customer" && <View style={{ height: 12 }} />}
        {userProfile?.role === "dealer" && (
          <Surface style={{ marginBottom: 16 }}>
            <Text style={{ color: colors.blue, fontWeight: "900" }}>Wholesale account active</Text>
            <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>You are viewing dealer pricing.</Text>
          </Surface>
        )}
        <Button title="Sign out" onPress={signOut} loading={busy} />
      </ScrollView>
    </Screen>
  );
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <Text style={{ color: colors.muted, fontSize: 12 }}>{label}</Text>
      <Text numberOfLines={1} style={{ color: colors.navy, fontWeight: "800", fontSize: 12, maxWidth: "58%" }}>{value}</Text>
    </View>
  );
}
