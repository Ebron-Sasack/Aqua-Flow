import React from "react";
import { ActivityIndicator, Text, TextInput, TouchableOpacity, View, type TextInputProps, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, shadow } from "@/theme";

export function Screen({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const insets = useSafeAreaInsets();
  return <View style={[{ flex: 1, backgroundColor: colors.background, paddingHorizontal: 16, paddingTop: insets.top + 10, paddingBottom: 10 }, style]}>{children}</View>;
}
export function Heading({ title, subtitle }: { title: string; subtitle?: string }) {
  return <View style={{ marginBottom: 18 }}>
    <Text style={{ fontSize: 25, fontWeight: "800", color: colors.navy }}>{title}</Text>
    {!!subtitle && <Text style={{ color: colors.muted, marginTop: 5, fontSize: 13 }}>{subtitle}</Text>}
  </View>;
}
export function Button({ title, onPress, disabled, loading, secondary }: {
  title: string; onPress: () => void; disabled?: boolean; loading?: boolean; secondary?: boolean;
}) {
  return <TouchableOpacity onPress={onPress} disabled={disabled || loading}
    style={{ backgroundColor: secondary ? colors.aqua : colors.blue, borderRadius: 13, paddingVertical: 15, alignItems: "center", opacity: disabled ? 0.55 : 1 }}>
    {loading ? <ActivityIndicator color={secondary ? colors.blue : "#fff"} /> :
      <Text style={{ color: secondary ? colors.blueDark : "#fff", fontWeight: "800", fontSize: 15 }}>{title}</Text>}
  </TouchableOpacity>;
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return <View style={{ marginBottom: 13 }}>
    <Text style={{ color: colors.text, fontWeight: "700", fontSize: 12, marginBottom: 7 }}>{label}</Text>
    <TextInput placeholderTextColor="#9AA8B5" {...props}
      style={[{ backgroundColor: "#fff", borderColor: colors.border, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, color: colors.text, fontSize: 14 }, props.style]} />
  </View>;
}
export function Surface({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[{ backgroundColor: "#fff", borderRadius: 17, padding: 15, ...shadow }, style]}>{children}</View>;
}
export function EmptyState({ icon, title, detail }: { icon: string; title: string; detail: string }) {
  return <View style={{ alignItems: "center", padding: 30 }}>
    <Text style={{ fontSize: 42, marginBottom: 12 }}>{icon}</Text>
    <Text style={{ fontSize: 17, fontWeight: "800", color: colors.navy }}>{title}</Text>
    <Text style={{ color: colors.muted, textAlign: "center", marginTop: 7, lineHeight: 20 }}>{detail}</Text>
  </View>;
}
