import React from "react";
import { Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { Button, EmptyState, Heading, Screen, Surface } from "@/components/ui";
import { useCart } from "@/context/CartContext";
import { colors } from "@/theme";
import { useAuth } from "@/context/AuthContext";

export default function CartScreen() {
  const { items, subtotal, setQuantity, remove, clearCheckout } = useCart();
  const { userProfile } = useAuth();
  const dealer = userProfile?.role === "dealer";

  return (
    <Screen>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 28, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        <Heading title="Your cart" subtitle={`${items.length} product type${items.length === 1 ? "" : "s"} in your cart`} />
        {!items.length ? (
          <EmptyState icon="🛒" title="Your cart is empty" detail="Browse the catalogue and add products you need." />
        ) : (
          <>
            {items.map(({ product, quantity }) => (
              <Surface key={product.id} style={{ flexDirection: "row", alignItems: "center", marginBottom: 12 }}>
                <View style={{ width: 62, height: 62, borderRadius: 13, backgroundColor: colors.aqua, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                  {product.imageUrl
                    ? <Image source={{ uri: product.imageUrl }} resizeMode="cover" style={{ width: "100%", height: "100%" }} />
                    : <Text style={{ fontSize: 30 }}>💧</Text>}
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ color: colors.navy, fontWeight: "900" }}>{product.name}</Text>
                  <Text style={{ color: colors.muted, fontSize: 10, marginTop: 3 }}>{dealer ? "Wholesale price" : `${product.retailStock ?? 0} in stock`}</Text>
                  <Text style={{ color: colors.blue, fontWeight: "900", marginTop: 4 }}>₹{((dealer ? product.wholesalePrice : product.retailPrice) * quantity).toLocaleString("en-IN")}</Text>
                  <View style={{ flexDirection: "row", alignItems: "center", marginTop: 7 }}>
                    <TouchableOpacity onPress={() => setQuantity(product.id, quantity - 1)} style={qty}><Text style={qtyText}>−</Text></TouchableOpacity>
                    <Text style={{ marginHorizontal: 13, color: colors.navy, fontWeight: "800" }}>{quantity}</Text>
                    <TouchableOpacity onPress={() => setQuantity(product.id, quantity + 1)} style={qty}><Text style={qtyText}>＋</Text></TouchableOpacity>
                    <TouchableOpacity onPress={() => remove(product.id)} style={{ marginLeft: 15 }}><Text style={{ color: colors.red, fontSize: 11, fontWeight: "800" }}>Remove</Text></TouchableOpacity>
                  </View>
                </View>
              </Surface>
            ))}
            <Surface style={{ marginTop: 6, marginBottom: 18 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ color: colors.muted }}>Subtotal</Text>
                <Text style={{ color: colors.navy, fontWeight: "900" }}>₹{subtotal.toLocaleString("en-IN")}</Text>
              </View>
              <Text style={{ color: colors.muted, fontSize: 10, marginTop: 7 }}>Delivery charges and final payable amount are confirmed by the server.</Text>
            </Surface>
            <Button title="Proceed to checkout" onPress={() => { clearCheckout(); router.push("/checkout"); }} />
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const qty = { width: 26, height: 26, borderRadius: 8, backgroundColor: colors.aqua, alignItems: "center" as const, justifyContent: "center" as const };
const qtyText = { color: colors.blueDark, fontWeight: "900" as const };
