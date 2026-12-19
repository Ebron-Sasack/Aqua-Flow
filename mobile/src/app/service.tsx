import React, { useCallback, useState } from "react";
import { Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Button, Field, Heading, Screen, Surface } from "@/components/ui";
import { createServiceRequest, getMyServiceBookings, type ServiceBooking } from "@/services/customerService";
import { colors } from "@/theme";

const serviceTypes = ["Regular maintenance", "Filter replacement", "Repair / issue", "Installation"];
const statusColors: Record<string, string> = {
  pending: "#B7791F", confirmed: "#087EAD", assigned: "#7653B5",
  completed: "#16834A", cancelled: "#C93636",
};

export default function ServiceScreen() {
  const [serviceType, setServiceType] = useState(serviceTypes[0]);
  const [preferredDate, setPreferredDate] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [loadError, setLoadError] = useState("");

  const loadBookings = useCallback(() => {
    let active = true;
    setLoadingBookings(true);
    getMyServiceBookings()
      .then((items) => { if (active) { setBookings(items); setLoadError(""); } })
      .catch((error) => { if (active) setLoadError(error instanceof Error ? error.message : "Unable to load your bookings."); })
      .finally(() => { if (active) setLoadingBookings(false); });
    return () => { active = false; };
  }, []);

  useFocusEffect(loadBookings);

  const submit = async () => {
    if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(preferredDate.trim())) {
      return Alert.alert("Check preferred date", "Enter the date in YYYY-MM-DD format.");
    }
    if (!address.trim()) return Alert.alert("Required details", "Enter your service address.");
    try {
      setBusy(true);
      const result = await createServiceRequest({ serviceType, preferredDate: preferredDate.trim(), address: address.trim(), notes: notes.trim() });
      setPreferredDate(""); setAddress(""); setNotes("");
      await getMyServiceBookings().then(setBookings);
      Alert.alert("Booking submitted", result.message || `Service booking ${result.bookingNumber} created.`);
    } catch (error) {
      Alert.alert("Unable to book service", error instanceof Error ? error.message : "Please try again.");
    } finally { setBusy(false); }
  };

  return <Screen><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 28 }}>
    <Heading title="Book a service" subtitle="Schedule maintenance, installation or a repair visit." />
    <Surface style={{ marginBottom: 16 }}>
      <Text style={{ color: colors.navy, fontWeight: "900", marginBottom: 10 }}>SERVICE TYPE</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {serviceTypes.map((type) => <TouchableOpacity key={type} onPress={() => setServiceType(type)} style={{ borderWidth: 1, borderColor: serviceType === type ? colors.blue : colors.border, backgroundColor: serviceType === type ? "#EAF6F8" : "#fff", borderRadius: 12, paddingHorizontal: 11, paddingVertical: 10 }}>
          <Text style={{ color: serviceType === type ? colors.blue : colors.text, fontSize: 11, fontWeight: "800" }}>{serviceType === type ? "✓ " : ""}{type}</Text>
        </TouchableOpacity>)}
      </View>
    </Surface>
    <Field label="PREFERRED DATE (YYYY-MM-DD) *" value={preferredDate} onChangeText={setPreferredDate} placeholder="2027-01-15" />
    <Field label="SERVICE ADDRESS *" value={address} onChangeText={setAddress} placeholder="House / street, area, city and PIN code" multiline />
    <Field label="ADDITIONAL NOTES" value={notes} onChangeText={setNotes} placeholder="Product model, serial number or issue details (optional)" multiline numberOfLines={4} />
    <Button title="Submit service booking" onPress={() => void submit()} loading={busy} />
    <View style={{ marginTop: 28, marginBottom: 12 }}><Text style={{ color: colors.navy, fontSize: 19, fontWeight: "900" }}>My service bookings</Text><Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>Track confirmations and technician assignment.</Text></View>
    {loadingBookings ? <Text style={{ color: colors.muted, padding: 18, textAlign: "center" }}>Loading bookings…</Text> : loadError ? <Surface><Text style={{ color: "#C93636", fontSize: 12 }}>{loadError}</Text></Surface> : bookings.length === 0 ? <Surface><Text style={{ color: colors.muted, textAlign: "center", fontSize: 12 }}>You have no service bookings yet.</Text></Surface> :
      bookings.map((booking) => <Surface key={booking.id} style={{ marginBottom: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <Text style={{ color: colors.navy, fontWeight: "900", flex: 1 }}>{booking.bookingNumber}</Text>
          <Text style={{ color: statusColors[booking.status] || colors.muted, fontSize: 10, fontWeight: "900", textTransform: "uppercase" }}>{booking.status}</Text>
        </View>
        <Text style={{ color: colors.text, fontSize: 13, fontWeight: "800", marginTop: 8 }}>{booking.serviceType}</Text>
        <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>Preferred date: {booking.preferredDate}</Text>
        {!!booking.assignedTo && <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>Technician: {booking.assignedTo}</Text>}
        <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>{booking.address}</Text>
      </Surface>)}
  </ScrollView></Screen>;
}
