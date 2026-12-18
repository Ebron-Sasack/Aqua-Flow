import React, { useState } from "react";
import { Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { Screen, Surface } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { colors } from "@/theme";

export default function ProfileScreen() {
  const { user, userProfile, logout } = useAuth();
  const [busy, setBusy] = useState(false);
  const role = userProfile?.role || "customer";
  const isDealer = role === "dealer";
  const accountEmail = userProfile?.email || user?.email || "—";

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
        style={{ flex:  1 }}
        contentContainerStyle={{ paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 20,
        }}>
          <View>
            <Text style={{ color: colors.navy, fontSize: 25, fontWeight: "900" }}>My Profile</Text>
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 3 }}>Your Aqua Flow account</Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Sign out"
            disabled={busy}
            onPress={() => void signOut()}
            style={{
              paddingHorizontal: 15,
              paddingVertical: 10,
              borderRadius: 12,
              backgroundColor: "#FFF0F0",
              borderWidth: 1,
              borderColor: "#F5CACA",
              opacity: busy ? 0.6 : 1,
            }}
          >
            <Text style={{ color: "#C93636", fontSize: 12, fontWeight: "900" }}>
              {busy ? "Signing out…" : "Sign out"}
            </Text>
          </TouchableOpacity>
        </View>

        <Surface style={{ alignItems: "center", paddingVertical: 26, marginBottom: 18 }}>
          <View style={{
            width: 78,
            height: 78,
            borderRadius: 39,
            backgroundColor: colors.aqua,
            alignItems: "center",
            justifyContent: "center",
          }}>
            <Text style={{ fontSize: 35 }}>👤</Text>
          </View>
          <Text style={{
            color: colors.navy,
            fontSize: 21,
            fontWeight: "900",
            marginTop: 13,
            textAlign: "center",
          }}>
            {userProfile?.displayName || "Aqua Flow customer"}
          </Text>
          <View style={{
            marginTop: 9,
            paddingHorizontal: 14,
            paddingVertical: 6,
            borderRadius: 20,
            backgroundColor: isDealer ? "#FFF1E3" : "#E8F7EE",
          }}>
            <Text style={{
              color: isDealer ? "#C66A12" : "#16834A",
              fontSize: 11,
              fontWeight: "900",
              letterSpacing: 0.5,
              textTransform: "capitalize",
            }}>
              {role}
            </Text>
          </View>
        </Surface>

        <Text style={{
          color: colors.navy,
          fontSize: 16,
          fontWeight: "900",
          marginBottom: 10,
          marginLeft: 2,
        }}>
          Account Information
        </Text>
        <Surface style={{ marginBottom: 16 }}>
          <ProfileRow label="Account email" value={accountEmail} />
          <ProfileRow label="Account status" value={userProfile?.status || "active"} last />
        </Surface>

        {role === "customer" ? (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => router.push("/dealer-application")}
            activeOpacity={0.85}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              backgroundColor: colors.navy,
              borderRadius: 15,
              paddingHorizontal: 17,
              paddingVertical: 16,
            }}
          >
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={{ color: "#FFFFFF", fontSize: 14, fontWeight: "900" }}>
                Become a Dealer
              </Text>
              <Text style={{ color: "#C9DCE8", fontSize: 11, marginTop: 4 }}>
                Apply for a wholesale account with Aqua Flow.
              </Text>
            </View>
            <Text style={{ color: "#FFFFFF", fontSize: 22, fontWeight: "800" }}>→</Text>
          </TouchableOpacity>
        ) : (
          <Surface style={{ marginBottom: 16 }}>
            <Text style={{ color: colors.blue, fontWeight: "900" }}>Wholesale account active</Text>
            <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>
              You are viewing dealer pricing.
            </Text>
          </Surface>
        )}
      </ScrollView>
    </Screen>
  );
}

function ProfileRow({
  label,
  value,
  last = false,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View style={{
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 14,
      borderBottomWidth: last ? 0 : 1,
      borderBottomColor: colors.border,
    }}>
      <Text style={{ color: colors.muted, fontSize: 12 }}>{label}</Text>
      <Text
        numberOfLines={2}
        style={{
          color: colors.navy,
          fontWeight: "800",
          fontSize: 12,
          maxWidth: "65%",
          textAlign: "right",
        }}
      >
        {value}
      </Text>
    </View>
  );
}
