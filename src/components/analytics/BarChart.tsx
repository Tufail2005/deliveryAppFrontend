import React, { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

export interface BarDatum {
  key: string;
  label: string;
  value: number;
}

const THEMES = {
  light: { bar: "#FF863B", grid: "#EEF0F2", text: "#3E444E", strong: "#0D0D0D" },
  // For use on a dark or brand-colored background (e.g. the gradient hero card).
  onBrand: {
    bar: "#FFFFFF",
    grid: "rgba(255,255,255,0.18)",
    text: "rgba(255,255,255,0.8)",
    strong: "#FFFFFF",
  },
};

interface BarChartProps {
  data: BarDatum[];
  formatValue: (value: number) => string;
  formatAxis?: (value: number) => string;
  totalLabel?: string;
  height?: number;
  theme?: keyof typeof THEMES;
}

function Bar({ height, color, dimmed }: { height: number; color: string; dimmed: boolean }) {
  const animatedHeight = useSharedValue(0);
  useEffect(() => {
    animatedHeight.value = withTiming(height, { duration: 450 });
  }, [height, animatedHeight]);

  const style = useAnimatedStyle(() => ({ height: animatedHeight.value }));
  return (
    <Animated.View
      style={[
        style,
        {
          width: "100%",
          maxWidth: 22, // keeps bars slim when there are only a few (e.g. 7 days)
          backgroundColor: color,
          opacity: dimmed ? 0.35 : 1,
          borderTopLeftRadius: 4,
          borderTopRightRadius: 4,
        },
      ]}
    />
  );
}

// Single-series bar chart from plain Views. The header shows the total, or the tapped bar's value.
export default function BarChart({
  data,
  formatValue,
  formatAxis = formatValue,
  totalLabel = "Total",
  height = 100,
  theme = "light",
}: BarChartProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const colors = THEMES[theme];

  const max = Math.max(0, ...data.map((d) => d.value));
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const active = selected !== null ? data[selected] : undefined;
  const axisLabels =
    data.length > 2
      ? [0, Math.floor((data.length - 1) / 2), data.length - 1]
      : data.map((_, i) => i);

  return (
    <View>
      <Text style={{ color: colors.text }} className="text-xs font-semibold uppercase tracking-wider">
        {active ? active.label : totalLabel}
      </Text>
      <Text
        style={{ color: colors.strong }}
        className="text-3xl font-bold mt-0.5 mb-3"
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {formatValue(active ? active.value : total)}
      </Text>

      <View style={{ height }}>
        {/* Recessive gridlines at 0, 50% and 100% of the tallest bar */}
        {max > 0 && [1, 0.5].map((f) => (
          <View
            key={f}
            // -7 = half the label height, so the line (centered in this row) sits exactly at the value
            style={{ position: "absolute", left: 0, right: 0, top: height * (1 - f) - 7, height: 14 }}
            className="flex-row items-center"
          >
            <View style={{ flex: 1, height: 1, backgroundColor: colors.grid }} />
            <Text style={{ color: colors.text }} className="text-[10px] ml-2 w-10 text-right">
              {formatAxis(max * f)}
            </Text>
          </View>
        ))}

        {max === 0 ? (
          <View className="flex-1 items-center justify-center">
            <Text style={{ color: colors.text }} className="text-sm font-semibold">
              No sales in this period
            </Text>
          </View>
        ) : (
          <View style={{ height, marginRight: 48 }} className="flex-row items-end">
            {data.map((d, i) => (
              <Pressable
                key={d.key}
                onPress={() => setSelected(i === selected ? null : i)}
                accessibilityLabel={`${d.label}: ${formatValue(d.value)}`}
                style={{
                  flex: 1,
                  height: "100%",
                  justifyContent: "flex-end",
                  alignItems: "center",
                  paddingHorizontal: data.length > 24 ? 1 : 2,
                }}
              >
                <Bar
                  height={d.value > 0 ? Math.max((d.value / max) * height, 4) : 0}
                  color={colors.bar}
                  dimmed={selected !== null && selected !== i}
                />
              </Pressable>
            ))}
          </View>
        )}
      </View>

      <View style={{ height: 1, backgroundColor: colors.grid, marginRight: 48 }} />
      <View style={{ marginRight: 48 }} className="flex-row justify-between mt-2">
        {axisLabels.map((i) => (
          <Text key={data[i].key} style={{ color: colors.text }} className="text-[10px]">
            {data[i].label}
          </Text>
        ))}
      </View>
    </View>
  );
}
