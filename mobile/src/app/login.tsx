import React, { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Link, router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { Button, Field } from "@/components/ui";
import { colors } from "@/theme";

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!email.trim() || !password) return Alert.alert("Missing details", "Enter your email and password.");
    try { setBusy(true); await login(email, password); router.replace("/(tabs)/home"); }
    catch (error) { Alert.alert("Login failed", error instanceof Error ? error.message : "Please try again."); }
    finally { setBusy(false); }
  };
  return <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: colors.background }}>
    <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24 }}>
      <View style={{ alignItems: "center", marginBottom: 35 }}>
        <Text style={{ fontSize: 54 }}>💧</Text>
        <Text style={{ fontSize: 32, fontWeight: "900", color: colors.navy }}>Aqua Flow</Text>
        <Text style={{ color: colors.muted, marginTop: 7 }}>Pure water. Peace of mind.</Text>
      </View>
      <Text style={{ fontSize: 23, fontWeight: "900", color: colors.navy, marginBottom: 5 }}>Welcome back</Text>
      <Text style={{ color: colors.muted, marginBottom: 24 }}>Sign in to manage your water care.</Text>
      <Field label="EMAIL ADDRESS" value={email} onChangeText={setEmail} placeholder="you@example.com" autoCapitalize="none" keyboardType="email-address" />
      <Field label="PASSWORD" value={password} onChangeText={setPassword} placeholder="Enter password" secureTextEntry />
      <Button title="Sign in" onPress={submit} loading={busy} />
      <TouchableOpacity onPress={() => router.push("/register")} style={{ padding: 20 }}>
        <Text style={{ textAlign: "center", color: colors.muted }}>New to Aqua Flow? <Text style={{ color: colors.blue, fontWeight: "900" }}>Create account</Text></Text>
      </TouchableOpacity>
    </ScrollView>
  </KeyboardAvoidingView>;
}
