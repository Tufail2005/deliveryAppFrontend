import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  AdminShell,
  StatusBadge,
  formatIstDate,
} from "../../src/components/admin/AdminUi";
import { adminFetch, type AdminDashboardData } from "../../src/lib/adminApi";

export default function AdminDashboardScreen() {
  const router = useRouter();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setErrorStatus(null);
    try {
      const res = await adminFetch<{ success: boolean; data: AdminDashboardData }>(
        "/admin/dashboard",
        {
          params: {
            startDate: startDate.trim() || undefined,
            endDate: endDate.trim() || undefined,
          },
        }
      );
      if (!res?.data) {
        throw new Error("Invalid dashboard response from server.");
      }
      setData(res.data);
    } catch (err: any) {
      setErrorStatus(typeof err?.status === "number" ? err.status : null);
      setError(err.message || "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    void load();
  }, [load]);

  const maxDate = Math.max(
    1,
    ...(data?.registrationsByDate.map((d) => d.count) ?? [1])
  );
  const maxCity = Math.max(
    1,
    ...(data?.distributionByCity.map((c) => c.count) ?? [1])
  );

  return (
    <AdminShell title="Platform Dashboard" activeRoute="/(admin)/dashboard">
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={() => void load()} />
        }
      >
        <View className="mb-4 flex-row flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3">
          <TextInput
            value={startDate}
            onChangeText={setStartDate}
            placeholder="Start YYYY-MM-DD"
            className="min-w-[130px] flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
          />
          <TextInput
            value={endDate}
            onChangeText={setEndDate}
            placeholder="End YYYY-MM-DD"
            className="min-w-[130px] flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
          />
          <TouchableOpacity
            onPress={() => void load()}
            className="rounded-lg bg-indigo-600 px-3 py-1.5"
          >
            <Text className="text-xs font-semibold text-white">Apply</Text>
          </TouchableOpacity>
          {(startDate || endDate) ? (
            <TouchableOpacity
              onPress={() => {
                setStartDate("");
                setEndDate("");
              }}
              className="rounded-lg border border-slate-300 px-3 py-1.5"
            >
              <Text className="text-xs text-slate-600">Clear</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {error ? (
          <View className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-4">
            <Text className="text-sm font-bold text-rose-800">
              {errorStatus === 401 || errorStatus === 403
                ? "Unauthorized Access"
                : "Failed to Load Dashboard"}
            </Text>
            <Text className="mt-1 text-xs text-rose-700">{error}</Text>
            <View className="mt-3 flex-row gap-2">
              <TouchableOpacity
                onPress={() => void load()}
                className="rounded-lg bg-rose-700 px-3.5 py-1.5"
              >
                <Text className="text-xs font-semibold text-white">Retry</Text>
              </TouchableOpacity>
              {errorStatus === 401 || errorStatus === 403 ? (
                <TouchableOpacity
                  onPress={() => router.replace("/(auth)/login")}
                  className="rounded-lg border border-rose-300 bg-white px-3.5 py-1.5"
                >
                  <Text className="text-xs font-semibold text-rose-800">
                    Sign In
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        ) : null}

        {loading && !data ? (
          <View className="my-10 items-center justify-center">
            <ActivityIndicator size="large" color="#4F46E5" />
            <Text className="mt-2 text-xs text-slate-500">
              Loading dashboard...
            </Text>
          </View>
        ) : data ? (
          <View className="gap-4 pb-10">
            {/* KPI Grid */}
            <View className="flex-row flex-wrap gap-3">
              <StatBox
                label="Total Restaurants"
                value={data.restaurants.total}
                sub={`${data.restaurants.rejected} rejected`}
              />
              <StatBox
                label="Approved"
                value={data.restaurants.approved}
                sub={`${data.restaurants.openApproved} open · ${data.restaurants.closedApproved} closed`}
              />
              <StatBox
                label="Pending"
                value={data.restaurants.pending}
                sub="Awaiting review"
                onPress={() => router.push("/(admin)/restaurants?status=PENDING" as any)}
              />
              <StatBox
                label="Suspended"
                value={data.restaurants.suspended}
                sub="Hidden from discovery"
                onPress={() => router.push("/(admin)/restaurants?status=SUSPENDED" as any)}
              />
              <StatBox
                label="Owners"
                value={data.users.totalRestaurantOwners}
                sub="Registered owners"
                onPress={() => router.push("/(admin)/owners" as any)}
              />
              <StatBox
                label="Customers"
                value={data.users.totalCustomers}
                sub="Registered customers"
              />
              <StatBox
                label="Menu Items"
                value={data.menuItems.total}
                sub={`${data.menuItems.available} available`}
              />
              <StatBox
                label="Moderated Items"
                value={data.menuItems.moderated}
                sub="Disabled by admin"
              />
            </View>

            {/* Registrations by Date */}
            <View className="rounded-xl border border-slate-200 bg-white p-4">
              <Text className="mb-3 text-sm font-bold text-slate-900">
                Registrations by Date (IST)
              </Text>
              {data.registrationsByDate.length === 0 ? (
                <Text className="text-xs text-slate-500">
                  No registrations in this range.
                </Text>
              ) : (
                data.registrationsByDate.map((r) => (
                  <View key={r.date} className="mb-2 flex-row items-center gap-2">
                    <Text className="w-24 text-xs text-slate-600">{r.date}</Text>
                    <View className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <View
                        className="h-full rounded-full bg-indigo-600"
                        style={{ width: `${Math.round((r.count / maxDate) * 100)}%` }}
                      />
                    </View>
                    <Text className="w-7 text-right text-xs font-bold text-slate-900">
                      {r.count}
                    </Text>
                  </View>
                ))
              )}
            </View>

            {/* City Distribution */}
            <View className="rounded-xl border border-slate-200 bg-white p-4">
              <Text className="mb-3 text-sm font-bold text-slate-900">
                Distribution by City
              </Text>
              {data.distributionByCity.length === 0 ? (
                <Text className="text-xs text-slate-500">No city data.</Text>
              ) : (
                data.distributionByCity.map((c) => (
                  <View key={c.city} className="mb-2 flex-row items-center gap-2">
                    <Text className="w-28 text-xs font-medium text-slate-700" numberOfLines={1}>
                      {c.city}
                    </Text>
                    <View className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <View
                        className="h-full rounded-full bg-emerald-600"
                        style={{ width: `${Math.round((c.count / maxCity) * 100)}%` }}
                      />
                    </View>
                    <Text className="w-7 text-right text-xs font-bold text-slate-900">
                      {c.count}
                    </Text>
                  </View>
                ))
              )}
            </View>

            {/* Recent Restaurants */}
            <View className="rounded-xl border border-slate-200 bg-white p-4">
              <Text className="mb-2 text-sm font-bold text-slate-900">
                Recently Registered Restaurants
              </Text>
              {data.recentRestaurants.length === 0 ? (
                <Text className="text-xs text-slate-500">
                  No restaurants registered yet.
                </Text>
              ) : (
                data.recentRestaurants.map((r) => (
                  <TouchableOpacity
                    key={r.id}
                    onPress={() => router.push(`/(admin)/restaurant/${r.id}` as any)}
                    className="flex-row items-center justify-between border-t border-slate-100 py-2.5"
                  >
                    <View className="flex-1 pr-2">
                      <Text className="text-sm font-semibold text-indigo-600">
                        {r.name}
                      </Text>
                      <Text className="text-xs text-slate-500">
                        {r.address?.city || "No city"} · {formatIstDate(r.createdAt)}
                      </Text>
                    </View>
                    <StatusBadge status={r.status} />
                  </TouchableOpacity>
                ))
              )}
            </View>

            {/* Recent Admin Activities */}
            <View className="rounded-xl border border-slate-200 bg-white p-4">
              <Text className="mb-2 text-sm font-bold text-slate-900">
                Recent Administrative Activities
              </Text>
              {data.recentAdministrativeActivities.length === 0 ? (
                <Text className="text-xs text-slate-500">
                  No administrative actions recorded yet.
                </Text>
              ) : (
                data.recentAdministrativeActivities.map((log) => (
                  <View key={log.id} className="border-t border-slate-100 py-2.5">
                    <Text className="text-xs font-bold text-slate-900">
                      {log.action}
                    </Text>
                    <Text className="text-xs text-slate-500">
                      {log.resourceType} · {log.resourceId}
                      {log.reason ? ` — "${log.reason}"` : ""}
                    </Text>
                    <Text className="text-[11px] text-slate-400">
                      {formatIstDate(log.createdAt)}
                    </Text>
                  </View>
                ))
              )}
            </View>
          </View>
        ) : !error ? (
          <View className="my-6 items-center rounded-xl border border-slate-200 bg-white p-6">
            <Text className="text-sm font-semibold text-slate-900">
              No dashboard data available
            </Text>
            <Text className="mt-1 text-center text-xs text-slate-500">
              There is nothing to display right now.
            </Text>
            <TouchableOpacity
              onPress={() => void load()}
              className="mt-3 rounded-lg bg-indigo-600 px-4 py-2"
            >
              <Text className="text-xs font-semibold text-white">Refresh</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </ScrollView>
    </AdminShell>
  );
}

function StatBox({
  label,
  value,
  sub,
  onPress,
}: {
  label: string;
  value: number;
  sub: string;
  onPress?: () => void;
}) {
  const Wrapper = onPress ? TouchableOpacity : View;
  return (
    <Wrapper
      onPress={onPress}
      className="min-w-[155px] flex-1 rounded-xl border border-slate-200 bg-white p-3.5"
    >
      <Text className="text-xs font-medium text-slate-500">{label}</Text>
      <Text className="mt-1 text-2xl font-bold text-slate-900">{value}</Text>
      <Text className="mt-0.5 text-[11px] text-slate-500">{sub}</Text>
    </Wrapper>
  );
}
