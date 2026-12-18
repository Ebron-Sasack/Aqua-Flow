import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Screen, Heading } from "@/components/ui";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/types/product";
import { getCustomerProducts } from "@/services/productService";
import { colors } from "@/theme";
import { useCart } from "@/context/CartContext";

export default function CatalogueScreen() {
  const params = useLocalSearchParams<{ category?: string }>();
  const [category, setCategory] = useState(params.category || "All");
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { add } = useCart();

  useEffect(() => {
    getCustomerProducts()
      .then(setProducts)
      .catch((loadError) => {
        console.warn("Unable to load customer products:", loadError);
        setError("Unable to load products. Please check your connection and try again.");
      })
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(
    () => ["All", ...new Set(products.map((product) => product.category?.trim() || "Products"))],
    [products]
  );

  useEffect(() => {
    if (category !== "All" && !categories.includes(category)) {
      setCategory("All");
    }
  }, [category, categories]);

  const filtered = useMemo(() => products.filter((product) =>
    (category === "All" || (product.category?.trim() || "Products") === category) &&
    `${product.name} ${product.description} ${product.sku}`.toLowerCase().includes(query.toLowerCase())
  ), [category, query, products]);

  return (
    <Screen>
      <ScrollView
        style={{ flex:  1 }}
        contentContainerStyle={{ paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Heading title="Shop products" subtitle="Find the right products for cleaner, better-tasting water." />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search products..."
          placeholderTextColor="#93A1AE"
          style={{ backgroundColor: "#fff", borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, paddingVertical: 13, marginBottom: 13 }}
        />
        {!loading && !error && categories.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 43, marginBottom: 14 }}>
            {categories.map((item) => (
              <TouchableOpacity key={item} onPress={() => setCategory(item)} style={{ backgroundColor: category === item ? colors.blue : "#fff", borderRadius: 22, paddingHorizontal: 15, paddingVertical: 10, marginRight: 8 }}>
                <Text style={{ color: category === item ? "#fff" : colors.text, fontWeight: "800", fontSize: 11 }}>{item}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
        {loading ? (
          <View style={{ paddingVertical: 28, alignItems: "center" }}>
            <ActivityIndicator color={colors.blue} />
          </View>
        ) : error ? (
          <Text style={{ color: colors.red, textAlign: "center", padding: 20 }}>{error}</Text>
        ) : (
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }}>
            {filtered.map((product) => <ProductCard key={product.id} product={product} onAdd={add} />)}
            {!filtered.length && <Text style={{ width: "100%", textAlign: "center", color: colors.muted, padding: 30 }}>No products match your search.</Text>}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}
