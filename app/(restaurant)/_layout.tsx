import { Stack } from "expo-router";

export default function RestaurantLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="live-orders" />
      <Stack.Screen name="menu-editor" />
      <Stack.Screen name="analytics" />
    </Stack>
  );
}
