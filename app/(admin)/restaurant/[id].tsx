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
} from "../../../src/components/admin/AdminUi";
import {
  adminFetch,
  type AdminMenuItem,
  type AdminRestaurantDetail,
  type Pagination,
  type RestaurantDocument,
} from "../../../src/lib/adminApi";

export default function AdminRestaurantDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [restaurant, setRestaurant] = useState<AdminRestaurantDetail | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [tab, setTab] = useState<"overview" | "menu" | "documents">("overview");
  const [modalAction, setModalAction] = useState<
    "REJECTED" | "SUSPENDED" | null
  >(null);

  // Menu tab state
  const [menuItems, setMenuItems] = useState<AdminMenuItem[]>([]);
  const [menuPagination, setMenuPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [menuSearch, setMenuSearch] = useState("");
  const [menuModeration, setMenuModeration] = useState("");
  const [menuVeg, setMenuVeg] = useState("");
  const [menuAvail, setMenuAvail] = useState("");
  const [menuSortBy, setMenuSortBy] = useState<"createdAt" | "price">(
    "createdAt"
  );
  const [menuPage, setMenuPage] = useState(1);
  const [menuLoading, setMenuLoading] = useState(false);
  const [disableItemTarget, setDisableItemTarget] =
    useState<AdminMenuItem | null>(null);

  // Document tab state
  const [rejectDocTarget, setRejectDocTarget] =
    useState<RestaurantDocument | null>(null);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const res = await adminFetch<{
        success: boolean;
        data: AdminRestaurantDetail;
      }>(`/admin/restaurants/${id}`);
      setRestaurant(res.data);
    } catch (err: any) {
      setError(err.message || "Failed to load restaurant");
    } finally {
      setLoading(false);
    }
  }, [id]);

  const loadMenu = useCallback(async () => {
    if (!id) return;
    setMenuLoading(true);
    try {
      const res = await adminFetch<{
        success: boolean;
        data: AdminMenuItem[];
        pagination: Pagination;
      }>(`/admin/restaurants/${id}/menu-items`, {
        params: {
          page: menuPage,
          limit: 20,
          search: menuSearch.trim() || undefined,
          moderationStatus: menuModeration || undefined,
          isVeg: menuVeg || undefined,
          isAvailable: menuAvail || undefined,
          sortBy: menuSortBy,
          sortOrder: "desc",
        },
      });
      setMenuItems(res.data);
      setMenuPagination(res.pagination);
    } catch (err: any) {
      setError(err.message || "Failed to load menu");
    } finally {
      setMenuLoading(false);
    }
  }, [id, menuPage, menuSearch, menuModeration, menuVeg, menuAvail, menuSortBy]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    if (tab === "menu") void loadMenu();
  }, [tab, loadMenu]);

  const handleApproval = async (
    status: "APPROVED" | "REJECTED" | "SUSPENDED",
    reason?: string
  ) => {
    if (!id) return;
    setSubmitting(true);
    setError("");
    try {
      await adminFetch(`/admin/restaurants/${id}/approval`, {
        method: "PATCH",
        body: { status, ...(reason ? { reason } : {}) },
      });
      setModalAction(null);
      await loadDetail();
    } catch (err: any) {
      setError(err.message || "Failed to update approval");
    } finally {
      setSubmitting(false);
    }
  };

  const handleModerateItem = async (
    menuItemId: string,
    action: "DISABLE" | "RESTORE",
    reason?: string
  ) => {
    setSubmitting(true);
    setError("");
    try {
      await adminFetch(`/admin/menu-items/${menuItemId}/moderation`, {
        method: "PATCH",
        body: { action, ...(reason ? { reason } : {}) },
      });
      setDisableItemTarget(null);
      await Promise.all([loadMenu(), loadDetail()]);
    } catch (err: any) {
      setError(err.message || "Failed to moderate item");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewDoc = async (
    docId: string,
    status: "APPROVED" | "REJECTED",
    reason?: string
  ) => {
    if (!id) return;
    setSubmitting(true);
    setError("");
    try {
      await adminFetch(`/admin/restaurants/${id}/documents/${docId}/review`, {
        method: "PATCH",
        body: { status, ...(reason ? { reason } : {}) },
      });
      setRejectDocTarget(null);
      await loadDetail();
    } catch (err: any) {
      setError(err.message || "Failed to review document");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminShell title="Restaurant Detail" activeRoute="/(admin)/restaurants">
      <ScrollView className="flex-1 p-4">
        <TouchableOpacity
          onPress={() => router.back()}
          className="mb-3 self-start"
        >
          <Text className="text-xs font-semibold text-indigo-600">
            ← Back to Restaurants
          </Text>
        </TouchableOpacity>

        {error ? (
          <View className="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-3">
            <Text className="text-xs text-rose-700">{error}</Text>
          </View>
        ) : null}

        {loading || !restaurant ? (
          <ActivityIndicator size="large" color="#4F46E5" className="my-10" />
        ) : (
          <View className="space-y-4 pb-10">
            {/* Header Card */}
            <View className="rounded-xl border border-slate-200 bg-white p-4">
              <View className="flex-row flex-wrap items-center justify-between gap-2">
                <Text className="text-xl font-bold text-slate-900">
                  {restaurant.name}
                </Text>
                <StatusBadge status={restaurant.status} />
              </View>
              <Text className="mt-1 text-xs text-slate-500">
                {restaurant.isOpen ? "Open" : "Closed"} ·{" "}
                {restaurant.isVerified ? "Verified" : "Unverified"} ·{" "}
                {formatIstDate(restaurant.createdAt)}
              </Text>

              <View className="mt-3 flex-row flex-wrap gap-2">
                {restaurant.status === "PENDING" ? (
                  <>
                    <TouchableOpacity
                      disabled={submitting}
                      onPress={() => void handleApproval("APPROVED")}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5"
                    >
                      <Text className="text-xs font-semibold text-white">
                        Approve
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      disabled={submitting}
                      onPress={() => setModalAction("REJECTED")}
                      className="rounded-lg bg-rose-600 px-3 py-1.5"
                    >
                      <Text className="text-xs font-semibold text-white">
                        Reject
                      </Text>
                    </TouchableOpacity>
                  </>
                ) : null}
                {restaurant.status === "APPROVED" ? (
                  <TouchableOpacity
                    disabled={submitting}
                    onPress={() => setModalAction("SUSPENDED")}
                    className="rounded-lg bg-rose-600 px-3 py-1.5"
                  >
                    <Text className="text-xs font-semibold text-white">
                      Suspend
                    </Text>
                  </TouchableOpacity>
                ) : null}
                {restaurant.status === "SUSPENDED" ? (
                  <TouchableOpacity
                    disabled={submitting}
                    onPress={() => void handleApproval("APPROVED")}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5"
                  >
                    <Text className="text-xs font-semibold text-white">
                      Reinstate
                    </Text>
                  </TouchableOpacity>
                ) : null}
                {restaurant.status === "REJECTED" ? (
                  <Text className="text-xs text-amber-700">
                    Awaiting owner resubmission
                  </Text>
                ) : null}
              </View>
            </View>

            {/* Tabs */}
            <View className="flex-row gap-2">
              {(
                [
                  ["overview", "Overview"],
                  ["menu", `Menu (${restaurant.menuSummary.total})`],
                  ["documents", `Docs (${restaurant.documents.length})`],
                ] as const
              ).map(([k, label]) => (
                <TouchableOpacity
                  key={k}
                  onPress={() => setTab(k)}
                  className={`rounded-lg px-3 py-2 ${
                    tab === k
                      ? "bg-indigo-600"
                      : "border border-slate-200 bg-white"
                  }`}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      tab === k ? "text-white" : "text-slate-700"
                    }`}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {tab === "overview" ? (
              <View className="space-y-4">
                <View className="rounded-xl border border-slate-200 bg-white p-4">
                  <Text className="text-sm font-bold text-slate-900">
                    Address & Owner
                  </Text>
                  <Text className="mt-1 text-xs text-slate-600">
                    {restaurant.address
                      ? `${restaurant.address.street}, ${restaurant.address.city}, ${restaurant.address.state} ${restaurant.address.zipCode}`
                      : "No address"}
                  </Text>
                  {restaurant.owner ? (
                    <Text className="mt-1 text-xs text-slate-700">
                      Owner: {restaurant.owner.name || "Unnamed"} (
                      {restaurant.owner.phone})
                    </Text>
                  ) : (
                    <Text className="mt-1 text-xs italic text-amber-700">
                      Orphaned record: owner user not found.
                    </Text>
                  )}
                  {restaurant.rejectionReason ? (
                    <Text className="mt-2 text-xs text-rose-700">
                      Rejection Reason: {restaurant.rejectionReason}
                    </Text>
                  ) : null}
                  {restaurant.suspensionReason ? (
                    <Text className="mt-2 text-xs text-rose-700">
                      Suspension Reason: {restaurant.suspensionReason}
                    </Text>
                  ) : null}
                </View>

                <View className="rounded-xl border border-slate-200 bg-white p-4">
                  <Text className="mb-2 text-sm font-bold text-slate-900">
                    Approval & Suspension History
                  </Text>
                  {restaurant.statusHistory.length === 0 ? (
                    <Text className="text-xs text-slate-500">
                      No transitions recorded yet.
                    </Text>
                  ) : (
                    restaurant.statusHistory.map((h) => (
                      <View
                        key={h.id}
                        className="border-t border-slate-100 py-2"
                      >
                        <Text className="text-xs font-semibold text-slate-900">
                          {h.previousStatus} → {h.newStatus}
                        </Text>
                        {h.reason ? (
                          <Text className="text-xs text-slate-600">
                            Reason: {h.reason}
                          </Text>
                        ) : null}
                        <Text className="text-[11px] text-slate-400">
                          {formatIstDate(h.createdAt)}
                        </Text>
                      </View>
                    ))
                  )}
                </View>
              </View>
            ) : null}

            {tab === "menu" ? (
              <View className="space-y-3">
                <View className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
                  <TextInput
                    value={menuSearch}
                    onChangeText={(t) => {
                      setMenuSearch(t);
                      setMenuPage(1);
                    }}
                    placeholder="Search item name..."
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View className="flex-row gap-2">
                      {["", "ACTIVE", "DISABLED"].map((m) => (
                        <TouchableOpacity
                          key={`mod-${m}`}
                          onPress={() => {
                            setMenuModeration(m);
                            setMenuPage(1);
                          }}
                          className={`rounded-lg px-2.5 py-1 ${
                            menuModeration === m ? "bg-indigo-600" : "bg-slate-100"
                          }`}
                        >
                          <Text
                            className={`text-xs ${
                              menuModeration === m ? "text-white" : "text-slate-700"
                            }`}
                          >
                            {m || "All Mod"}
                          </Text>
                        </TouchableOpacity>
                      ))}
                      {["", "true", "false"].map((v) => (
                        <TouchableOpacity
                          key={`veg-${v}`}
                          onPress={() => {
                            setMenuVeg(v);
                            setMenuPage(1);
                          }}
                          className={`rounded-lg px-2.5 py-1 ${
                            menuVeg === v ? "bg-emerald-700" : "bg-slate-100"
                          }`}
                        >
                          <Text
                            className={`text-xs ${
                              menuVeg === v ? "text-white" : "text-slate-700"
                            }`}
                          >
                            {v === "" ? "Veg+NonVeg" : v === "true" ? "Veg" : "Non-Veg"}
                          </Text>
                        </TouchableOpacity>
                      ))}
                      {["", "true", "false"].map((a) => (
                        <TouchableOpacity
                          key={`avail-${a}`}
                          onPress={() => {
                            setMenuAvail(a);
                            setMenuPage(1);
                          }}
                          className={`rounded-lg px-2.5 py-1 ${
                            menuAvail === a ? "bg-slate-800" : "bg-slate-100"
                          }`}
                        >
                          <Text
                            className={`text-xs ${
                              menuAvail === a ? "text-white" : "text-slate-700"
                            }`}
                          >
                            {a === "" ? "All Stock" : a === "true" ? "Available" : "Unavailable"}
                          </Text>
                        </TouchableOpacity>
                      ))}
                      <TouchableOpacity
                        onPress={() =>
                          setMenuSortBy((s) =>
                            s === "createdAt" ? "price" : "createdAt"
                          )
                        }
                        className="rounded-lg bg-slate-100 px-2.5 py-1"
                      >
                        <Text className="text-xs text-slate-700">
                          Sort: {menuSortBy}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </ScrollView>
                </View>

                {menuLoading ? (
                  <ActivityIndicator size="small" color="#4F46E5" />
                ) : menuItems.length === 0 ? (
                  <Text className="py-6 text-center text-xs text-slate-500">
                    No menu items found.
                  </Text>
                ) : (
                  menuItems.map((item) => (
                    <View
                      key={item.id}
                      className="rounded-xl border border-slate-200 bg-white p-3.5"
                    >
                      <View className="flex-row items-start justify-between gap-2">
                        <View className="flex-1">
                          <Text className="text-sm font-bold text-slate-900">
                            {item.name} · ₹{item.price.toFixed(2)}
                          </Text>
                          <Text className="text-xs text-slate-500">
                            {item.category} · {item.isVeg ? "Veg" : "Non-Veg"} ·{" "}
                            {item.isAvailable ? "Available" : "Unavailable"}
                          </Text>
                          {item.moderationReason ? (
                            <Text className="mt-1 text-xs text-rose-600">
                              Reason: {item.moderationReason}
                            </Text>
                          ) : null}
                        </View>
                        <StatusBadge status={item.moderationStatus} />
                      </View>
                      <View className="mt-2 flex-row justify-end">
                        {item.moderationStatus === "ACTIVE" ? (
                          <TouchableOpacity
                            disabled={submitting}
                            onPress={() => setDisableItemTarget(item)}
                            className="rounded-lg bg-rose-600 px-3 py-1"
                          >
                            <Text className="text-xs font-semibold text-white">
                              Disable
                            </Text>
                          </TouchableOpacity>
                        ) : (
                          <TouchableOpacity
                            disabled={submitting}
                            onPress={() =>
                              void handleModerateItem(item.id, "RESTORE")
                            }
                            className="rounded-lg bg-emerald-600 px-3 py-1"
                          >
                            <Text className="text-xs font-semibold text-white">
                              Restore
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  ))
                )}

                <View className="flex-row items-center justify-between">
                  <TouchableOpacity
                    disabled={menuPage <= 1}
                    onPress={() => setMenuPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1"
                  >
                    <Text className="text-xs">Prev</Text>
                  </TouchableOpacity>
                  <Text className="text-xs text-slate-500">
                    Page {menuPagination.page} / {Math.max(1, menuPagination.totalPages)}
                  </Text>
                  <TouchableOpacity
                    disabled={menuPage >= menuPagination.totalPages}
                    onPress={() => setMenuPage((p) => p + 1)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1"
                  >
                    <Text className="text-xs">Next</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}

            {tab === "documents" ? (
              <View className="space-y-3">
                {restaurant.documents.length === 0 ? (
                  <View className="rounded-xl border border-slate-200 bg-white p-6">
                    <Text className="text-center text-xs text-slate-500">
                      No verification documents submitted.
                    </Text>
                  </View>
                ) : (
                  restaurant.documents.map((doc) => (
                    <View
                      key={doc.id}
                      className="rounded-xl border border-slate-200 bg-white p-4"
                    >
                      <View className="flex-row items-center justify-between">
                        <Text className="text-sm font-bold text-slate-900">
                          {doc.documentType}
                        </Text>
                        <StatusBadge status={doc.reviewStatus} />
                      </View>
                      <Text className="mt-1 text-xs text-slate-600">
                        Private Ref: {doc.documentReference}
                      </Text>
                      {doc.reviewReason ? (
                        <Text className="mt-1 text-xs text-rose-600">
                          Reason: {doc.reviewReason}
                        </Text>
                      ) : null}
                      <View className="mt-3 flex-row gap-2">
                        <TouchableOpacity
                          disabled={
                            submitting || doc.reviewStatus === "APPROVED"
                          }
                          onPress={() =>
                            void handleReviewDoc(doc.id, "APPROVED")
                          }
                          className="rounded-lg bg-emerald-600 px-3 py-1.5"
                        >
                          <Text className="text-xs font-semibold text-white">
                            Approve
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          disabled={
                            submitting || doc.reviewStatus === "REJECTED"
                          }
                          onPress={() => setRejectDocTarget(doc)}
                          className="rounded-lg bg-rose-600 px-3 py-1.5"
                        >
                          <Text className="text-xs font-semibold text-white">
                            Reject
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))
                )}
              </View>
            ) : null}
          </View>
        )}

        <ReasonModal
          visible={Boolean(modalAction)}
          title={
            modalAction === "REJECTED"
              ? "Reject Restaurant"
              : "Suspend Restaurant"
          }
          description="Provide a mandatory administrative reason."
          confirmLabel={
            modalAction === "REJECTED" ? "Confirm Rejection" : "Confirm Suspension"
          }
          submitting={submitting}
          onCancel={() => setModalAction(null)}
          onConfirm={(reason) => {
            if (modalAction) void handleApproval(modalAction, reason);
          }}
        />

        <ReasonModal
          visible={Boolean(disableItemTarget)}
          title={`Disable "${disableItemTarget?.name ?? ""}"`}
          description="Disabled items are excluded from customer discovery and checkout."
          confirmLabel="Disable Item"
          submitting={submitting}
          onCancel={() => setDisableItemTarget(null)}
          onConfirm={(reason) => {
            if (disableItemTarget) {
              void handleModerateItem(disableItemTarget.id, "DISABLE", reason);
            }
          }}
        />

        <ReasonModal
          visible={Boolean(rejectDocTarget)}
          title={`Reject ${rejectDocTarget?.documentType ?? ""} Document`}
          description="Specify why this verification document is rejected."
          confirmLabel="Reject Document"
          submitting={submitting}
          onCancel={() => setRejectDocTarget(null)}
          onConfirm={(reason) => {
            if (rejectDocTarget) {
              void handleReviewDoc(rejectDocTarget.id, "REJECTED", reason);
            }
          }}
        />
      </ScrollView>
    </AdminShell>
  );
}
