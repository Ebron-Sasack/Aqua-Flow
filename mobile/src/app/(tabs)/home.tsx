import React from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { Screen, Surface } from "@/components/ui";
import { colors } from "@/theme";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { demoProducts } from "@/data/demoProducts";
import ProductCard from "@/components/ProductCard";

export default function HomeScreen() {
  const { userProfile } = useAuth();
  const { add } = useCart();
  return <Screen style={{ paddingTop: 8 }}>
    <ScrollView showsVerticalScrollIndicator={false}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <View><Text style={{ color: colors.muted, fontSize: 12 }}>GOOD TO SEE YOU</Text><Text style={{ color: colors.navy, fontSize: 21, fontWeight: "900" }}>{userProfile?.displayName?.split(" ")[0] || "Customer"} 👋</Text></View>
        <Text style={{ fontSize: 30 }}>💧</Text>
      </View>
      <Surface style={{ backgroundColor: colors.navy, padding: 20, marginBottom: 22 }}>
        <Text style={{ color: "#A8E6F0", fontWeight: "800", fontSize: 11, letterSpacing: 1 }}>AQUA FLOW CARE</Text>
        <Text style={{ color: "#fff", fontSize: 25, fontWeight: "900", marginTop: 9, lineHeight: 31 }}>A healthier sip,{`\n`}every single day.</Text>
        <Text style={{ color: "#D6E5EF", fontSize: 12, marginTop: 8, lineHeight: 19 }}>Explore water purifiers, replacement filters and reliable service.</Text>
        <TouchableOpacity onPress={() => router.push("/(tabs)/catalogue")} style={{ alignSelf: "flex-start", backgroundColor: "#fff", borderRadius: 10, paddingHorizontal: 15, paddingVertical: 11, marginTop: 17 }}>
          <Text style={{ color: colors.navy, fontWeight: "900" }}>Explore products  →</Text>
        </TouchableOpacity>
      </Surface>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 12 }}>
        <Text style={{ fontSize: 18, fontWeight: "900", color: colors.navy }}>Shop by category</Text>
      </View>
      <View style={{ flexDirection: "row", gap: 9, marginBottom: 23 }}>
        {["Purifiers", "Filters", "Accessories"].map((category, i) => <TouchableOpacity key={category} onPress={() => router.push({ pathname: "/(tabs)/catalogue", params: { category } })} style={{ flex: 1, backgroundColor: "#fff", paddingVertical: 15, borderRadius: 13, alignItems: "center" }}>
          <Text style={{ fontSize: 23 }}>{["🚰", "🧊", "🧰"][i]}</Text><Text style={{ color: colors.navy, fontSize: 10, fontWeight: "800", marginTop: 6 }}>{category}</Text>
        </TouchableOpacity>)}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <Text style={{ fontSize: 18, fontWeight: "900", color: colors.navy }}>Featured products</Text>
        <TouchableOpacity onPress={() => router.push("/(tabs)/catalogue")}><Text style={{ color: colors.blue, fontWeight: "800", fontSize: 12 }}>View all</Text></TouchableOpacity>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }}>
        {demoProducts.slice(0, 4).map((product) => <ProductCard key={product.id} product={product} onAdd={add} />)}
      </View>
      <Surface style={{ marginBottom: 20, flexDirection: "row", alignItems: "center" }}>
        <Text style={{ fontSize: 30, marginRight: 12 }}>🛠️</Text>
        <View style={{ flex: 1 }}><Text style={{ color: colors.navy, fontWeight: "900" }}>Need purifier service?</Text><Text style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>Book a maintenance visit in a few steps.</Text></View>
        <TouchableOpacity onPress={() => router.push("/service")}><Text style={{ color: colors.blue, fontWeight: "900" }}>Book →</Text></TouchableOpacity>
      </Surface>
    </ScrollView>
  </Screen>;
}
