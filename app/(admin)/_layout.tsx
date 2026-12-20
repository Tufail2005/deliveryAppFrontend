import { Stack } from "expo-router";

export default function AdminLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="restaurants" />
      <Stack.Screen name="restaurant/[id]" />
      <Stack.Screen name="owners" />
      <Stack.Screen name="delivery-pricing" />
      <Stack.Screen name="audit-logs" />
    </Stack>
  );
}
