import React, { useState } from "react";
import { Alert, ScrollView, Text } from "react-native";
import { router } from "expo-router";
import { Button, Field, Screen, Surface, Heading } from "@/components/ui";
import { useCart } from "@/context/CartContext";
import { createCustomerOrder } from "@/services/customerService";
import { colors } from "@/theme";

export default function CheckoutScreen() {
  const { items, subtotal, clear } = useCart();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("Tamil Nadu");
  const [postalCode, setPostalCode] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!items.length) return Alert.alert("Cart is empty", "Add a product before checkout.");
    if (!fullName.trim() || !phone.trim() || !line1.trim() || !city.trim() || !state.trim() || !postalCode.trim()) return Alert.alert("Address required", "Complete all required delivery address fields.");
    if (!/^[6-9]\d{9}$/.test(phone.trim())) return Alert.alert("Phone number", "Enter a valid 10-digit Indian mobile number.");
    try {
      setBusy(true);
      const result = await createCustomerOrder({
        items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
        shippingAddress: { fullName, phone, line1, line2, city, state, postalCode },
        paymentMethod: "cod",
      });
      clear();
      Alert.alert("Order placed", result.message || `Your order ID is ${result.orderId}`, [{ text: "View orders", onPress: () => router.replace("/(tabs)/orders") }]);
    } catch (error) {
      Alert.alert("Checkout unavailable", "The customer order API is not connected yet. Add the createCustomerOrder Cloud Function, then try again. No order was placed.");
    } finally { setBusy(false); }
  };
  return <Screen><ScrollView showsVerticalScrollIndicator={false}>
    <Heading title="Delivery details" subtitle="Where should we deliver your Aqua Flow order?" />
    <Field label="FULL NAME *" value={fullName} onChangeText={setFullName} placeholder="Recipient name" />
    <Field label="MOBILE NUMBER *" value={phone} onChangeText={setPhone} placeholder="10-digit mobile number" keyboardType="phone-pad" />
    <Field label="ADDRESS LINE 1 *" value={line1} onChangeText={setLine1} placeholder="Door no., street, area" />
    <Field label="ADDRESS LINE 2" value={line2} onChangeText={setLine2} placeholder="Landmark (optional)" />
    <Field label="CITY *" value={city} onChangeText={setCity} placeholder="City" />
    <Field label="STATE *" value={state} onChangeText={setState} placeholder="State" />
    <Field label="PINCODE *" value={postalCode} onChangeText={setPostalCode} placeholder="6-digit pincode" keyboardType="number-pad" />
    <Surface style={{ marginBottom: 16 }}>
      <Text style={{ color: colors.navy, fontWeight: "900", marginBottom: 8 }}>Payment method</Text>
      <Text style={{ color: colors.blue, fontWeight: "800" }}>●  Cash on Delivery</Text>
      <Text style={{ color: colors.muted, fontSize: 11, marginTop: 5 }}>Online payments are not enabled in this build.</Text>
    </Surface>
    <Surface style={{ marginBottom: 16 }}>
      <Text style={{ color: colors.muted }}>Cart subtotal</Text>
      <Text style={{ color: colors.navy, fontSize: 22, fontWeight: "900", marginTop: 5 }}>₹{subtotal.toLocaleString("en-IN")}</Text>
    </Surface>
    <Button title="Place order" onPress={submit} loading={busy} />
    <Text style={{ color: colors.muted, fontSize: 10, textAlign: "center", marginVertical: 15 }}>Final amount and product availability must be validated by the backend.</Text>
  </ScrollView></Screen>;
}
