import React, { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { EmptyState, Screen, Surface } from "@/components/ui";
import { getMyOrders } from "@/services/customerService";
import { colors } from "@/theme";

function pretty(value: unknown) {
  if (typeof value !== "string" || !value.trim()) return "—";
  return value.replace(/[_-]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function OrderDetailsScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    getMyOrders()
      .then((orders) => {
        if (!active) return;
        setOrder(orders.find((item: any) => String(item.id) === String(orderId)) || null);
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderId]);

  if (loading) {
    return (
      <Screen>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={colors.blue} />
          <Text style={{ color: colors.muted, marginTop: 10 }}>Loading order details…</Text>
        </View>
      </Screen>
    );
  }

  if (failed || !order) {
    return (
      <Screen>
        <EmptyState
          icon="📦"
          title={failed ? "Unable to load order" : "Order not found"}
          detail={failed ? "Please check your connection and try again." : "This order may no longer be available."}
        />
      </Screen>
    );
  }

  const address = order.shippingAddress || order.deliveryAddress || order.address || {};
  const status = pretty(order.status || "confirmed");
  const items = Array.isArray(order.items) ? order.items : [];

  return (
    <Screen>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 28 }} showsVerticalScrollIndicator={false}>
        <Text style={{ color: colors.navy, fontSize: 22, fontWeight: "900", marginBottom: 5 }}>
          Order Details
        </Text>
        <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 17 }}>
          Order #{String(order.id).toUpperCase()}
        </Text>

        <Surface style={{ marginBottom: 14 }}>
          <Text style={{ color: colors.muted, fontSize: 11 }}>ORDER STATUS</Text>
          <Text style={{ color: colors.blue, fontSize: 17, fontWeight: "900", marginTop: 5 }}>{status}</Text>
          <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 13 }} />
          <DetailRow label="Payment method" value={pretty(order.paymentMethod)} />
          <DetailRow label="Payment status" value={pretty(order.paymentStatus || order.payment?.status)} />
          <DetailRow label="Order total" value={`₹${Number(order.total || 0).toLocaleString("en-IN")}`} last />
        </Surface>

        <Surface style={{ marginBottom: 14 }}>
          <Text style={{ color: colors.navy, fontSize: 15, fontWeight: "900", marginBottom: 10 }}>Items</Text>
          {items.length ? items.map((item: any, index: number) => (
            <View key={item.productId || index} style={{
              flexDirection: "row", justifyContent: "space-between", alignItems: "center",
              paddingVertical: 10, borderBottomWidth: index === items.length - 1 ? 0 : 1,
              borderBottomColor: colors.border,
            }}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={{ color: colors.navy, fontSize: 12, fontWeight: "800" }}>
                  {item.name || item.productName || "Product"}
                </Text>
                <Text style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>Quantity: {item.quantity || 0}</Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={{ color: colors.navy, fontSize: 12, fontWeight: "900" }}>
                  ₹{Number(item.lineTotal ?? item.subtotal ?? item.total ?? (Number(item.unitPrice ?? item.price ?? 0) * Number(item.quantity || 0))).toLocaleString("en-IN")}
                </Text>
                <Text style={{ color: colors.muted, fontSize: 10, marginTop: 3 }}>
                  ₹{Number(item.unitPrice ?? item.price ?? 0).toLocaleString("en-IN")} each
                </Text>
              </View>
            </View>
          )) : (
            <Text style={{ color: colors.muted, fontSize: 12 }}>Item information is not available for this order.</Text>
          )}
        </Surface>

        <Surface style={{ marginBottom: 14 }}>
          <Text style={{ color: colors.navy, fontSize: 15, fontWeight: "900", marginBottom: 10 }}>Delivery address</Text>
          <Text style={{ color: colors.navy, fontSize: 12, fontWeight: "800" }}>{address.fullName || "Recipient"}</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 5 }}>{address.phone || "—"}</Text>
          <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 19, marginTop: 7 }}>
            {[address.line1, address.line2, address.city, address.state, address.postalCode].filter(Boolean).join(", ") || "Address information is not available."}
          </Text>
        </Surface>
      </ScrollView>
    </Screen>
  );
}

function DetailRow({ label, value, last = false }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={{
      flexDirection: "row", justifyContent: "space-between", paddingVertical: 9,
      borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.border,
    }}>
      <Text style={{ color: colors.muted, fontSize: 12 }}>{label}</Text>
      <Text style={{ color: colors.navy, fontSize: 12, fontWeight: "800", maxWidth: "58%", textAlign: "right" }}>{value}</Text>
    </View>
  );
}
