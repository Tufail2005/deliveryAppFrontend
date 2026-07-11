import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useEffect, useState } from "react";
import { Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function LiveOrdersScreen() {
  const router = useRouter();
  const { restaurantId } = useLocalSearchParams<{ restaurantId: string }>();

  const [activeTab, setActiveTab] = useState("ACCEPTED");
  const [orders, setOrders] = useState<any[]>([]);

  const API_URL = process.env.EXPO_PUBLIC_API_URL;

  // --- FETCH ORDERS ---

  const fetchOrders = async () => {
    if (!restaurantId) return;

    try {
      const token = await SecureStore.getItemAsync("auth_token");
      const response = await axios.get(
        `${API_URL}/order/restaurant/${restaurantId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const backendOrders = response.data.orders || [];

      const formattedOrders = backendOrders.map((o: any) => ({
        id: o.id,
        customerName: o.user?.name || "Guest User",
        // Grab the phone number
        customerPhone: o.user?.phone || "No phone provided",
        status: o.status,
        totalAmount: o.totalAmount,
        // Format the address string
        address: o.address
          ? `${o.address.street}, ${o.address.city}, ${o.address.zipCode}`
          : "No address provided",
        items: o.items.map((i: any) => ({
          name: i.menuItem?.name || "Unknown Item",
          qty: i.quantity,
        })),
        time: new Date(o.createdAt).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      }));

      setOrders(formattedOrders);
    } catch (error) {
      Alert.alert("Error", "Could not load live orders.");
    }
  };

  // Fetch orders when the screen loads or when restaurantId changes
  useEffect(() => {
    // 1. Fetch immediately when the screen opens
    fetchOrders();

    // 2. Set up a background timer to silently fetch fresh data every 10 seconds
    const intervalId = setInterval(() => {
      fetchOrders();
    }, 10000); // 10000 ms = 10 seconds

    // 3. CRITICAL: Clean up the timer when the owner leaves this screen
    // so it doesn't keep pinging the server in the background and drain battery
    return () => clearInterval(intervalId);
  }, [restaurantId]);

  // Filters orders based on the active tab
  const filteredOrders = orders.filter((o) => o.status === activeTab);

  // --- UPDATE ORDER STATUS ---
  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    try {
      const token = await SecureStore.getItemAsync("auth_token");

      // Optimistic UI update (Instant feedback for the user)
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );

      // API: PATCH /api/order/:id/status
      await axios.patch(
        `${API_URL}/order/${orderId}/status`,
        { status: newStatus },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
    } catch (error) {
      // Revert if it fails
      Alert.alert("Error", "Failed to update order status");
      fetchOrders();
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="px-6 py-4 bg-white border-b border-gray-100 flex-row items-center gap-4">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 bg-gray-50 rounded-full items-center justify-center"
        >
          <Ionicons name="chevron-back" size={24} color="#0D0D0D" />
        </TouchableOpacity>
        <Text className="text-2xl font-bold text-text">Live Orders</Text>
      </View>

      {/* Top Tabs */}
      <View className="flex-row bg-white px-6 pt-2 border-b border-gray-100">
        {["ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY"].map((tab) => (
          <TouchableOpacity
            key={tab}
            onPress={() => setActiveTab(tab)}
            className={`flex-1 pb-4 items-center border-b-2 ${
              activeTab === tab ? "border-primary" : "border-transparent"
            }`}
          >
            <Text
              className={`font-bold ${
                activeTab === tab ? "text-primary" : "text-text-muted"
              }`}
            >
              {tab.replace(/_/g, " ")}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Orders List */}
      <ScrollView className="p-6" showsVerticalScrollIndicator={false}>
        {filteredOrders.length === 0 ? (
          <View className="items-center justify-center py-20">
            <Ionicons name="receipt-outline" size={64} color="#E5E7EB" />
            <Text className="text-text-muted mt-4 font-semibold">
              No orders in this queue.
            </Text>
          </View>
        ) : (
          filteredOrders.map((order) => (
            <View
              key={order.id}
              className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 mb-4"
            >
              <View className="flex-row justify-between items-start mb-4 border-b border-gray-50 pb-4">
                <View>
                  <Text className="text-lg font-bold text-text">
                    #{order.id.split("-")[0].toUpperCase()}
                  </Text>
                  <Text className="text-sm font-bold text-text mt-1">
                    {order.customerName}
                  </Text>
                  {/* PHONE NUMBER ADDED HERE */}
                  <Text className="text-xs text-text-muted mt-1 flex-row items-center">
                    <Ionicons name="call" size={10} /> {order.customerPhone} •{" "}
                    {order.time}
                  </Text>
                </View>
                <Text className="text-xl font-bold text-primary">
                  ₹{order.totalAmount.toFixed(2)}
                </Text>
              </View>

              <View className="mb-4">
                {order.items.map((item: any, idx: number) => (
                  <Text key={idx} className="text-base text-text mb-1">
                    <Text className="font-bold">{item.qty}x</Text> {item.name}
                  </Text>
                ))}
              </View>

              {/* ADDRESS ADDED HERE */}
              <View className="mb-6 pt-4 border-t border-gray-50">
                <Text className="text-xs font-bold text-text-muted uppercase tracking-wider mb-1">
                  Delivery Address
                </Text>
                <Text className="text-sm text-text leading-5">
                  {order.address}
                </Text>
              </View>

              {/* Action Buttons based on status */}
              {order.status === "ACCEPTED" && (
                <View className="flex-row gap-3">
                  <TouchableOpacity
                    onPress={() => updateOrderStatus(order.id, "CANCELLED")}
                    className="flex-1 bg-red-50 py-3 rounded-xl items-center"
                  >
                    <Text className="text-red-600 font-bold">Reject</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => updateOrderStatus(order.id, "PREPARING")}
                    className="flex-2 bg-primary py-3 rounded-xl items-center"
                  >
                    <Text className="text-white font-bold">Accept & Prep</Text>
                  </TouchableOpacity>
                </View>
              )}

              {order.status === "PREPARING" && (
                <TouchableOpacity
                  onPress={() =>
                    updateOrderStatus(order.id, "OUT_FOR_DELIVERY")
                  }
                  className="w-full bg-green-500 py-3 rounded-xl items-center"
                >
                  <Text className="text-white font-bold">
                    Mark as Ready for Delivery
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ))
        )}
        <View className="h-10" />
      </ScrollView>
    </SafeAreaView>
  );
}
