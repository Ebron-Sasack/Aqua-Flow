import React, { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { Button, Field } from "@/components/ui";
import { colors } from "@/theme";

export default function RegisterScreen() {
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!name.trim() || !email.trim() || !password) return Alert.alert("Missing details", "Complete all required fields.");
    if (password.length < 6) return Alert.alert("Password", "Use at least 6 characters.");
    if (password !== confirm) return Alert.alert("Password", "The passwords do not match.");
    try { setBusy(true); await register(name, email, password); router.replace("/(tabs)/home"); }
    catch (error) { Alert.alert("Registration failed", error instanceof Error ? error.message : "Please try again."); }
    finally { setBusy(false); }
  };
  return <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: colors.background }}>
    <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 35 }}>
      <Text style={{ fontSize: 42, textAlign: "center" }}>💧</Text>
      <Text style={{ fontSize: 27, fontWeight: "900", color: colors.navy, marginTop: 10 }}>Create your account</Text>
      <Text style={{ color: colors.muted, marginBottom: 25, marginTop: 6 }}>Get started with Aqua Flow.</Text>
      <Field label="FULL NAME" value={name} onChangeText={setName} placeholder="Your name" autoCapitalize="words" />
      <Field label="EMAIL ADDRESS" value={email} onChangeText={setEmail} placeholder="you@example.com" autoCapitalize="none" keyboardType="email-address" />
      <Field label="PASSWORD" value={password} onChangeText={setPassword} placeholder="At least 6 characters" secureTextEntry />
      <Field label="CONFIRM PASSWORD" value={confirm} onChangeText={setConfirm} placeholder="Re-enter password" secureTextEntry />
      <Button title="Create account" onPress={submit} loading={busy} />
      <TouchableOpacity onPress={() => router.replace("/login")} style={{ padding: 20 }}>
        <Text style={{ textAlign: "center", color: colors.muted }}>Already registered? <Text style={{ color: colors.blue, fontWeight: "900" }}>Sign in</Text></Text>
      </TouchableOpacity>
    </ScrollView>
  </KeyboardAvoidingView>;
}
