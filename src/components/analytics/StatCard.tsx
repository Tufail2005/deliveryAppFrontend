import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Text, View } from "react-native";

/** % change vs the previous period. Hidden when there is nothing to compare against. */
export function DeltaBadge({
  current,
  previous,
  onBrand = false,
}: {
  current: number;
  previous: number;
  onBrand?: boolean;
}) {
  if (previous === 0) return null;
  const change = Math.round(((current - previous) / previous) * 100);
  const up = change >= 0;
  const good = up;
  const color = onBrand ? "#FFFFFF" : good ? "#0F8A55" : "#D93636";
  const bg = onBrand ? "rgba(255,255,255,0.2)" : good ? "#E7F7EF" : "#FDECEC";

  return (
    <View
      style={{ backgroundColor: bg }}
      className="flex-row items-center self-start rounded-full px-2 py-0.5"
      accessibilityLabel={`${up ? "Up" : "Down"} ${Math.abs(change)} percent`}
    >
      <Ionicons name={up ? "arrow-up" : "arrow-down"} size={11} color={color} />
      <Text style={{ color }} className="text-[11px] font-bold ml-0.5">
        {Math.abs(change)}%
      </Text>
    </View>
  );
}

interface StatCardProps {
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  tint: string; // icon color; its background is the same color at low opacity
}

export default function StatCard({ label, value, icon, tint }: StatCardProps) {
  return (
    <View className="flex-1 bg-white rounded-3xl p-4 border border-gray-100">
      <View
        style={{ backgroundColor: `${tint}1A` }}
        className="w-9 h-9 rounded-xl items-center justify-center mb-3"
      >
        <Ionicons name={icon} size={18} color={tint} />
      </View>
      <Text className="text-xl font-bold text-text" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text className="text-xs text-text-muted mt-0.5" numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}
