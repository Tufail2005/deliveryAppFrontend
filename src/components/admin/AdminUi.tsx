import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  adminFetch,
  clearAuthToken,
  getAuthToken,
  type Role,
} from "../../lib/adminApi";

export function formatIstDate(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    APPROVED: "bg-emerald-100 text-emerald-800",
    ACTIVE: "bg-emerald-100 text-emerald-800",
    PENDING: "bg-amber-100 text-amber-800",
    REJECTED: "bg-rose-100 text-rose-800",
    SUSPENDED: "bg-red-100 text-red-900",
    DISABLED: "bg-rose-100 text-rose-800",
  };
  const cls = map[status] || "bg-gray-100 text-gray-800";
  return (
    <View className={`rounded-full px-2.5 py-0.5 self-start ${cls.split(" ")[0]}`}>
      <Text className={`text-xs font-semibold ${cls.split(" ")[1]}`}>
        {status}
      </Text>
    </View>
  );
}

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [forbiddenMsg, setForbiddenMsg] = useState("");
  const [authError, setAuthError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let mounted = true;
    setChecking(true);
    setAuthError("");
    setForbiddenMsg("");
    (async () => {
      try {
        const token = await getAuthToken();
        if (!token) {
          router.replace("/(auth)/login");
          return;
        }
        const me = await adminFetch<{ role: Role }>("/user/me");
        if (!mounted) return;
        if (me.role !== "SUPER_ADMIN") {
          setForbiddenMsg(`Forbidden: role ${me.role} cannot access Super Admin.`);
          return;
        }
        setAllowed(true);
      } catch (err: any) {
        if (!mounted) return;
        if (err?.status === 401) {
          router.replace("/(auth)/login");
          return;
        }
        setAuthError(err?.message || "Failed to verify Super Admin session.");
      } finally {
        if (mounted) setChecking(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [router, attempt]);

  if (checking) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50" style={{ flex: 1 }}>
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text className="mt-2 text-xs text-slate-500">
          Verifying Super Admin session...
        </Text>
      </View>
    );
  }

  if (forbiddenMsg) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-slate-50 p-6" style={{ flex: 1 }}>
        <Text className="text-lg font-bold text-rose-700">Access Denied</Text>
        <Text className="mt-2 text-center text-sm text-slate-600">
          {forbiddenMsg}
        </Text>
        <TouchableOpacity
          onPress={() => router.replace("/")}
          className="mt-4 rounded-xl bg-slate-900 px-5 py-2.5"
        >
          <Text className="text-sm font-semibold text-white">Go Home</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  if (authError || !allowed) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-slate-50 p-6" style={{ flex: 1 }}>
        <Text className="text-lg font-bold text-slate-900">Session Verification Failed</Text>
        <Text className="mt-2 text-center text-sm text-slate-600">
          {authError || "Authentication is required to view the Super Admin console."}
        </Text>
        <View className="mt-4 flex-row gap-3">
          <TouchableOpacity
            onPress={() => setAttempt((a) => a + 1)}
            className="rounded-xl bg-indigo-600 px-5 py-2.5"
          >
            <Text className="text-sm font-semibold text-white">Retry</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.replace("/(auth)/login")}
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5"
          >
            <Text className="text-sm font-semibold text-slate-700">Sign In</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return <>{children}</>;
}

const ADMIN_NAV = [
  { label: "Dashboard", route: "/(admin)/dashboard" },
  { label: "Restaurants", route: "/(admin)/restaurants" },
  { label: "Owners", route: "/(admin)/owners" },
  { label: "Pricing", route: "/(admin)/delivery-pricing" },
  { label: "Audit Logs", route: "/(admin)/audit-logs" },
] as const;

export function AdminShell({
  title,
  activeRoute,
  children,
}: {
  title: string;
  activeRoute: string;
  children: React.ReactNode;
}) {
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await adminFetch("/auth/logout", { method: "POST" });
    } catch {
      // ignore
    } finally {
      await clearAuthToken();
      router.replace("/(auth)/login");
    }
  };

  return (
    <AdminGuard>
      <SafeAreaView className="flex-1 bg-slate-50" style={{ flex: 1 }}>
        <View className="border-b border-slate-200 bg-slate-900 px-4 py-3">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-base font-bold text-white">{title}</Text>
              <Text className="text-[11px] text-indigo-300">
                SUPER_ADMIN CONSOLE
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleLogout}
              className="rounded-lg border border-slate-700 px-3 py-1.5"
            >
              <Text className="text-xs font-medium text-slate-200">
                Sign Out
              </Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-3"
          >
            <View className="flex-row gap-2">
              {ADMIN_NAV.map((item) => {
                const active = activeRoute === item.route;
                return (
                  <TouchableOpacity
                    key={item.route}
                    onPress={() => router.replace(item.route as any)}
                    className={`rounded-lg px-3 py-1.5 ${
                      active ? "bg-indigo-600" : "bg-slate-800"
                    }`}
                  >
                    <Text className="text-xs font-semibold text-white">
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        </View>
        <View className="flex-1" style={{ flex: 1 }}>
          {children}
        </View>
      </SafeAreaView>
    </AdminGuard>
  );
}

export function ReasonModal({
  visible,
  title,
  description,
  confirmLabel,
  requireReason = true,
  submitting = false,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  requireReason?: boolean;
  submitting?: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");

  const submit = () => {
    const trimmed = reason.trim();
    if (requireReason && !trimmed) {
      setErr("A reason is required.");
      return;
    }
    setErr("");
    setReason("");
    onConfirm(trimmed);
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View className="flex-1 items-center justify-center bg-black/50 p-4">
        <View className="w-full max-w-md rounded-2xl bg-white p-5">
          <Text className="text-lg font-bold text-slate-900">{title}</Text>
          <Text className="mt-1 text-xs text-slate-600">{description}</Text>
          <TextInput
            value={reason}
            onChangeText={(t) => {
              setReason(t);
              setErr("");
            }}
            placeholder="Enter administrative reason..."
            multiline
            numberOfLines={3}
            className="mt-3 rounded-xl border border-slate-300 p-3 text-sm text-slate-900"
          />
          {err ? (
            <Text className="mt-1 text-xs text-rose-600">{err}</Text>
          ) : null}
          <View className="mt-4 flex-row justify-end gap-2">
            <TouchableOpacity
              disabled={submitting}
              onPress={() => {
                setReason("");
                setErr("");
                onCancel();
              }}
              className="rounded-lg border border-slate-300 px-4 py-2"
            >
              <Text className="text-xs font-semibold text-slate-700">
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              disabled={submitting}
              onPress={submit}
              className="rounded-lg bg-rose-600 px-4 py-2"
            >
              <Text className="text-xs font-semibold text-white">
                {submitting ? "Saving..." : confirmLabel}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
