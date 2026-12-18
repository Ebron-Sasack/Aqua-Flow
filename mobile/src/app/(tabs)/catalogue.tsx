import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Screen, Heading } from "@/components/ui";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/data/demoProducts";
import { getCustomerProducts, isDemoCatalogue } from "@/services/productService";
import { colors } from "@/theme";
import { useCart } from "@/context/CartContext";

const categories = ["All", "Purifiers", "Filters", "Accessories"];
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
      .catch(() => setError("Unable to load products. Check the customer catalogue Cloud Function and emulator connection."))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => products.filter((p) =>
    (category === "All" || p.category === category) &&
    `${p.name} ${p.description} ${p.sku}`.toLowerCase().includes(query.toLowerCase())
  ), [category, query, products]);

  return <Screen>
    <Heading title="Shop products" subtitle="Find the right products for cleaner, better-tasting water." />
    {isDemoCatalogue && <View style={{ backgroundColor: "#FFF4DE", borderRadius: 9, padding: 9, marginBottom: 12 }}><Text style={{ color: "#885A16", fontSize: 11, fontWeight: "700" }}>Demo catalogue — connect customer product APIs for live inventory and prices.</Text></View>}
    <TextInput value={query} onChangeText={setQuery} placeholder="Search purifiers, filters..." placeholderTextColor="#93A1AE" style={{ backgroundColor: "#fff", borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, paddingVertical: 13, marginBottom: 13 }} />
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 43, marginBottom: 14 }}>
      {categories.map((item) => <TouchableOpacity key={item} onPress={() => setCategory(item)} style={{ backgroundColor: category === item ? colors.blue : "#fff", borderRadius: 22, paddingHorizontal: 15, paddingVertical: 10, marginRight: 8 }}>
        <Text style={{ color: category === item ? "#fff" : colors.text, fontWeight: "800", fontSize: 11 }}>{item}</Text>
      </TouchableOpacity>)}
    </ScrollView>
    {loading ? <ActivityIndicator color={colors.blue} /> : error ? <Text style={{ color: colors.red, textAlign: "center", padding: 20 }}>{error}</Text> :
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }}>
          {filtered.map((product) => <ProductCard key={product.id} product={product} onAdd={add} />)}
        </View>
        {!filtered.length && <Text style={{ textAlign: "center", color: colors.muted, padding: 30 }}>No products match your search.</Text>}
      </ScrollView>}
  </Screen>;
}
