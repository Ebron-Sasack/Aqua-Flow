import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { Button, EmptyState, Heading, Screen, Surface } from "@/components/ui";
import { cancelMyOrder, getMyOrders } from "@/services/customerService";
import { colors } from "@/theme";

function getStatusStyle(statusValue: string) {
  const status = statusValue.toLowerCase().replace(/[ -]/g, "_");
  if (["confirmed", "order_confirmed"].includes(status)) {
    return { background: "#E8F1FF", text: "#245FC5", label: "Confirmed" };
  }
  if (["shipped", "out_for_delivery", "delivered", "completed"].includes(status)) {
    return { background: "#E8F7EE", text: "#16834A", label: status.replace(/_/g, " ") };
  }
  if (["payment_failed", "failed", "payment_issue", "pending_payment", "payment_pending"].includes(status)) {
    return { background: "#FDECEC", text: "#C93636", label: status.replace(/_/g, " ") };
  }
  if (["cancelled", "canceled"].includes(status)) {
    return { background: "#F1F2F4", text: "#687482", label: "Cancelled" };
  }
  if (["processing", "packed", "preparing"].includes(status)) {
    return { background: "#FFF3E5", text: "#B96A16", label: status };
  }
  return { background: "#EEF2F6", text: colors.navy, label: status.replace(/_/g, " ") || "Processing" };
}

export default function OrdersScreen() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(true);
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setOrders(await getMyOrders());
      setConnected(true);
    } catch {
      setConnected(false);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function cancel(orderId: string) {
    try {
      setBusy(orderId);
      await cancelMyOrder(orderId);
      Alert.alert("Order cancelled", "Your order has been cancelled.");
      await load();
    } catch (error) {
      Alert.alert("Unable to cancel", error instanceof Error ? error.message : "Please contact Aqua Flow support.");
    } finally {
      setBusy("");
    }
  }

  function confirmCancel(orderId: string) {
    Alert.alert("Cancel this order?", "You can cancel before the order is shipped.", [
      { text: "Keep order", style: "cancel" },
      { text: "Cancel order", style: "destructive", onPress: () => void cancel(orderId) },
    ]);
  }

  return (
    <Screen>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 28, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        <Heading title="My orders" subtitle="Track your purchases and order status." />
        {loading ? (
          <View style={{ paddingVertical: 28, alignItems: "center" }}>
            <ActivityIndicator color={colors.blue} />
          </View>
        ) : !connected ? (
          <>
            <EmptyState icon="📦" title="Orders are not connected" detail="Check your connection and try again." />
            <Button title="Try again" onPress={() => void load()} secondary />
          </>
        ) : !orders.length ? (
          <EmptyState icon="📦" title="No orders yet" detail="Your confirmed orders will appear here after checkout." />
        ) : (
          orders.map((order) => {
            const statusValue = String(order.status || "confirmed");
            const statusStyle = getStatusStyle(statusValue);
            const normalizedStatus = statusValue.toLowerCase().replace(/[ -]/g, "_");
            const canCancel = ["confirmed", "pending_payment", "payment_pending"].includes(normalizedStatus);
            return (
              <Surface key={order.id} style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <Text style={{ color: colors.navy, fontWeight: "900", flex: 1 }}>
                    Order #{String(order.id).slice(0, 9).toUpperCase()}
                  </Text>
                  <View style={{ backgroundColor: statusStyle.background, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 }}>
                    <Text style={{ color: statusStyle.text, fontSize: 10, fontWeight: "900", textTransform: "capitalize" }}>
                      {statusStyle.label}
                    </Text>
                  </View>
                </View>
                <Text style={{ color: colors.muted, marginTop: 9 }}>
                  {(order.items || []).length} product types · {order.paymentMethod?.toUpperCase() || "PAYMENT"}
                </Text>
                {(order.items || []).slice(0, 3).map((item: any, index: number) => (
                  <Text key={item.productId || index} style={{ color: colors.text, fontSize: 12, marginTop: 5 }}>
                    {item.name || item.productName || "Product"} × {item.quantity}
                  </Text>
                ))}
                {(order.items || []).length > 3 ? (
                  <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>
                    +{order.items.length - 3} more item types
                  </Text>
                ) : null}
                <Text style={{ color: colors.blue, fontWeight: "900", fontSize: 17, marginTop: 10 }}>
                  ₹{Number(order.total || 0).toLocaleString("en-IN")}
                </Text>
                <View style={{ flexDirection: "row", gap: 9, marginTop: 14 }}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => router.push({ pathname: "/order-details", params: { orderId: String(order.id) } })}
                    style={{
                      flex: 1, minHeight: 44, borderRadius: 12, borderWidth: 1,
                      borderColor: colors.blue, alignItems: "center", justifyContent: "center",
                      backgroundColor: "#EFFAFF",
                    }}
                  >
                    <Text style={{ color: colors.blue, fontSize: 12, fontWeight: "900" }}>View Details</Text>
                  </TouchableOpacity>
                  {canCancel ? (
                    <TouchableOpacity
                      accessibilityRole="button"
                      disabled={busy === order.id}
                      onPress={() => confirmCancel(order.id)}
                      style={{
                        flex: 1, minHeight: 44, borderRadius: 12, borderWidth: 1,
                        borderColor: "#F0CACA", alignItems: "center", justifyContent: "center",
                        backgroundColor: "#FFF5F5", opacity: busy === order.id ? 0.6 : 1,
                      }}
                    >
                      <Text style={{ color: "#C93636", fontSize: 12, fontWeight: "900" }}>
                        {busy === order.id ? "Cancelling…" : "Cancel Order"}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
                {!canCancel && !["cancelled", "canceled"].includes(normalizedStatus) ? (
                  <Text style={{ color: colors.muted, fontSize: 10, marginTop: 8 }}>
                    This order can no longer be cancelled.
                  </Text>
                ) : null}
              </Surface>
            );
          })
        )}
      </ScrollView>
    </Screen>
  );
}
