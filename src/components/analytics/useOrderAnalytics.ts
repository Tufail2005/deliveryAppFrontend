import axios from "axios";
import * as SecureStore from "expo-secure-store";
import { useCallback, useEffect, useRef, useState } from "react";
import { DateRange } from "../../utils/dateRange";
import { OrderAnalytics } from "./AnalyticsReport";

// Fetches any endpoint that returns the OrderAnalytics shape for ?from=&to=.
export function useOrderAnalytics(endpoint: string, { from, to }: DateRange) {
  const [data, setData] = useState<OrderAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const reload = useCallback(async () => {
    const requestId = ++latestRequest.current;
    setLoading(true);
    setError(null);
    try {
      const token = await SecureStore.getItemAsync("auth_token");
      const response = await axios.get(endpoint, {
        params: { from, to },
        headers: { Authorization: `Bearer ${token}` },
      });
      // Ignore stale responses when the range changes quickly.
      if (requestId === latestRequest.current) setData(response.data);
    } catch (e: any) {
      if (requestId === latestRequest.current) {
        setError(e?.response?.data?.message ?? "Could not load analytics");
      }
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }, [endpoint, from, to]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, loading, error, reload };
}
