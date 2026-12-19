import axios from "axios";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "") || "";
const TOKEN_KEY = "auth_token";

export type Role = "CUSTOMER" | "RESTAURANT_OWNER" | "SUPER_ADMIN";
export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
export type MenuModerationStatus = "ACTIVE" | "DISABLED";
export type DocumentReviewStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminRestaurantListItem {
  id: string;
  name: string;
  imageUrl: string | null;
  city: string | null;
  address: {
    id: string;
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  } | null;
  owner: { id: string; name: string | null; phone: string } | null;
  status: ApprovalStatus;
  isVerified: boolean;
  isOpen: boolean;
  menuItemCount: number;
  createdAt: string;
}

export interface RestaurantDocument {
  id: string;
  restaurantId: string;
  documentType: string;
  documentReference: string;
  reviewStatus: DocumentReviewStatus;
  reviewReason: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface AdminRestaurantDetail {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  status: ApprovalStatus;
  isVerified: boolean;
  isOpen: boolean;
  rejectionReason: string | null;
  suspensionReason: string | null;
  createdAt: string;
  updatedAt: string;
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
    latitude?: number | null;
    longitude?: number | null;
  } | null;
  owner: { id: string; name: string | null; phone: string; createdAt: string } | null;
  menuSummary: {
    total: number;
    available: number;
    unavailable: number;
    moderated: number;
  };
  statusHistory: Array<{
    id: string;
    previousStatus: ApprovalStatus;
    newStatus: ApprovalStatus;
    reason: string | null;
    changedBy: string;
    createdAt: string;
  }>;
  documents: RestaurantDocument[];
}

export interface AdminMenuItem {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  price: number;
  category: string;
  isVeg: boolean;
  isAvailable: boolean;
  moderationStatus: MenuModerationStatus;
  moderationReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAuditLog {
  id: string;
  adminId: string;
  action: string;
  resourceType: string;
  resourceId: string;
  previousValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  reason: string | null;
  createdAt: string;
}

export interface AdminDashboardData {
  restaurants: {
    total: number;
    approved: number;
    pending: number;
    rejected: number;
    suspended: number;
    openApproved: number;
    closedApproved: number;
  };
  users: {
    totalRestaurantOwners: number;
    totalCustomers: number;
  };
  menuItems: {
    total: number;
    available: number;
    moderated: number;
  };
  recentRestaurants: Array<{
    id: string;
    name: string;
    status: ApprovalStatus;
    isVerified: boolean;
    isOpen: boolean;
    createdAt: string;
    address: { city: string; state: string } | null;
  }>;
  recentAdministrativeActivities: AdminAuditLog[];
  registrationsByDate: Array<{ date: string; count: number }>;
  distributionByCity: Array<{ city: string; count: number }>;
}

export interface AdminOwnerListItem {
  id: string;
  name: string | null;
  phone: string;
  createdAt: string;
  restaurants: Array<{
    id: string;
    name: string;
    status: ApprovalStatus;
    isVerified: boolean;
    isOpen: boolean;
  }>;
}

export interface AdminOwnerDetail {
  id: string;
  name: string | null;
  phone: string;
  role: Role;
  createdAt: string;
  restaurants: Array<{
    id: string;
    name: string;
    status: ApprovalStatus;
    isVerified: boolean;
    isOpen: boolean;
    createdAt: string;
    address: { city: string; state: string } | null;
  }>;
}

export interface DeliverySlab {
  id: string;
  minDistance: number;
  maxDistance: number;
  price: number;
}

export async function getAuthToken(): Promise<string | null> {
  if (Platform.OS === "web") {
    return typeof localStorage !== "undefined"
      ? localStorage.getItem(TOKEN_KEY)
      : null;
  }
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function setAuthToken(token: string): Promise<void> {
  if (Platform.OS === "web") {
    if (typeof localStorage !== "undefined") localStorage.setItem(TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function clearAuthToken(): Promise<void> {
  if (Platform.OS === "web") {
    if (typeof localStorage !== "undefined") localStorage.removeItem(TOKEN_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export async function adminFetch<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    params?: Record<string, string | number | boolean | undefined>;
    body?: unknown;
  } = {}
): Promise<T> {
  if (!API_URL) {
    throw new Error("EXPO_PUBLIC_API_URL is not configured.");
  }
  const token = await getAuthToken();
  try {
    const res = await axios.request<T>({
      url: `${API_URL}${path}`,
      method: options.method ?? "GET",
      params: options.params,
      data: options.body,
      timeout: 15000,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    return res.data;
  } catch (err: any) {
    const status = err?.response?.status;
    if (status === 401) {
      await clearAuthToken();
    }
    const message =
      err?.response?.data?.message ||
      (err?.code === "ECONNABORTED"
        ? "Request timed out. Please check your connection."
        : !err?.response
        ? `Network error: could not reach ${API_URL}`
        : err?.message) ||
      "Request failed";
    const error = new Error(message) as Error & { status?: number };
    error.status = status;
    throw error;
  }
}
