import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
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
import {
  adminFetch,
  type AdminOwnerDetail,
  type AdminOwnerListItem,
  type Pagination,
} from "../../src/lib/adminApi";

export default function AdminOwnersScreen() {
  const router = useRouter();
  const [owners, setOwners] = useState<AdminOwnerListItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<AdminOwnerDetail | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminFetch<{
        success: boolean;
        data: AdminOwnerListItem[];
        pagination: Pagination;
      }>("/admin/restaurant-owners", {
        params: { page, limit: 20, search: search.trim() || undefined },
      });
      setOwners(res.data);
      setPagination(res.pagination);
    } catch (err: any) {
      setError(err.message || "Failed to load owners");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    void load();
  }, [load]);

  const loadOwnerDetail = async (id: string) => {
    try {
      const res = await adminFetch<{ success: boolean; data: AdminOwnerDetail }>(
        `/admin/restaurant-owners/${id}`
      );
      setSelected(res.data);
    } catch (err: any) {
      setError(err.message || "Failed to load owner details");
    }
  };

  return (
    <AdminShell title="Owner Directory" activeRoute="/(admin)/owners">
      <ScrollView className="flex-1 p-4">
        <View className="mb-4 rounded-xl border border-slate-200 bg-white p-3">
          <TextInput
            value={search}
            onChangeText={(t) => {
              setSearch(t);
              setPage(1);
            }}
            placeholder="Search owner by name or phone..."
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
          />
        </View>

        {error ? (
          <Text className="mb-3 text-xs text-rose-600">{error}</Text>
        ) : null}

        {selected ? (
          <View className="mb-4 rounded-xl border border-indigo-200 bg-indigo-50 p-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-sm font-bold text-slate-900">
                {selected.name || "Unnamed Owner"} ({selected.phone})
              </Text>
              <TouchableOpacity onPress={() => setSelected(null)}>
                <Text className="text-xs font-semibold text-indigo-700">
                  Close
                </Text>
              </TouchableOpacity>
            </View>
            <Text className="text-xs text-slate-600">
              Registered {formatIstDate(selected.createdAt)}
            </Text>
            <View className="mt-2 space-y-1.5">
              {selected.restaurants.map((r) => (
                <TouchableOpacity
                  key={r.id}
                  onPress={() =>
                    router.push(`/(admin)/restaurant/${r.id}` as any)
                  }
                  className="flex-row items-center justify-between rounded-lg bg-white p-2.5"
                >
                  <Text className="text-xs font-semibold text-indigo-600">
                    {r.name} ({r.address?.city || "No city"})
                  </Text>
                  <StatusBadge status={r.status} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : null}

        {loading ? (
          <ActivityIndicator size="large" color="#4F46E5" className="my-10" />
        ) : owners.length === 0 ? (
          <Text className="py-10 text-center text-sm text-slate-500">
            No restaurant owners found.
          </Text>
        ) : (
          <View className="space-y-3 pb-10">
            {owners.map((o) => (
              <View
                key={o.id}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="text-sm font-bold text-slate-900">
                      {o.name || "Unnamed Owner"}
                    </Text>
                    <Text className="text-xs text-slate-600">
                      {o.phone} · {formatIstDate(o.createdAt)}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => void loadOwnerDetail(o.id)}
                    className="rounded-lg border border-slate-300 px-3 py-1"
                  >
                    <Text className="text-xs font-semibold text-slate-700">
                      Details
                    </Text>
                  </TouchableOpacity>
                </View>
                <View className="mt-2 flex-row flex-wrap gap-1.5">
                  {o.restaurants.map((r) => (
                    <TouchableOpacity
                      key={r.id}
                      onPress={() =>
                        router.push(`/(admin)/restaurant/${r.id}` as any)
                      }
                      className="flex-row items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1"
                    >
                      <Text className="text-xs font-medium text-slate-700">
                        {r.name}
                      </Text>
                      <StatusBadge status={r.status} />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ))}

            <View className="flex-row items-center justify-between pt-2">
              <TouchableOpacity
                disabled={page <= 1}
                onPress={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5"
              >
                <Text className="text-xs">Prev</Text>
              </TouchableOpacity>
              <Text className="text-xs text-slate-600">
                Page {pagination.page} / {Math.max(1, pagination.totalPages)}
              </Text>
              <TouchableOpacity
                disabled={page >= pagination.totalPages}
                onPress={() => setPage((p) => p + 1)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5"
              >
                <Text className="text-xs">Next</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </AdminShell>
  );
}
