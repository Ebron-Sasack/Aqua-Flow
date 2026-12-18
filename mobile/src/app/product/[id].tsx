import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Button, Screen, Surface } from "@/components/ui";
import { getCustomerProductById } from "@/services/productService";
import type { Product } from "@/types/product";
import { colors } from "@/theme";
import { useCart } from "@/context/CartContext";

export default function ProductDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const { add } = useCart();

  useEffect(() => {
    getCustomerProductById(String(id))
      .then(setProduct)
      .catch((error) => Alert.alert("Product", error.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <View style={{ flex: 1, justifyContent: "center" }}><ActivityIndicator color={colors.blue} /></View>;
  if (!product) return <Screen><Text style={{ color: colors.navy }}>Product not found.</Text></Screen>;

  return <Screen>
    <ScrollView showsVerticalScrollIndicator={false}>
      <View style={{ height: 245, backgroundColor: colors.aqua, borderRadius: 22, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
        {product.imageUrl
          ? <Image source={{ uri: product.imageUrl }} resizeMode="contain" style={{ width: "100%", height: "100%" }} />
          : <Text style={{ fontSize: 100 }}>💧</Text>}
      </View>
      <Text style={{ color: colors.blue, fontSize: 11, fontWeight: "900", marginTop: 22 }}>{(product.category || "Products").toUpperCase()}  ·  {product.sku}</Text>
      <Text style={{ color: colors.navy, fontSize: 26, fontWeight: "900", marginTop: 7 }}>{product.name}</Text>
      <Text style={{ color: colors.blueDark, fontSize: 24, fontWeight: "900", marginTop: 12 }}>₹{product.retailPrice.toLocaleString("en-IN")}</Text>
      <Surface style={{ marginTop: 18, marginBottom: 20 }}><Text style={{ color: colors.navy, fontWeight: "900", marginBottom: 7 }}>Product overview</Text><Text style={{ color: colors.muted, lineHeight: 22 }}>{product.description}</Text></Surface>
      <Button title="Add to cart" onPress={() => { add(product); Alert.alert("Added to cart", `${product.name} has been added.`); }} />
      <View style={{ height: 24 }} />
    </ScrollView>
  </Screen>;
}
