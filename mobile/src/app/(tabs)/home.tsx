import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Screen, Surface } from "@/components/ui";
import { colors, shadow } from "@/theme";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import ProductCard from "@/components/ProductCard";
import { getCustomerProducts } from "@/services/productService";
import type { Product } from "@/types/product";

const categoryIcons: Record<string, string> = {
  Purifiers: "🚰",
  Filters: "💧",
  Accessories: "🧰",
};

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { userProfile } = useAuth();
  const { add, count } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  useEffect(() => {
    let active = true;

    getCustomerProducts()
      .then((items) => {
        if (active) setProducts(items.filter((item) => item.status === "active"));
      })
      .catch((error) => {
        console.warn("Unable to load featured products:", error);
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoadingProducts(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const categories = [...new Set(products.map((product) => product.category?.trim() || "Products"))].slice(0, 3);
  const firstName = userProfile?.displayName?.trim().split(/\s+/)[0] || "there";

  return (
    <Screen style={{ paddingTop: insets.top + 10, paddingHorizontal: 16 }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 28 }}
      >
        <View style={styles.topBar}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>WELCOME TO AQUA FLOW</Text>
            <Text style={styles.greeting}>Hello, {firstName} 👋</Text>
            <Text style={styles.locationHint}>Pure water starts here.</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Open notifications"
              onPress={() => router.push("/notifications")}
              style={styles.headerIconButton}
            >
              <Text style={styles.headerActionIcon}>🔔</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Open cart, ${count} items`}
              onPress={() => router.push("/(tabs)/cart")}
              style={styles.cartButton}
            >
              <Text style={styles.cartIcon}>🛒</Text>
              {count > 0 && (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>{count > 9 ? "9+" : count}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroOrbLarge} />
          <View style={styles.heroOrbSmall} />
          <View style={styles.heroContent}>
            <View style={styles.heroPill}>
              <Text style={styles.heroPillText}>AQUA FLOW CARE</Text>
            </View>
            <Text style={styles.heroTitle}>
              A healthier sip,{"\n"}every single day.
            </Text>
            <Text style={styles.heroDescription}>
              Discover purifiers, filters and essentials for better water at home.
            </Text>
            <TouchableOpacity
              onPress={() => router.push("/(tabs)/catalogue")}
              style={styles.heroButton}
            >
              <Text style={styles.heroButtonText}>Explore products</Text>
              <Text style={styles.heroButtonArrow}>→</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.heroWatermark}>💧</Text>
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Shop by category</Text>
            <Text style={styles.sectionSubtitle}>Find what your water needs</Text>
          </View>
        </View>

        <View style={styles.categoryRow}>
          {categories.map((category) => (
            <TouchableOpacity
              key={category}
              onPress={() =>
                router.push({
                  pathname: "/(tabs)/catalogue",
                  params: { category },
                })
              }
              style={styles.categoryCard}
            >
              <View style={styles.categoryIconWrap}>
                <Text style={styles.categoryIcon}>{categoryIcons[category] || "💧"}</Text>
              </View>
              <Text style={styles.categoryLabel}>{category}</Text>
              <Text style={styles.categoryArrow}>↗</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Featured products</Text>
            <Text style={styles.sectionSubtitle}>Picked for your everyday care</Text>
          </View>
          <TouchableOpacity onPress={() => router.push("/(tabs)/catalogue")}>
            <Text style={styles.viewAll}>View all  →</Text>
          </TouchableOpacity>
        </View>

        {loadingProducts ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={colors.blue} />
            <Text style={styles.loadingText}>Loading products...</Text>
          </View>
        ) : products.length > 0 ? (
          <View style={styles.productGrid}>
            {products.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} onAdd={add} variant="featured" />
            ))}
          </View>
        ) : (
          <Surface style={styles.emptyProducts}>
            <Text style={styles.emptyProductIcon}>📦</Text>
            <Text style={styles.emptyProductTitle}>Products will appear here</Text>
            <Text style={styles.emptyProductText}>
              We could not load the catalogue right now. Please try the shop again shortly.
            </Text>
            <TouchableOpacity onPress={() => router.push("/(tabs)/catalogue")}>
              <Text style={styles.viewAll}>Open shop  →</Text>
            </TouchableOpacity>
          </Surface>
        )}

        {/* Service booking is deferred for this release. */}
        {/* <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => router.push("/service")}
          style={styles.serviceBanner}
        >
          <View style={styles.serviceIconWrap}>
            <Text style={styles.serviceIcon}>🛠️</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.serviceTitle}>Need a purifier service?</Text>
            <Text style={styles.serviceDescription}>
              Book a maintenance visit in just a few steps.
            </Text>
          </View>
          <Text style={styles.serviceArrow}>→</Text>
        </TouchableOpacity> */}

        <Text style={styles.footerNote}>AQUA FLOW  ·  PURE WATER, PEACE OF MIND</Text>
      </ScrollView>
    </Screen>
  );
}

const styles = {
  topBar: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    marginBottom: 20,
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 10,
    fontWeight: "900" as const,
    letterSpacing: 1.2,
  },
  greeting: {
    color: colors.navy,
    fontSize: 24,
    fontWeight: "900" as const,
    marginTop: 4,
  },
  locationHint: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 3,
  },
  headerActions: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
  },
  headerIconButton: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: colors.surface,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    ...shadow,
  },
  headerActionIcon: { fontSize: 19 },
  cartButton: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: colors.surface,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    ...shadow,
  },
  cartIcon: { fontSize: 20 },
  cartBadge: {
    position: "absolute" as const,
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.orange,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  cartBadgeText: { color: "#fff", fontSize: 9, fontWeight: "900" as const },
  hero: {
    minHeight: 226,
    backgroundColor: colors.navy,
    borderRadius: 25,
    overflow: "hidden" as const,
    marginBottom: 27,
    position: "relative" as const,
    ...shadow,
  },
  heroContent: { padding: 20, zIndex: 2 },
  heroPill: {
    alignSelf: "flex-start" as const,
    borderRadius: 20,
    backgroundColor: "rgba(168,230,240,0.16)",
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  heroPillText: {
    color: "#A8E6F0",
    fontSize: 9,
    fontWeight: "900" as const,
    letterSpacing: 1.1,
  },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 27,
    lineHeight: 33,
    fontWeight: "900" as const,
    marginTop: 13,
  },
  heroDescription: {
    color: "#D6E5EF",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 7,
    maxWidth: "78%" as const,
  },
  heroButton: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    alignSelf: "flex-start" as const,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginTop: 16,
  },
  heroButtonText: { color: colors.navy, fontSize: 12, fontWeight: "900" as const },
  heroButtonArrow: { color: colors.blue, fontSize: 16, marginLeft: 9, fontWeight: "900" as const },
  heroOrbLarge: {
    position: "absolute" as const,
    width: 210,
    height: 210,
    borderRadius: 105,
    right: -90,
    top: -85,
    backgroundColor: "rgba(8,126,173,0.28)",
  },
  heroOrbSmall: {
    position: "absolute" as const,
    width: 145,
    height: 145,
    borderRadius: 73,
    right: -35,
    bottom: -85,
    backgroundColor: "rgba(168,230,240,0.12)",
  },
  heroWatermark: {
    position: "absolute" as const,
    right: 20,
    bottom: 22,
    fontSize: 48,
    opacity: 0.25,
  },
  sectionHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    marginBottom: 13,
  },
  sectionTitle: { color: colors.navy, fontSize: 18, fontWeight: "900" as const },
  sectionSubtitle: { color: colors.muted, fontSize: 11, marginTop: 3 },
  categoryRow: {
    flexDirection: "row" as const,
    gap: 9,
    marginBottom: 27,
  },
  categoryCard: {
    flex: 1,
    minHeight: 112,
    backgroundColor: colors.surface,
    borderRadius: 17,
    padding: 10,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    position: "relative" as const,
    ...shadow,
  },
  categoryIconWrap: {
    width: 43,
    height: 43,
    borderRadius: 15,
    backgroundColor: colors.aqua,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    marginBottom: 8,
  },
  categoryIcon: { fontSize: 22 },
  categoryLabel: { color: colors.navy, fontSize: 10, fontWeight: "900" as const },
  categoryArrow: {
    position: "absolute" as const,
    top: 8,
    right: 10,
    color: colors.blue,
    fontSize: 12,
    fontWeight: "900" as const,
  },
  viewAll: { color: colors.blue, fontSize: 11, fontWeight: "900" as const },
  loadingWrap: { alignItems: "center" as const, paddingVertical: 28 },
  loadingText: { color: colors.muted, fontSize: 11, marginTop: 9 },
  productGrid: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    justifyContent: "space-between" as const,
  },
  emptyProducts: { alignItems: "center" as const, marginBottom: 18 },
  emptyProductIcon: { fontSize: 30, marginBottom: 8 },
  emptyProductTitle: { color: colors.navy, fontSize: 14, fontWeight: "900" as const },
  emptyProductText: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 17,
    textAlign: "center" as const,
    marginTop: 5,
    marginBottom: 10,
  },
  serviceBanner: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: "#EAF6F8",
    borderRadius: 18,
    padding: 14,
    marginTop: 7,
    marginBottom: 22,
  },
  serviceIconWrap: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    alignItems: "center" as const,
    justifyContent: "center" as const,
    marginRight: 11,
  },
  serviceIcon: { fontSize: 22 },
  serviceTitle: { color: colors.navy, fontSize: 12, fontWeight: "900" as const },
  serviceDescription: { color: colors.muted, fontSize: 10, marginTop: 4, lineHeight: 15 },
  serviceArrow: { color: colors.blue, fontSize: 21, fontWeight: "900" as const, marginLeft: 8 },
  footerNote: {
    color: "#9AAAB7",
    fontSize: 8,
    fontWeight: "800" as const,
    letterSpacing: 1,
    textAlign: "center" as const,
  },
};
