import React, { useState } from "react";
import { Alert, ScrollView, Text } from "react-native";
import { router } from "expo-router";
import { Button, Field, Heading, Screen, Surface } from "@/components/ui";
import { createServiceRequest } from "@/services/customerService";
import { colors } from "@/theme";

export default function ServiceScreen() {
  const [serviceType, setServiceType] = useState("Regular maintenance");
  const [preferredDate, setPreferredDate] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!preferredDate.trim() || !address.trim()) return Alert.alert("Required details", "Enter a preferred date and service address.");
    try {
      setBusy(true);
      const result = await createServiceRequest({ serviceType, preferredDate, address, notes });
      Alert.alert("Request submitted", result.message || `Service request ${result.requestId} created.`, [{ text: "OK", onPress: () => router.back() }]);
    } catch {
      Alert.alert("Service booking unavailable", "The createServiceRequest Cloud Function is not connected yet. No request was submitted.");
    } finally { setBusy(false); }
  };
  return <Screen><ScrollView>
    <Heading title="Book a service" subtitle="Tell us what your purifier needs." />
    <Surface style={{ marginBottom: 16 }}>
      <Text style={{ color: colors.navy, fontWeight: "900", marginBottom: 10 }}>Choose service type</Text>
      {["Regular maintenance", "Filter replacement", "Repair / issue", "Installation"].map((type) => <Text key={type} onPress={() => setServiceType(type)} style={{ paddingVertical: 11, color: serviceType === type ? colors.blue : colors.text, fontWeight: "800" }}>{serviceType === type ? "◉  " : "○  "}{type}</Text>)}
    </Surface>
    <Field label="PREFERRED DATE (YYYY-MM-DD) *" value={preferredDate} onChangeText={setPreferredDate} placeholder="2026-12-25" />
    <Field label="SERVICE ADDRESS *" value={address} onChangeText={setAddress} placeholder="Full address" multiline />
    <Field label="ADDITIONAL NOTES" value={notes} onChangeText={setNotes} placeholder="Describe the issue (optional)" multiline numberOfLines={4} />
    <Button title="Submit service request" onPress={submit} loading={busy} />
  </ScrollView></Screen>;
}
