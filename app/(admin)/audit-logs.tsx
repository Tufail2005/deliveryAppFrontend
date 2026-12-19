import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { AdminShell, formatIstDate } from "../../src/components/admin/AdminUi";
import {
  adminFetch,
  type AdminAuditLog,
  type Pagination,
} from "../../src/lib/adminApi";

export default function AdminAuditLogsScreen() {
  const [logs, setLogs] = useState<AdminAuditLog[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [action, setAction] = useState("");
  const [resourceType, setResourceType] = useState("");
  const [adminId, setAdminId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminFetch<{
        success: boolean;
        data: AdminAuditLog[];
        pagination: Pagination;
      }>("/admin/audit-logs", {
        params: {
          page,
          limit: 20,
          action: action.trim() || undefined,
          resourceType: resourceType || undefined,
          adminId: adminId.trim() || undefined,
          startDate: startDate.trim() || undefined,
          endDate: endDate.trim() || undefined,
        },
      });
      setLogs(res.data);
      setPagination(res.pagination);
    } catch (err: any) {
      setError(err.message || "Failed to load audit logs");
    } finally {
      setLoading(false);
    }
  }, [page, action, resourceType, adminId, startDate, endDate]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <AdminShell title="Audit Logs" activeRoute="/(admin)/audit-logs">
      <ScrollView className="flex-1 p-4">
        <View className="mb-4 space-y-2 rounded-xl border border-slate-200 bg-white p-3">
          <View className="flex-row flex-wrap gap-2">
            <TextInput
              value={action}
              onChangeText={(t) => {
                setAction(t);
                setPage(1);
              }}
              placeholder="Action (e.g. RESTAURANT_APPROVED)"
              className="min-w-[180px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
            />
            <TextInput
              value={adminId}
              onChangeText={(t) => {
                setAdminId(t);
                setPage(1);
              }}
              placeholder="Admin ID..."
              className="min-w-[140px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
            />
          </View>
          <View className="flex-row flex-wrap gap-2">
            {["", "RESTAURANT", "RESTAURANT_DOCUMENT", "MENU_ITEM", "DELIVERY_SLAB"].map(
              (rt) => (
                <TouchableOpacity
                  key={rt || "ALL"}
                  onPress={() => {
                    setResourceType(rt);
                    setPage(1);
                  }}
                  className={`rounded-lg px-2.5 py-1 ${
                    resourceType === rt ? "bg-indigo-600" : "bg-slate-100"
                  }`}
                >
                  <Text
                    className={`text-xs font-medium ${
                      resourceType === rt ? "text-white" : "text-slate-700"
                    }`}
                  >
                    {rt || "ALL"}
                  </Text>
                </TouchableOpacity>
              )
            )}
          </View>
          <View className="flex-row gap-2">
            <TextInput
              value={startDate}
              onChangeText={(t) => {
                setStartDate(t);
                setPage(1);
              }}
              placeholder="Start YYYY-MM-DD"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
            />
            <TextInput
              value={endDate}
              onChangeText={(t) => {
                setEndDate(t);
                setPage(1);
              }}
              placeholder="End YYYY-MM-DD"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
            />
          </View>
        </View>

        {error ? (
          <Text className="mb-3 text-xs text-rose-600">{error}</Text>
        ) : null}

        {loading ? (
          <ActivityIndicator size="large" color="#4F46E5" className="my-10" />
        ) : logs.length === 0 ? (
          <Text className="py-10 text-center text-sm text-slate-500">
            No audit log entries found.
          </Text>
        ) : (
          <View className="space-y-3 pb-10">
            {logs.map((log) => (
              <View
                key={log.id}
                className="rounded-xl border border-slate-200 bg-white p-3.5"
              >
                <View className="flex-row items-center justify-between">
                  <Text className="text-xs font-bold text-slate-900">
                    {log.action}
                  </Text>
                  <Text className="text-[11px] text-slate-400">
                    {formatIstDate(log.createdAt)}
                  </Text>
                </View>
                <Text className="mt-1 text-xs text-slate-700">
                  {log.resourceType} · {log.resourceId}
                </Text>
                <Text className="text-[11px] text-slate-500">
                  Admin: {log.adminId}
                </Text>
                {log.reason ? (
                  <Text className="mt-1 text-xs font-medium text-rose-700">
                    Reason: {log.reason}
                  </Text>
                ) : null}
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
      </ScrollView>
    </AdminShell>
  );
}
