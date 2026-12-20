import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { RefreshControl, ScrollView, Text, TouchableOpacity, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import AnalyticsReport from "../../src/components/analytics/AnalyticsReport";
import DateRangeFilter from "../../src/components/analytics/DateRangeFilter";
import { useOrderAnalytics } from "../../src/components/analytics/useOrderAnalytics";
import { DateRange, daysInRange, presetRange } from "../../src/utils/dateRange";

function LoadingSkeleton() {
  const opacity = useSharedValue(0.5);
  useEffect(() => {
    opacity.value = withRepeat(withTiming(1, { duration: 700 }), -1, true);
  }, [opacity]);
  const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View style={pulse}>
      <View className="h-56 rounded-3xl bg-gray-200 mb-4" />
      <View className="flex-row gap-3 mb-4">
        {[0, 1, 2].map((i) => (
          <View key={i} className="flex-1 h-32 rounded-3xl bg-gray-200" />
        ))}
      </View>
      <View className="h-48 rounded-3xl bg-gray-200" />
    </Animated.View>
  );
}

export default function AnalyticsScreen() {
  const router = useRouter();
  const { restaurantId, restaurantName } = useLocalSearchParams<{
    restaurantId: string;
    restaurantName?: string;
  }>();
  const [range, setRange] = useState<DateRange>(() => presetRange("today"));
  const [refreshing, setRefreshing] = useState(false);

  const { data, loading, error, reload } = useOrderAnalytics(
    `${process.env.EXPO_PUBLIC_API_URL}/order/restaurant/${restaurantId}/analytics`,
    range
  );

  const days = daysInRange(range);
  const compareLabel = days === 1 ? "vs previous day" : `vs previous ${days} days`;

  const handleRefresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={{ flex: 1 }} className="flex-1 bg-gray-50">
      <View className="px-6 py-4 bg-white border-b border-gray-100 flex-row items-center gap-4">
        <TouchableOpacity
          onPress={() => router.back()}
          accessibilityLabel="Back"
          className="w-10 h-10 bg-gray-50 rounded-full items-center justify-center"
        >
          <Ionicons name="chevron-back" size={24} color="#0D0D0D" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-2xl font-bold text-text">Sales Analytics</Text>
          {restaurantName && (
            <Text className="text-xs text-text-muted" numberOfLines={1}>
              {restaurantName}
            </Text>
          )}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={["#FF863B"]} />
        }
      >
        <View className="mb-5">
          <DateRangeFilter value={range} onChange={setRange} />
        </View>

        {error && (
          <View className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-4 flex-row items-center justify-between">
            <Text className="text-red-700 text-sm flex-1 pr-3">{error}</Text>
            <TouchableOpacity onPress={reload}>
              <Text className="text-sm font-bold text-primary">Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {!data && loading && <LoadingSkeleton />}

        {data && (
          <View style={{ opacity: loading && !refreshing ? 0.6 : 1 }}>
            <AnalyticsReport data={data} compareLabel={compareLabel} />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
