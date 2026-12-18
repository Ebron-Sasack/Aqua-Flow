import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import type { Product } from "@/data/demoProducts";
import { colors, shadow } from "@/theme";

export default function ProductCard({ product, onAdd }: { product: Product; onAdd: (p: Product) => void }) {
  const router = useRouter();
  return <View style={{ width: "48%", backgroundColor: "#fff", borderRadius: 16, padding: 11, marginBottom: 13, ...shadow }}>
    <TouchableOpacity onPress={() => router.push(`/product/${product.id}`)}>
      <View style={{ height: 112, borderRadius: 12, backgroundColor: colors.aqua, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontSize: 47 }}>{product.icon}</Text>
        {!!product.tag && <View style={{ position: "absolute", top: 8, left: 8, backgroundColor: "#fff", borderRadius: 20, paddingHorizontal: 8, paddingVertical: 4 }}>
          <Text style={{ fontSize: 9, color: colors.blueDark, fontWeight: "800" }}>{product.tag}</Text>
        </View>}
      </View>
      <Text numberOfLines={2} style={{ color: colors.navy, fontWeight: "800", fontSize: 13, marginTop: 10, minHeight: 34 }}>{product.name}</Text>
      <Text style={{ color: colors.muted, fontSize: 10, marginTop: 3 }}>{product.category}</Text>
      <Text style={{ color: colors.blueDark, fontSize: 15, fontWeight: "900", marginTop: 7 }}>₹{product.retailPrice.toLocaleString("en-IN")}</Text>
    </TouchableOpacity>
    <TouchableOpacity onPress={() => onAdd(product)} style={{ backgroundColor: colors.blue, borderRadius: 9, paddingVertical: 9, marginTop: 10 }}>
      <Text style={{ color: "#fff", textAlign: "center", fontSize: 11, fontWeight: "800" }}>＋ Add to cart</Text>
    </TouchableOpacity>
  </View>;
}
