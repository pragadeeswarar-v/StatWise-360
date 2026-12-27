import axios from "axios";
import type {
  DashboardData,
  TrendPoint,
  StoreTypeData,
  TopStoreData,
  PromotionData,
  ForecastResponse,
  WhatIfResponse,
  DatasetInspectResponse,
  AnovaRequest,
  AnovaResponse,
  AnovaOptionsResponse,
} from "../types";

const API_BASE = "http://127.0.0.1:8000";

export const apiClient = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
});

export const api = {
  getDashboard: async (params?: { store_type?: string; promo?: number }): Promise<DashboardData> => {
    const res = await apiClient.get<DashboardData>("/api/dashboard", {
      params: {
        store_type: params?.store_type && params.store_type !== "all" ? params.store_type : undefined,
        promo: params?.promo !== undefined ? params.promo : undefined,
      },
    });
    return res.data;
  },

  getSalesTrend: async (params?: { store_type?: string; promo?: number }): Promise<TrendPoint[]> => {
    const res = await apiClient.get<TrendPoint[]>("/api/sales-trend", {
      params: {
        store_type: params?.store_type && params.store_type !== "all" ? params.store_type : undefined,
        promo: params?.promo !== undefined ? params.promo : undefined,
      },
    });
    return res.data;
  },

  getStorePerformance: async (params?: { promo?: number }): Promise<StoreTypeData[]> => {
    const res = await apiClient.get<StoreTypeData[]>("/api/store-performance", {
      params: {
        promo: params?.promo !== undefined ? params.promo : undefined,
      },
    });
    return res.data;
  },

  getTopStores: async (
    limit = 10,
    params?: { store_type?: string; promo?: number }
  ): Promise<TopStoreData[]> => {
    const res = await apiClient.get<TopStoreData[]>("/api/top-stores", {
      params: {
        limit,
        store_type: params?.store_type && params.store_type !== "all" ? params.store_type : undefined,
        promo: params?.promo !== undefined ? params.promo : undefined,
      },
    });
    return res.data;
  },

  getPromotionAnalysis: async (params?: { store_type?: string }): Promise<PromotionData[]> => {
    const res = await apiClient.get<PromotionData[]>("/api/promotion-analysis", {
      params: {
        store_type: params?.store_type && params.store_type !== "all" ? params.store_type : undefined,
      },
    });
    return res.data;
  },

  getForecast: async (params: {
    method: string;
    horizon: number;
    window?: number;
    alpha?: number;
  }): Promise<ForecastResponse> => {
    const res = await apiClient.get<ForecastResponse>("/api/forecast", {
      params: {
        method: params.method,
        horizon: params.horizon,
        window: params.window ?? 7,
        alpha: params.alpha ?? 0.3,
      },
    });
    return res.data;
  },

  getWhatIf: async (params: {
    demand_change: number;
    price_change: number;
    promotion_adjustment: number;
  }): Promise<WhatIfResponse> => {
    const res = await apiClient.get<WhatIfResponse>("/api/what-if", {
      params,
    });
    return res.data;
  },

  getDatasetInspect: async (params?: {
    limit?: number;
    store?: number;
  }): Promise<DatasetInspectResponse> => {
    const res = await apiClient.get<DatasetInspectResponse>(
      "/api/dataset/inspect",
      {
        params: {
          limit: params?.limit ?? 50,
          store: params?.store !== undefined && params.store > 0 ? params.store : undefined,
        },
      }
    );
    return res.data;
  },

  getAnovaOptions: async (): Promise<AnovaOptionsResponse> => {
    const res = await apiClient.get<AnovaOptionsResponse>("/api/anova/options");
    return res.data;
  },

  runAnova: async (params: AnovaRequest): Promise<AnovaResponse> => {
    const res = await apiClient.post<AnovaResponse>("/api/anova", params);
    return res.data;
  },

  getExportSalesUrl: (params?: { store_type?: string; promo?: number }): string => {
    const url = new URL(`${API_BASE}/api/export/sales`);
    if (params?.store_type && params.store_type !== "all") {
      url.searchParams.set("store_type", params.store_type);
    }
    if (params?.promo !== undefined) {
      url.searchParams.set("promo", String(params.promo));
    }
    return url.toString();
  },
};

export const formatMoney = (value: number | null | undefined): string => {
  if (value === null || value === undefined || isNaN(value)) return "₹0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
};

export const formatNumber = (value: number | null | undefined): string => {
  if (value === null || value === undefined || isNaN(value)) return "0";
  return new Intl.NumberFormat("en-IN").format(value);
};

export const formatPercent = (
  value: number | null | undefined,
  decimals = 2
): string => {
  if (value === null || value === undefined || isNaN(value)) return "N/A";
  return `${value >= 0 ? "+" : ""}${value.toFixed(decimals)}%`;
};
