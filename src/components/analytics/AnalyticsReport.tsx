import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { MONTHS, formatDateKey } from "../../utils/dateRange";
import BarChart from "./BarChart";
import StackedBar from "./StackedBar";
import StatCard, { DeltaBadge } from "./StatCard";

// Response of GET /order/restaurant/:id/analytics (backend: src/lib/orderAnalytics.ts)
interface Summary {
  totalOrders: number;
  cancelledOrders: number;
  netSales: number;
  avgOrderValue: number;
}
export interface OrderAnalytics {
  unit: "hour" | "day" | "month";
  summary: Summary;
  previousSummary: Summary;
  trend: { bucket: string; orders: number; sales: number }[];
  topItems: { id: string; name: string; qty: number; revenue: number }[];
  statusBreakdown: Record<string, number>;
}

export const formatINR = (amount: number) =>
  `₹${amount.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

const formatCompactINR = (amount: number) => {
  if (amount >= 100000) return `₹${+(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `₹${+(amount / 1000).toFixed(1)}k`;
  return `₹${Math.round(amount)}`;
};

// Validated palette (dataviz validator, light mode); always shown with labels + counts.
const STATUS_GROUPS = [
  { key: "delivered", label: "Delivered", color: "#0FA968", statuses: ["DELIVERED"] },
  {
    key: "active",
    label: "In progress",
    color: "#0D9DD4",
    statuses: ["PENDING", "ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY"],
  },
  { key: "cancelled", label: "Cancelled", color: "#E5484D", statuses: ["CANCELLED"] },
];

// Bucket keys: hour "2026-12-19 14", day "2026-12-19", month "2026-12"
const bucketLabel = (bucket: string, unit: OrderAnalytics["unit"]) => {
  if (unit === "hour") {
    const hour = Number(bucket.slice(11));
    return `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}`;
  }
  if (unit === "day") return formatDateKey(bucket);
  return `${MONTHS[Number(bucket.slice(5, 7)) - 1]} '${bucket.slice(2, 4)}`;
};

export function Section({
  title,
  subtitle,
  index = 0,
  children,
}: {
  title: string;
  subtitle?: string;
  index?: number; // staggers the entrance animation
  children: React.ReactNode;
}) {
  return (
    <Animated.View
      entering={FadeInDown.duration(400).delay(index * 70)}
      className="bg-white rounded-3xl p-5 border border-gray-100 mb-4"
    >
      <Text className="text-base font-bold text-text">{title}</Text>
      {subtitle && <Text className="text-xs text-text-muted mt-0.5">{subtitle}</Text>}
      <View className="mt-4">{children}</View>
    </Animated.View>
  );
}

function Insight({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View className="flex-1 flex-row items-center bg-white rounded-2xl p-3 border border-gray-100">
      <View className="w-8 h-8 rounded-full bg-primary/10 items-center justify-center mr-2.5">
        <Ionicons name={icon} size={16} color="#FF863B" />
      </View>
      <View className="flex-1">
        <Text className="text-[11px] text-text-muted">{label}</Text>
        <Text className="text-sm font-bold text-text" numberOfLines={1}>
          {value}
        </Text>
      </View>
    </View>
  );
}

interface AnalyticsReportProps {
  data: OrderAnalytics;
  compareLabel: string; // e.g. "vs previous 7 days"
}

export default function AnalyticsReport({ data, compareLabel }: AnalyticsReportProps) {
  const [metric, setMetric] = useState<"sales" | "orders">("sales");
  const { summary, previousSummary } = data;
  const hasOrders = summary.totalOrders > 0;

  const busiest = data.trend.reduce(
    (best, t) => (t.orders > best.orders ? t : best),
    data.trend[0]
  );
  const unitWord = data.unit === "hour" ? "hour" : data.unit === "day" ? "day" : "month";

  return (
    <View>
      {/* Hero: headline number + trend, on the brand gradient */}
      <Animated.View entering={FadeInDown.duration(400)} className="mb-4">
        <LinearGradient
          colors={["#FF9A52", "#F55002"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ borderRadius: 24, padding: 16 }}
        >
          <View className="flex-row justify-between items-center mb-3">
            <View
              className="flex-row rounded-full p-1"
              style={{ backgroundColor: "rgba(255,255,255,0.18)" }}
            >
              {(["sales", "orders"] as const).map((m) => (
                <TouchableOpacity
                  key={m}
                  onPress={() => setMetric(m)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: metric === m }}
                  className={`px-3.5 py-1.5 rounded-full ${metric === m ? "bg-white" : ""}`}
                >
                  <Text
                    className="text-xs font-bold"
                    style={{ color: metric === m ? "#F55002" : "#FFFFFF" }}
                  >
                    {m === "sales" ? "Sales" : "Orders"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <View className="items-end">
              <DeltaBadge
                onBrand
                current={metric === "sales" ? summary.netSales : summary.totalOrders}
                previous={metric === "sales" ? previousSummary.netSales : previousSummary.totalOrders}
              />
              {(metric === "sales" ? previousSummary.netSales : previousSummary.totalOrders) > 0 && (
                <Text className="text-[10px] mt-1" style={{ color: "rgba(255,255,255,0.8)" }}>
                  {compareLabel}
                </Text>
              )}
            </View>
          </View>

          <BarChart
            key={`${metric}-${data.trend[0]?.bucket}-${data.trend.length}`}
            theme="onBrand"
            totalLabel={metric === "sales" ? "Net sales" : "Total orders"}
            data={data.trend.map((t) => ({
              key: t.bucket,
              label: bucketLabel(t.bucket, data.unit),
              value: t[metric],
            }))}
            formatValue={metric === "sales" ? formatINR : (n) => `${n}`}
            // Order counts are whole numbers; skip fractional gridline labels like 0.5
            formatAxis={metric === "sales" ? formatCompactINR : (n) => (Number.isInteger(n) ? `${n}` : "")}
          />
        </LinearGradient>
      </Animated.View>

      {/* KPI tiles */}
      <Animated.View entering={FadeInDown.duration(400).delay(70)} className="flex-row gap-3 mb-4">
        <StatCard
          label="Orders"
          value={String(summary.totalOrders)}
          icon="receipt-outline"
          tint="#0D9DD4"
        />
        <StatCard
          label="Avg. order"
          value={formatINR(summary.avgOrderValue)}
          icon="pricetag-outline"
          tint="#A753F3"
        />
        <StatCard
          label="Cancelled"
          value={String(summary.cancelledOrders)}
          icon="close-circle-outline"
          tint="#E5484D"
        />
      </Animated.View>

      {hasOrders ? (
        <>
          <Animated.View
            entering={FadeInDown.duration(400).delay(140)}
            className="flex-row gap-3 mb-4"
          >
            <Insight
              icon="flame-outline"
              label={`Busiest ${unitWord}`}
              value={busiest ? bucketLabel(busiest.bucket, data.unit) : "—"}
            />
            <Insight
              icon="star-outline"
              label="Best seller"
              value={data.topItems[0]?.name ?? "—"}
            />
          </Animated.View>


          <Section title="Order status" subtitle={`${summary.totalOrders} order${summary.totalOrders === 1 ? "" : "s"}`} index={3}>
            <StackedBar
              segments={STATUS_GROUPS.map((g) => ({
                key: g.key,
                label: g.label,
                color: g.color,
                value: g.statuses.reduce((n, s) => n + (data.statusBreakdown[s] ?? 0), 0),
              }))}
            />
          </Section>
        </>
      ) : (
        <Animated.View
          entering={FadeInDown.duration(400).delay(140)}
          className="items-center bg-white rounded-3xl py-10 px-6 border border-gray-100"
        >
          <View className="w-14 h-14 rounded-full bg-primary/10 items-center justify-center mb-3">
            <Ionicons name="bar-chart-outline" size={26} color="#FF863B" />
          </View>
          <Text className="text-base font-bold text-text">No orders in this period</Text>
          <Text className="text-sm text-text-muted text-center mt-1">
            Try a wider date range to see your trends.
          </Text>
        </Animated.View>
      )}
    </View>
  );
}
