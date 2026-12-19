import { useLocalSearchParams, useRouter } from "expo-router";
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
  ReasonModal,
  StatusBadge,
  formatIstDate,
} from "../../src/components/admin/AdminUi";
import {
  adminFetch,
  type AdminRestaurantListItem,
  type Pagination,
} from "../../src/lib/adminApi";

export default function AdminRestaurantsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ status?: string }>();

  const [items, setItems] = useState<AdminRestaurantListItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState("");
  const [ownerSearch, setOwnerSearch] = useState("");
  const [city, setCity] = useState("");
  const [status, setStatus] = useState(params.status || "");
  const [isOpen, setIsOpen] = useState("");
  const [sortBy, setSortBy] = useState<"createdAt" | "name">("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [rejectTarget, setRejectTarget] =
    useState<AdminRestaurantListItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminFetch<{
        success: boolean;
        data: AdminRestaurantListItem[];
        pagination: Pagination;
      }>("/admin/restaurants", {
        params: {
          page,
          limit: 20,
          search: search.trim() || undefined,
          ownerSearch: ownerSearch.trim() || undefined,
          city: city.trim() || undefined,
          status: status || undefined,
          isOpen: isOpen || undefined,
          sortBy,
          sortOrder,
        },
      });
      setItems(res.data);
      setPagination(res.pagination);
    } catch (err: any) {
      setError(err.message || "Failed to load restaurants");
    } finally {
      setLoading(false);
    }
  }, [page, search, ownerSearch, city, status, isOpen, sortBy, sortOrder]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleApproval = async (
    id: string,
    nextStatus: "APPROVED" | "REJECTED",
    reason?: string
  ) => {
    setSubmitting(true);
    setError("");
    try {
      await adminFetch(`/admin/restaurants/${id}/approval`, {
        method: "PATCH",
        body: { status: nextStatus, ...(reason ? { reason } : {}) },
      });
      setRejectTarget(null);
      await load();
    } catch (err: any) {
      setError(err.message || "Failed to update approval");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminShell title="Restaurants" activeRoute="/(admin)/restaurants">
      <ScrollView className="flex-1 p-4">
        <View className="mb-4 space-y-2 rounded-xl border border-slate-200 bg-white p-3">
          <View className="flex-row flex-wrap gap-2">
            <TextInput
              value={search}
              onChangeText={(t) => {
                setSearch(t);
                setPage(1);
              }}
              placeholder="Search restaurant or owner..."
              className="min-w-[160px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
            />
            <TextInput
              value={ownerSearch}
              onChangeText={(t) => {
                setOwnerSearch(t);
                setPage(1);
              }}
              placeholder="Owner name/phone..."
              className="min-w-[140px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
            />
            <TextInput
              value={city}
              onChangeText={(t) => {
                setCity(t);
                setPage(1);
              }}
              placeholder="City..."
              className="min-w-[110px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
            />
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row gap-2">
              {["", "PENDING", "APPROVED", "REJECTED", "SUSPENDED"].map((s) => (
                <TouchableOpacity
                  key={s || "ALL"}
                  onPress={() => {
                    setStatus(s);
                    setPage(1);
                  }}
                  className={`rounded-lg px-2.5 py-1 ${
                    status === s ? "bg-indigo-600" : "bg-slate-100"
                  }`}
                >
                  <Text
                    className={`text-xs font-medium ${
                      status === s ? "text-white" : "text-slate-700"
                    }`}
                  >
                    {s || "All"}
                  </Text>
                </TouchableOpacity>
              ))}
              {["", "true", "false"].map((o) => (
                <TouchableOpacity
                  key={`open-${o}`}
                  onPress={() => {
                    setIsOpen(o);
                    setPage(1);
                  }}
                  className={`rounded-lg px-2.5 py-1 ${
                    isOpen === o ? "bg-slate-800" : "bg-slate-100"
                  }`}
                >
                  <Text
                    className={`text-xs font-medium ${
                      isOpen === o ? "text-white" : "text-slate-700"
                    }`}
                  >
                    {o === "" ? "Open+Closed" : o === "true" ? "Open" : "Closed"}
                  </Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                onPress={() =>
                  setSortBy((s) => (s === "createdAt" ? "name" : "createdAt"))
                }
                className="rounded-lg bg-slate-100 px-2.5 py-1"
              >
                <Text className="text-xs font-medium text-slate-700">
                  Sort: {sortBy === "createdAt" ? "Date" : "Name"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  setSortOrder((o) => (o === "desc" ? "asc" : "desc"))
                }
                className="rounded-lg bg-slate-100 px-2.5 py-1"
              >
                <Text className="text-xs font-medium text-slate-700">
                  {sortOrder.toUpperCase()}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>

        {error ? (
          <Text className="mb-3 text-xs text-rose-600">{error}</Text>
        ) : null}

        {loading ? (
          <ActivityIndicator size="large" color="#4F46E5" className="my-10" />
        ) : items.length === 0 ? (
          <Text className="py-10 text-center text-sm text-slate-500">
            No restaurants match your filters.
          </Text>
        ) : (
          <View className="space-y-3 pb-10">
            {items.map((r) => (
              <View
                key={r.id}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <View className="flex-row items-start justify-between gap-2">
                  <TouchableOpacity
                    onPress={() =>
                      router.push(`/(admin)/restaurant/${r.id}` as any)
                    }
                    className="flex-1"
                  >
                    <Text className="text-base font-bold text-indigo-600">
                      {r.name}
                    </Text>
                    <Text className="text-xs text-slate-600">
                      {r.city || "No city"} ·{" "}
                      {r.address?.street || "No address"}
                    </Text>
                    <Text className="mt-0.5 text-xs text-slate-500">
                      Owner:{" "}
                      {r.owner
                        ? `${r.owner.name || "Unnamed"} (${r.owner.phone})`
                        : "Orphaned / Missing Owner"}
                    </Text>
                    <Text className="mt-0.5 text-[11px] text-slate-400">
                      {r.menuItemCount} items · {r.isOpen ? "Open" : "Closed"} ·{" "}
                      {formatIstDate(r.createdAt)}
                    </Text>
                  </TouchableOpacity>
                  <StatusBadge status={r.status} />
                </View>

                <View className="mt-3 flex-row flex-wrap gap-2">
                  <TouchableOpacity
                    onPress={() =>
                      router.push(`/(admin)/restaurant/${r.id}` as any)
                    }
                    className="rounded-lg border border-slate-300 px-3 py-1.5"
                  >
                    <Text className="text-xs font-semibold text-slate-700">
                      Inspect
                    </Text>
                  </TouchableOpacity>
                  {r.status === "PENDING" ? (
                    <>
                      <TouchableOpacity
                        disabled={submitting}
                        onPress={() => void handleApproval(r.id, "APPROVED")}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5"
                      >
                        <Text className="text-xs font-semibold text-white">
                          Approve
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        disabled={submitting}
                        onPress={() => setRejectTarget(r)}
                        className="rounded-lg bg-rose-600 px-3 py-1.5"
                      >
                        <Text className="text-xs font-semibold text-white">
                          Reject
                        </Text>
                      </TouchableOpacity>
                    </>
                  ) : null}
                  {r.status === "SUSPENDED" ? (
                    <TouchableOpacity
                      disabled={submitting}
                      onPress={() => void handleApproval(r.id, "APPROVED")}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5"
                    >
                      <Text className="text-xs font-semibold text-white">
                        Reinstate
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            ))}

            <View className="flex-row items-center justify-between pt-2">
              <TouchableOpacity
                disabled={page <= 1}
                onPress={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5"
              >
                <Text className="text-xs font-medium text-slate-700">Prev</Text>
              </TouchableOpacity>
              <Text className="text-xs text-slate-600">
                Page {pagination.page} of {Math.max(1, pagination.totalPages)} (
                {pagination.total})
              </Text>
              <TouchableOpacity
                disabled={page >= pagination.totalPages}
                onPress={() => setPage((p) => p + 1)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5"
              >
                <Text className="text-xs font-medium text-slate-700">Next</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <ReasonModal
          visible={Boolean(rejectTarget)}
          title={`Reject ${rejectTarget?.name ?? ""}`}
          description="Provide a reason so the owner can fix and resubmit."
          confirmLabel="Confirm Rejection"
          submitting={submitting}
          onCancel={() => setRejectTarget(null)}
          onConfirm={(reason) => {
            if (rejectTarget) {
              void handleApproval(rejectTarget.id, "REJECTED", reason);
            }
          }}
        />
      </ScrollView>
    </AdminShell>
  );
}
