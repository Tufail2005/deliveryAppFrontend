import React from "react";
import { Text, View } from "react-native";

export interface Segment {
  key: string;
  label: string;
  value: number;
  color: string;
}

// Part-to-whole bar with a 2px gap between segments, plus a labelled legend (never color alone).
export default function StackedBar({ segments }: { segments: Segment[] }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const visible = segments.filter((s) => s.value > 0);

  return (
    <View>
      <View className="h-3 flex-row" style={{ gap: 2 }}>
        {visible.map((s, i) => (
          <View
            key={s.key}
            style={{
              flex: s.value,
              backgroundColor: s.color,
              borderTopLeftRadius: i === 0 ? 6 : 0,
              borderBottomLeftRadius: i === 0 ? 6 : 0,
              borderTopRightRadius: i === visible.length - 1 ? 6 : 0,
              borderBottomRightRadius: i === visible.length - 1 ? 6 : 0,
            }}
          />
        ))}
      </View>

      <View className="mt-4">
        {segments.map((s, i) => (
          <View
            key={s.key}
            className={`flex-row items-center py-2.5 ${i > 0 ? "border-t border-gray-50" : ""}`}
          >
            <View className="w-2.5 h-2.5 rounded-full mr-3" style={{ backgroundColor: s.color }} />
            <Text className="flex-1 text-sm text-text">{s.label}</Text>
            <Text className="text-sm font-bold text-text w-10 text-right">{s.value}</Text>
            <Text className="text-xs text-text-muted w-12 text-right">
              {total > 0 ? Math.round((s.value / total) * 100) : 0}%
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
