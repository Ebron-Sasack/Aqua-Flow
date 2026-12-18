import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, Text, View } from "react-native";
import { Button, EmptyState, Heading, Screen, Surface } from "@/components/ui";
import { getMyOrders } from "@/services/customerService";
import { colors } from "@/theme";

export default function OrdersScreen() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(true);
  const load = async () => {
    setLoading(true);
    try { setOrders(await getMyOrders()); setConnected(true); }
    catch { setConnected(false); setOrders([]); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);
  return <Screen>
    <Heading title="My orders" subtitle="Track your purchases and order status." />
    {loading ? <ActivityIndicator color={colors.blue} /> : !connected ?
      <><EmptyState icon="📦" title="Orders are not connected yet" detail="The getMyOrders customer Cloud Function is required to show live orders." /><Button title="Try again" onPress={load} secondary /></> :
      !orders.length ? <EmptyState icon="📦" title="No orders yet" detail="Your confirmed orders will appear here after checkout." /> :
      <ScrollView>{orders.map((order) => <Surface key={order.id} style={{ marginBottom: 12 }}>
        <Text style={{ color: colors.navy, fontWeight: "900" }}>Order #{order.id}</Text>
        <Text style={{ color: colors.muted, marginTop: 5 }}>Status: {order.status || "Processing"}</Text>
        <Text style={{ color: colors.blue, fontWeight: "900", marginTop: 8 }}>₹{Number(order.total || 0).toLocaleString("en-IN")}</Text>
      </Surface>)}</ScrollView>}
  </Screen>;
}
