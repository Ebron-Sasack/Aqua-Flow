import React from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import type { Product } from "@/types/product";
import { colors, shadow } from "@/theme";

export default function ProductCard({ product, onAdd }: { product: Product; onAdd: (p: Product) => void }) {
  const router = useRouter();
  return <View style={{ width: "48%", backgroundColor: "#fff", borderRadius: 16, padding: 11, marginBottom: 13, ...shadow }}>
    <TouchableOpacity onPress={() => router.push(`/product/${product.id}`)}>
      <View style={{ height: 112, borderRadius: 12, backgroundColor: colors.aqua, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
        {product.imageUrl
          ? <Image source={{ uri: product.imageUrl }} resizeMode="cover" style={{ width: "100%", height: "100%" }} />
          : <Text style={{ fontSize: 47 }}>💧</Text>}
      </View>
      <Text numberOfLines={2} style={{ color: colors.navy, fontWeight: "800", fontSize: 13, marginTop: 10, minHeight: 34 }}>{product.name}</Text>
      <Text style={{ color: colors.muted, fontSize: 10, marginTop: 3 }}>{product.category || "Products"}</Text>
      <Text style={{ color: colors.blueDark, fontSize: 15, fontWeight: "900", marginTop: 7 }}>₹{product.retailPrice.toLocaleString("en-IN")}</Text>
    </TouchableOpacity>
    <TouchableOpacity onPress={() => onAdd(product)} style={{ backgroundColor: colors.blue, borderRadius: 9, paddingVertical: 9, marginTop: 10 }}>
      <Text style={{ color: "#fff", textAlign: "center", fontSize: 11, fontWeight: "800" }}>＋ Add to cart</Text>
    </TouchableOpacity>
  </View>;
}
