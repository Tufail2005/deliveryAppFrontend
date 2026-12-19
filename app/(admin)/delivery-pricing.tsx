import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { AdminShell } from "../../src/components/admin/AdminUi";
import { adminFetch, type DeliverySlab } from "../../src/lib/adminApi";

export default function AdminDeliveryPricingScreen() {
  const [slabs, setSlabs] = useState<DeliverySlab[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [minDistance, setMinDistance] = useState("");
  const [maxDistance, setMaxDistance] = useState("");
  const [price, setPrice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminFetch<{ success: boolean; slabs: DeliverySlab[] }>(
        "/admin/delivery-slabs"
      );
      setSlabs(res.slabs);
    } catch (err: any) {
      setError(err.message || "Failed to load delivery slabs");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const reset = () => {
    setEditingId(null);
    setMinDistance("");
    setMaxDistance("");
    setPrice("");
  };

  const handleSave = async () => {
    const min = Number(minDistance);
    const max = Number(maxDistance);
    const p = Number(price);
    if (Number.isNaN(min) || Number.isNaN(max) || Number.isNaN(p)) {
      setError("All fields must be valid numbers.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      if (editingId) {
        await adminFetch(`/admin/delivery-slabs/${editingId}`, {
          method: "PUT",
          body: { minDistance: min, maxDistance: max, price: p },
        });
      } else {
        await adminFetch("/admin/delivery-slabs", {
          method: "POST",
          body: { minDistance: min, maxDistance: max, price: p },
        });
      }
      reset();
      await load();
    } catch (err: any) {
      setError(err.message || "Failed to save slab");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSubmitting(true);
    setError("");
    try {
      await adminFetch(`/admin/delivery-slabs/${id}`, { method: "DELETE" });
      if (editingId === id) reset();
      await load();
    } catch (err: any) {
      setError(err.message || "Failed to delete slab");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminShell title="Delivery Pricing" activeRoute="/(admin)/delivery-pricing">
      <ScrollView className="flex-1 p-4">
        <View className="mb-4 space-y-2 rounded-xl border border-slate-200 bg-white p-4">
          <Text className="text-sm font-bold text-slate-900">
            {editingId ? "Edit Delivery Slab" : "Add Delivery Slab"}
          </Text>
          {error ? <Text className="text-xs text-rose-600">{error}</Text> : null}
          <View className="flex-row gap-2">
            <TextInput
              value={minDistance}
              onChangeText={setMinDistance}
              placeholder="Min km"
              keyboardType="numeric"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <TextInput
              value={maxDistance}
              onChangeText={setMaxDistance}
              placeholder="Max km"
              keyboardType="numeric"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <TextInput
              value={price}
              onChangeText={setPrice}
              placeholder="Price (₹)"
              keyboardType="numeric"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </View>
          <View className="flex-row gap-2 pt-1">
            {editingId ? (
              <TouchableOpacity
                onPress={reset}
                className="rounded-lg border border-slate-300 px-3 py-2"
              >
                <Text className="text-xs font-semibold text-slate-700">
                  Cancel
                </Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              disabled={submitting}
              onPress={() => void handleSave()}
              className="flex-1 items-center rounded-lg bg-indigo-600 py-2"
            >
              <Text className="text-xs font-semibold text-white">
                {editingId ? "Update Slab" : "Create Slab"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#4F46E5" className="my-10" />
        ) : (
          <View className="space-y-2 pb-10">
            {slabs.map((s) => (
              <View
                key={s.id}
                className="flex-row items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5"
              >
                <View>
                  <Text className="text-sm font-bold text-slate-900">
                    [{s.minDistance}, {s.maxDistance}) km
                  </Text>
                  <Text className="text-xs text-slate-600">
                    ₹{s.price.toFixed(2)}
                  </Text>
                </View>
                <View className="flex-row gap-2">
                  <TouchableOpacity
                    onPress={() => {
                      setEditingId(s.id);
                      setMinDistance(String(s.minDistance));
                      setMaxDistance(String(s.maxDistance));
                      setPrice(String(s.price));
                    }}
                    className="rounded-lg border border-slate-300 px-3 py-1"
                  >
                    <Text className="text-xs font-medium text-slate-700">
                      Edit
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    disabled={submitting}
                    onPress={() => void handleDelete(s.id)}
                    className="rounded-lg border border-rose-200 px-3 py-1"
                  >
                    <Text className="text-xs font-medium text-rose-600">
                      Delete
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </AdminShell>
  );
}
