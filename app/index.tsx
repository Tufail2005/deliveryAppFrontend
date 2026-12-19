import axios from "axios"; // 👈 Imported Axios
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import PrimaryButton from "../src/components/PrimaryButton";
import { clearAuthToken, getAuthToken } from "../src/lib/adminApi";

const API_URL = process.env.EXPO_PUBLIC_API_URL;

export default function LandingScreen() {
  const router = useRouter();
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  useEffect(() => {
    const checkUserSession = async () => {
      try {
        const token = await getAuthToken();

        if (token && API_URL) {
          // 🚀 1. Token exists! Ping your backend to verify who this profile belongs to
          const response = await axios.get(`${API_URL}/user/me`, {
            headers: { Authorization: `Bearer ${token}` },
          });

          const userRole = response.data?.role;

          // 🚀 2. Enforce strict database role-based routing layout targets
          if (userRole === "SUPER_ADMIN") {
            router.replace("/(admin)/dashboard" as any);
            return;
          } else if (userRole === "RESTAURANT_OWNER") {
            router.replace("/(restaurant)/select-restaurant"); // Pushes owner straight to their dynamic dashboard
            return;
          } else {
            router.replace("/(customer)/menu"); // Normal user path
            return;
          }
        }
      } catch (error: any) {
        console.error(
          "Session verification failed:",
          error?.response?.data || error.message
        );

        // Safe Fallback: If token is expired or unauthorized, clean it up to prevent loops
        await clearAuthToken();
      } finally {
        setIsCheckingSession(false);
      }
    };

    checkUserSession();
  }, []);

  if (isCheckingSession) {
    return (
      <View className="flex-1 bg-bg items-center justify-center">
        <ActivityIndicator size="large" color="#FF863B" />
        <Text className="text-xs text-text-muted mt-3 font-medium">
          Securing session connection...
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 px-6 py-8 justify-between">
        <View className="mt-10">
          <Text className="text-4xl font-extrabold text-text mb-4">
            Discover great food near you.
          </Text>
          <Text className="text-base leading-7 text-text-muted">
            Browse restaurants, pick your favorites, and checkout in seconds.
          </Text>
        </View>

        <View className="space-y-4 mb-8">
          <PrimaryButton
            title="Login to continue"
            onPress={() => router.push("/(auth)/login")}
          />
          <TouchableOpacity
            onPress={() => router.push("/(customer)/menu")}
            className="h-14 rounded-3xl items-center justify-center bg-gray-100 mt-4"
          >
            <Text className="text-base font-bold text-text">
              Continue as guest
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
