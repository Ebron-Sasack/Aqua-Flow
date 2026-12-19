import React, { useEffect, useState } from "react";
import { Alert, Image, Linking, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { Button, Field, Screen, Surface, Heading } from "@/components/ui";
import { useCart } from "@/context/CartContext";
import { createCustomerOrder, type ShippingAddress } from "@/services/customerService";
import { createPaymentLink, verifyPayment } from "@/services/paymentService";
import { getSavedAddresses, saveAddress, type SavedAddress } from "@/services/addressService";
import { useAuth } from "@/context/AuthContext";
import { colors } from "@/theme";

export default function CheckoutScreen() {
  const { items, subtotal, clear, checkoutItems, checkoutSubtotal, clearCheckout, setQuantity, setCheckoutQuantity } = useCart();
  const orderItems = checkoutItems ?? items;
  const orderSubtotal = checkoutItems ? checkoutSubtotal : subtotal;
  const unitPrice = (product: (typeof orderItems)[number]["product"]) => dealer ? product.wholesalePrice : product.retailPrice;
  function updateOrderQuantity(productId: string, quantity: number) {
    if (checkoutItems) setCheckoutQuantity(productId, quantity);
    else setQuantity(productId, quantity);
  }
  const { userProfile } = useAuth();
  const dealer = userProfile?.role === "dealer";

  const [fullName, setFullName] = useState(userProfile?.displayName || "");
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("Tamil Nadu");
  const [postalCode, setPostalCode] = useState("");
  const [addressLabel, setAddressLabel] = useState("Home");
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [editingAddressId, setEditingAddressId] = useState("");
  const [showAddressForm, setShowAddressForm] = useState(true);
  const [addressesLoading, setAddressesLoading] = useState(true);

  const [paymentMethod, setPaymentMethod] = useState<"cod" | "online">(dealer ? "online" : "cod");
  const [busy, setBusy] = useState(false);
  const [pendingOrderId, setPendingOrderId] = useState("");

  useEffect(() => {
    let active = true;
    getSavedAddresses()
      .then((list) => {
        if (!active) return;
        setSavedAddresses(list);
        const preferred = list.find((address) => address.isDefault) || list[0];
        if (preferred) {
          selectAddress(preferred);
        } else {
          setShowAddressForm(true);
        }
      })
      .catch((error) => {
        console.warn("Saved addresses unavailable", error);
        if (active) setShowAddressForm(true);
      })
      .finally(() => {
        if (active) setAddressesLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function selectAddress(address: SavedAddress) {
    setSelectedAddressId(address.id);
    setEditingAddressId("");
    setAddressLabel(address.label || "Saved address");
    setFullName(address.fullName);
    setPhone(address.phone);
    setLine1(address.line1);
    setLine2(address.line2 || "");
    setCity(address.city);
    setState(address.state);
    setPostalCode(address.postalCode);
    setShowAddressForm(false);
  }

  function startNewAddress() {
    setEditingAddressId("");
    setAddressLabel("Home");
    setFullName(userProfile?.displayName || "");
    setPhone("");
    setLine1("");
    setLine2("");
    setCity("");
    setState("Tamil Nadu");
    setPostalCode("");
    setShowAddressForm(true);
  }

  const shippingAddress: ShippingAddress = { fullName, phone, line1, line2, city, state, postalCode };

  function validateAddress() {
    if (!fullName.trim() || !phone.trim() || !line1.trim() || !city.trim() || !state.trim() || !postalCode.trim()) return "Complete all required delivery address fields.";
    if (!/^[6-9]\d{9}$/.test(phone.trim())) return "Enter a valid 10-digit Indian mobile number.";
    if (!/^\d{6}$/.test(postalCode.trim())) return "Enter a valid 6-digit PIN code.";
    return "";
  }

  function validate() {
    if (!orderItems.length) return "Your cart is empty.";
    return validateAddress();
  }

  function editAddress(address: SavedAddress) {
    setEditingAddressId(address.id);
    setAddressLabel(address.label || "Home");
    setFullName(address.fullName);
    setPhone(address.phone);
    setLine1(address.line1);
    setLine2(address.line2 || "");
    setCity(address.city);
    setState(address.state);
    setPostalCode(address.postalCode);
    setShowAddressForm(true);
  }

  function cancelAddressForm() {
    const previous = savedAddresses.find((address) => address.id === selectedAddressId);
    if (previous) selectAddress(previous);
    else { setEditingAddressId(""); setShowAddressForm(false); }
  }

  async function saveAddressChanges() {
    const issue = validateAddress();
    if (issue) return Alert.alert("Check your address", issue);
    try {
      setBusy(true);
      const result = await saveAddress(shippingAddress, {
        addressId: showAddressForm ? (editingAddressId || undefined) : (selectedAddressId || undefined),
        label: addressLabel,
        isDefault: savedAddresses.find((address) => address.id === editingAddressId)?.isDefault ?? savedAddresses.length === 0,
      });
      const refreshed = await getSavedAddresses();
      setSavedAddresses(refreshed);
      const saved = refreshed.find((address) => address.id === result.addressId);
      if (saved) selectAddress(saved);
      Alert.alert("Address saved", "Your saved address has been updated.");
    } catch (error) {
      Alert.alert("Unable to save address", error instanceof Error ? error.message : "Please try again.");
    } finally { setBusy(false); }
  }

  async function rememberAddress() {
    try {
      const saved = await saveAddress(shippingAddress, {
        addressId: showAddressForm ? (editingAddressId || undefined) : (selectedAddressId || undefined),
        label: addressLabel,
        isDefault: showAddressForm
          ? (savedAddresses.find((address) => address.id === editingAddressId)?.isDefault ?? savedAddresses.length === 0)
          : (savedAddresses.find((address) => address.id === selectedAddressId)?.isDefault ?? savedAddresses.length === 0),
      });
      const refreshed = await getSavedAddresses();
      setSavedAddresses(refreshed);
      const current = refreshed.find((address) => address.id === saved.addressId);
      if (current) selectAddress(current);
    } catch (error) {
      console.warn("Unable to save delivery address", error);
    }
  }

  async function submit() {
    const issue = validate();
    if (issue) return Alert.alert("Check your details", issue);
    if (dealer && paymentMethod !== "online") {
      return Alert.alert("Payment method", "Dealer orders require online payment.");
    }

    try {
      setBusy(true);
      if (paymentMethod === "cod") {
        const result = await createCustomerOrder({
          items: orderItems.map(({ product, quantity }) => ({ productId: product.id, quantity })),
          shippingAddress,
          paymentMethod: "cod",
        });
        await rememberAddress();
        if (checkoutItems) clearCheckout(); else clear();
        Alert.alert("Order confirmed", result.message || `Order ID: ${result.orderId}`, [
          { text: "View orders", onPress: () => router.replace("/(tabs)/orders") },
        ]);
      } else {
        const result = await createPaymentLink(
          orderItems.map(({ product, quantity }) => ({ productId: product.id, quantity })),
          shippingAddress,
        );
        setPendingOrderId(result.orderId);
        await Linking.openURL(result.paymentUrl);
        Alert.alert(
          "Complete your payment",
          "Finish the Razorpay checkout in your browser. Return here and tap Verify payment.",
        );
      }
    } catch (error) {
      Alert.alert("Checkout unavailable", error instanceof Error ? error.message : "Unable to place your order.");
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    if (!pendingOrderId) return;
    try {
      setBusy(true);
      const result = await verifyPayment(pendingOrderId);
      if (result.success) {
        await rememberAddress();
        if (checkoutItems) clearCheckout(); else clear();
        setPendingOrderId("");
        Alert.alert("Payment verified", result.message, [
          { text: "View orders", onPress: () => router.replace("/(tabs)/orders") },
        ]);
      } else {
        Alert.alert("Payment not confirmed", result.message || "Please finish the payment and try again.");
      }
    } catch (error) {
      Alert.alert("Verification failed", error instanceof Error ? error.message : "Try again shortly.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
      >
        <Heading title="Delivery details" subtitle="Choose a saved address or add a new delivery location." />

        <Surface style={{ marginBottom: 16 }}>
          <Text style={{ color: colors.navy, fontWeight: "900", fontSize: 16, marginBottom: 12 }}>Your order ({orderItems.length} product{orderItems.length === 1 ? "" : "s"})</Text>
          {orderItems.map(({ product, quantity }) => (
            <View key={product.id} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border }}>
              <View style={{ width: 58, height: 58, borderRadius: 12, backgroundColor: colors.aqua, overflow: "hidden", alignItems: "center", justifyContent: "center" }}>
                {product.imageUrl ? <Image source={{ uri: product.imageUrl }} resizeMode="cover" style={{ width: "100%", height: "100%" }} /> : <Text style={{ fontSize: 27 }}>💧</Text>}
              </View>
              <View style={{ flex: 1, marginLeft: 11 }}>
                <Text style={{ color: colors.navy, fontWeight: "800", fontSize: 12 }}>{product.name}</Text>
                <Text style={{ color: colors.muted, fontSize: 10, marginTop: 4 }}>₹{unitPrice(product).toLocaleString("en-IN")} each</Text>
                <Text style={{ color: colors.blueDark, fontWeight: "900", fontSize: 12, marginTop: 4 }}>₹{(unitPrice(product) * quantity).toLocaleString("en-IN")}</Text>
              </View>
              <View style={{ alignItems: "center", marginLeft: 8 }}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <TouchableOpacity
                    disabled={quantity <= (dealer ? 10 : 1)}
                    onPress={() => updateOrderQuantity(product.id, quantity - 1)}
                    style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: quantity <= (dealer ? 10 : 1) ? "#F0F2F4" : colors.aqua, alignItems: "center", justifyContent: "center" }}
                  ><Text style={{ color: colors.blueDark, fontWeight: "900" }}>−</Text></TouchableOpacity>
                  <Text style={{ color: colors.navy, fontWeight: "900", minWidth: 30, textAlign: "center" }}>{quantity}</Text>
                  <TouchableOpacity
                    onPress={() => updateOrderQuantity(product.id, quantity + 1)}
                    style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: colors.aqua, alignItems: "center", justifyContent: "center" }}
                  ><Text style={{ color: colors.blueDark, fontWeight: "900" }}>＋</Text></TouchableOpacity>
                </View>
                {dealer ? <Text style={{ color: colors.muted, fontSize: 9, marginTop: 5 }}>Min. 10</Text> : null}
              </View>
            </View>
          ))}
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 13 }}>
            <Text style={{ color: colors.muted }}>Items subtotal</Text>
            <Text style={{ color: colors.navy, fontWeight: "900" }}>₹{orderSubtotal.toLocaleString("en-IN")}</Text>
          </View>
        </Surface>

        {addressesLoading ? (
          <Surface style={{ marginBottom: 14 }}>
            <Text style={{ color: colors.muted, fontSize: 12 }}>Loading your saved addresses…</Text>
          </Surface>
        ) : null}

        {savedAddresses.length > 0 && (
          <Surface style={{ marginBottom: 14 }}>
            <Text style={{ color: colors.navy, fontWeight: "900", marginBottom: 10 }}>Saved addresses</Text>
            {savedAddresses.map((address) => {
              const selected = selectedAddressId === address.id;
              return (
                <TouchableOpacity
                  key={address.id}
                  onPress={() => selectAddress(address)}
                  style={{
                    padding: 12,
                    marginBottom: 8,
                    borderRadius: 12,
                    borderWidth: 1.5,
                    borderColor: selected ? "#159653" : colors.border,
                    backgroundColor: selected ? "#F0FBF4" : "#FFFFFF",
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                    <Text style={{ color: colors.navy, fontWeight: "900" }}>
                      {address.label || "Saved address"}{address.isDefault ? " · Default" : ""}
                    </Text>
                    <Text style={{ color: selected ? "#159653" : "#16834A", fontWeight: "900" }}>
                      {selected ? "✓ Selected" : "Select"}
                    </Text>
                  </View>
                  <Text style={{ color: colors.muted, fontSize: 11, marginTop: 5 }}>
                    {address.fullName} · {address.phone}
                  </Text>
                  <Text style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>
                    {address.line1}{address.line2 ? `, ${address.line2}` : ""}, {address.city}, {address.state} · {address.postalCode}
                  </Text>
                  <TouchableOpacity onPress={() => editAddress(address)} style={{ alignSelf: "flex-start", marginTop: 9, paddingVertical: 5 }}>
                    <Text style={{ color: colors.blue, fontSize: 11, fontWeight: "900" }}>Edit address</Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            })}
            <Button title={showAddressForm ? "Adding a new address" : "+ Add New Address"} onPress={startNewAddress} secondary />
          </Surface>
        )}

        {showAddressForm ? (
          <Surface style={{ marginBottom: 16 }}>
            <Text style={{ color: colors.navy, fontWeight: "900", marginBottom: 12 }}>
              {savedAddresses.length > 0 ? "New delivery address" : "Delivery address"}
            </Text>
            <Field label="ADDRESS LABEL" value={addressLabel} onChangeText={setAddressLabel} placeholder="Home, Office, Warehouse" />
            <Field label="FULL NAME *" value={fullName} onChangeText={setFullName} placeholder="Recipient name" />
            <Field label="MOBILE NUMBER *" value={phone} onChangeText={setPhone} placeholder="10-digit mobile number" keyboardType="phone-pad" />
            <Field label="ADDRESS LINE 1 *" value={line1} onChangeText={setLine1} placeholder="Door no., street, area" />
            <Field label="ADDRESS LINE 2" value={line2} onChangeText={setLine2} placeholder="Landmark (optional)" />
            <Field label="CITY *" value={city} onChangeText={setCity} placeholder="City" />
            <Field label="STATE *" value={state} onChangeText={setState} placeholder="State" />
            <Field label="PINCODE *" value={postalCode} onChangeText={setPostalCode} placeholder="6-digit pincode" keyboardType="number-pad" />
            <View style={{ gap: 9 }}>
              <TouchableOpacity onPress={() => void saveAddressChanges()} disabled={busy} style={{backgroundColor:"#16834A",borderRadius:13,paddingVertical:15,alignItems:"center",opacity:busy?0.65:1}}><Text style={{color:"#FFFFFF",fontWeight:"900",fontSize:15}}>{busy?"Saving…":editingAddressId?"Save Address Changes":"Save Address"}</Text></TouchableOpacity>
              {savedAddresses.length > 0 ? (
                <TouchableOpacity onPress={cancelAddressForm} style={{backgroundColor:"#FFF0F0",borderRadius:13,paddingVertical:15,alignItems:"center"}}><Text style={{color:"#D14343",fontWeight:"900",fontSize:15}}>Cancel</Text></TouchableOpacity>
              ) : null}
            </View>
          </Surface>
        ) : (
          <Surface style={{ marginBottom: 16 }}>
            <Text style={{ color: colors.navy, fontWeight: "900" }}>Delivering to selected address</Text>
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>
              {fullName} · {phone}
            </Text>
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 3 }}>
              {line1}{line2 ? `, ${line2}` : ""}, {city}, {state} · {postalCode}
            </Text>
          </Surface>
        )}

        <Surface style={{ marginBottom: 16 }}>
          <Text style={{ color: colors.navy, fontWeight: "900", marginBottom: 12 }}>Payment method</Text>
          {!dealer ? (
            <TouchableOpacity
              onPress={() => setPaymentMethod("cod")}
              style={{
                flexDirection: "row", alignItems: "center", padding: 13, marginBottom: 10,
                borderRadius: 14, borderWidth: 1.5,
                borderColor: paymentMethod === "cod" ? colors.blue : colors.border,
                backgroundColor: paymentMethod === "cod" ? "#EFFAFF" : "#FFFFFF",
              }}
            >
              <View style={{
                width: 44, height: 44, borderRadius: 13, marginRight: 12,
                backgroundColor: paymentMethod === "cod" ? colors.aqua : "#F1F5F7",
                alignItems: "center", justifyContent: "center",
              }}>
                <Text style={{ fontSize: 22 }}>💵</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.navy, fontWeight: "900" }}>Cash on Delivery</Text>
                <Text style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>Pay when your order arrives</Text>
              </View>
              <Text style={{ color: paymentMethod === "cod" ? colors.blue : colors.muted, fontWeight: "900", fontSize: 18 }}>
                {paymentMethod === "cod" ? "●" : "○"}
              </Text>
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            onPress={() => setPaymentMethod("online")}
            style={{
              flexDirection: "row", alignItems: "center", padding: 13,
              borderRadius: 14, borderWidth: 1.5,
              borderColor: paymentMethod === "online" ? colors.blue : colors.border,
              backgroundColor: paymentMethod === "online" ? "#EFFAFF" : "#FFFFFF",
            }}
          >
            <View style={{
              width: 44, height: 44, borderRadius: 13, marginRight: 12,
              backgroundColor: paymentMethod === "online" ? colors.aqua : "#F1F5F7",
              alignItems: "center", justifyContent: "center",
            }}>
              <Text style={{ fontSize: 22 }}>💳</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.navy, fontWeight: "900" }}>Online Payment</Text>
              <Text style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>Secure checkout powered by Razorpay</Text>
            </View>
            <Text style={{ color: paymentMethod === "online" ? colors.blue : colors.muted, fontWeight: "900", fontSize: 18 }}>
              {paymentMethod === "online" ? "●" : "○"}
            </Text>
          </TouchableOpacity>
          {dealer ? (
            <Text style={{ color: colors.muted, fontSize: 10, marginTop: 9 }}>
              Dealer orders support online payment only.
            </Text>
          ) : null}
        </Surface>

        <Surface style={{ marginBottom: 16 }}>
          <Text style={{ color: colors.muted }}>Cart subtotal</Text>
          <Text style={{ color: colors.navy, fontSize: 22, fontWeight: "900", marginTop: 5 }}>
            ₹{orderSubtotal.toLocaleString("en-IN")}
          </Text>
          <Text style={{ color: colors.muted, fontSize: 10, marginTop: 5 }}>
            Final price and stock are verified by the server.
          </Text>
        </Surface>

        {pendingOrderId ? (
          <>
            <Button title="Verify payment" onPress={() => void verify()} loading={busy} />
            <Text style={{ color: colors.muted, fontSize: 10, textAlign: "center", marginTop: 8 }}>
              Order #{pendingOrderId.slice(0, 9)} is waiting for payment confirmation.
            </Text>
          </>
        ) : (
          <Button
            title={paymentMethod === "cod" ? "Place COD order" : "Continue to Razorpay"}
            onPress={() => void submit()}
            loading={busy}
          />
        )}
        <Text style={{ color: colors.muted, fontSize: 10, textAlign: "center", marginVertical: 15 }}>
          Never close the app before payment verification is complete.
        </Text>
      </ScrollView>
    </Screen>
  );
}
