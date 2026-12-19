import React, { useCallback, useMemo, useState } from "react";
import { Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Button, Field, Heading, Screen, Surface } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { createServiceRequest, getMyServiceBookings, type ServiceBooking } from "@/services/customerService";
import { colors } from "@/theme";

const serviceTypes = ["Regular maintenance", "Filter replacement", "Repair / issue", "Installation"];
const statusColors: Record<string, string> = {
  pending: "#B7791F", confirmed: "#087EAD", assigned: "#7653B5",
  completed: "#16834A", cancelled: "#C93636",
};
const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function dateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function CalendarPicker({ value, onChange }: { value: string; onChange: (date: string) => void }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    if (value) {
      const selected = new Date(`${value}T00:00:00`);
      return new Date(selected.getFullYear(), selected.getMonth(), 1);
    }
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const days = useMemo(() => {
    const firstDay = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1).getDay();
    const count = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0).getDate();
    return [...Array(firstDay).fill(null), ...Array.from({ length: count }, (_, index) => index + 1)];
  }, [visibleMonth]);

  const monthLabel = visibleMonth.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  const canGoBack = visibleMonth.getFullYear() > today.getFullYear() ||
    (visibleMonth.getFullYear() === today.getFullYear() && visibleMonth.getMonth() > today.getMonth());

  return <Surface style={{ marginBottom: 16 }}>
    <Text style={{ color: colors.navy, fontWeight: "900", marginBottom: 12 }}>PREFERRED SERVICE DATE *</Text>
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
      <TouchableOpacity disabled={!canGoBack} onPress={() => setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1))} style={{ padding: 9, opacity: canGoBack ? 1 : 0.3 }}>
        <Text style={{ color: colors.blue, fontSize: 20, fontWeight: "900" }}>‹</Text>
      </TouchableOpacity>
      <Text style={{ color: colors.navy, fontWeight: "800", fontSize: 15 }}>{monthLabel}</Text>
      <TouchableOpacity onPress={() => setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1))} style={{ padding: 9 }}>
        <Text style={{ color: colors.blue, fontSize: 20, fontWeight: "900" }}>›</Text>
      </TouchableOpacity>
    </View>
    <View style={{ flexDirection: "row", justifyContent: "space-around", marginBottom: 8 }}>
      {weekdays.map((day) => <Text key={day} style={{ width: "13%", textAlign: "center", color: colors.muted, fontSize: 10, fontWeight: "800" }}>{day}</Text>)}
    </View>
    <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
      {days.map((day, index) => {
        if (day === null) return <View key={`empty-${index}`} style={{ width: "14.28%", height: 42 }} />;
        const date = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day);
        const key = dateKey(date);
        const disabled = date < today;
        const selected = value === key;
        const isToday = key === dateKey(today);
        return <TouchableOpacity key={key} disabled={disabled} onPress={() => onChange(key)} style={{
          width: "14.28%", height: 42, alignItems: "center", justifyContent: "center",
          borderRadius: 21, backgroundColor: selected ? colors.blue : "transparent",
          opacity: disabled ? 0.25 : 1,
        }}>
          <Text style={{ color: selected ? "#fff" : colors.text, fontWeight: selected || isToday ? "900" : "500", fontSize: 13 }}>{day}</Text>
          {isToday && !selected ? <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: colors.blue, marginTop: 2 }} /> : null}
        </TouchableOpacity>;
      })}
    </View>
    <Text style={{ color: value ? colors.blue : colors.muted, fontSize: 12, fontWeight: "700", marginTop: 12 }}>
      {value ? `Selected date: ${new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}` : "Choose today or a future date"}
    </Text>
  </Surface>;
}

export default function ServiceScreen() {
  const { userProfile, loading: authLoading } = useAuth();
  const [serviceType, setServiceType] = useState(serviceTypes[0]);
  const [preferredDate, setPreferredDate] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [loadError, setLoadError] = useState("");

  useFocusEffect(useCallback(() => {
    if (!authLoading && userProfile?.role !== "customer") {
      router.replace("/(tabs)/home");
    }
  }, [authLoading, userProfile?.role]));

  const loadBookings = useCallback(() => {
    if (authLoading || userProfile?.role !== "customer") return;
    let active = true;
    setLoadingBookings(true);
    getMyServiceBookings()
      .then((items) => { if (active) { setBookings(items); setLoadError(""); } })
      .catch((error) => { if (active) setLoadError(error instanceof Error ? error.message : "Unable to load your bookings."); })
      .finally(() => { if (active) setLoadingBookings(false); });
    return () => { active = false; };
  }, [authLoading, userProfile?.role]);

  useFocusEffect(loadBookings);

  const submit = async () => {
    if (!preferredDate) return Alert.alert("Choose a date", "Select today or a future date from the calendar.");
    if (!address.trim()) return Alert.alert("Required details", "Enter your service address.");
    try {
      setBusy(true);
      const result = await createServiceRequest({ serviceType, preferredDate, address: address.trim(), notes: notes.trim() });
      setPreferredDate(""); setAddress(""); setNotes("");
      await getMyServiceBookings().then(setBookings);
      Alert.alert("Booking submitted", result.message || `Service booking ${result.bookingNumber} created.`);
    } catch (error) {
      Alert.alert("Unable to book service", error instanceof Error ? error.message : "Please try again.");
    } finally { setBusy(false); }
  };

  if (authLoading || userProfile?.role !== "customer") {
    return <Screen><View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><Text style={{ color: colors.muted }}>Opening customer services…</Text></View></Screen>;
  }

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
    <CalendarPicker value={preferredDate} onChange={setPreferredDate} />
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
