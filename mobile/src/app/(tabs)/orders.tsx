import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, Text, View } from "react-native";
import { Button, EmptyState, Heading, Screen, Surface } from "@/components/ui";
import { cancelMyOrder, getMyOrders } from "@/services/customerService";
import { colors } from "@/theme";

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
    } catch (e) {
      Alert.alert("Unable to cancel", e instanceof Error ? e.message : "Please contact Aqua Flow support.");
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
          orders.map((order) => (
            <Surface key={order.id} style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ color: colors.navy, fontWeight: "900" }}>Order #{String(order.id).slice(0, 9).toUpperCase()}</Text>
                <Text style={{ color: order.status === "cancelled" ? colors.red : colors.blue, fontSize: 11, fontWeight: "900", textTransform: "uppercase" }}>{order.status || "Confirmed"}</Text>
              </View>
              <Text style={{ color: colors.muted, marginTop: 7 }}>{(order.items || []).length} product types · {order.paymentMethod?.toUpperCase() || "PAYMENT"}</Text>
              {(order.items || []).slice(0, 3).map((item: any) => (
                <Text key={item.productId} style={{ color: colors.text, fontSize: 12, marginTop: 5 }}>{item.name} × {item.quantity}</Text>
              ))}
              <Text style={{ color: colors.blue, fontWeight: "900", fontSize: 17, marginTop: 10 }}>₹{Number(order.total || 0).toLocaleString("en-IN")}</Text>
              {(order.status === "confirmed" || order.status === "pending_payment") && (
                <Button title={busy === order.id ? "Cancelling…" : "Cancel order"} onPress={() => confirmCancel(order.id)} secondary loading={busy === order.id} />
              )}
            </Surface>
          ))
        )}
      </ScrollView>
    </Screen>
  );
}
