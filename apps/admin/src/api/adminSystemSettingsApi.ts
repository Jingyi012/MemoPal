import { apiClient } from "../lib/apiClient";
import type { ApiResponse, PaginatedResponse } from "../types/api";
import type {
  SystemSettingDto,
  UpsertSystemSettingRequest,
} from "../types/systemSetting";

export type MonetizationKey = "ai.credits" | "ai.rewards" | "premium.subscription" | "growth.referral.program_config";

export interface WebShopStatus {
  configured: boolean;
  liveMode: boolean;
  shopUrl: string | null;
  offers: Array<{ sku: string; title: string; titleZh?: string; amount: number; credits: number; interval: 'month' | 'year' | null }>;
}

export const adminSystemSettingsApi = {
  async webShop() {
    const response = await apiClient.get<ApiResponse<WebShopStatus>>('/admin/system-settings/billing/web-shop');
    if (!response.data.data) throw new Error('Missing web shop status');
    return response.data.data;
  },
  async getDefault(key: MonetizationKey) {
    const response = await apiClient.get<ApiResponse<Record<string, unknown>>>(
      `/admin/system-settings/defaults/${encodeURIComponent(key)}`,
    );
    const value = response.data.data;
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid default settings");
    return value;
  },
  async list(pageNumber = 1, pageSize = 20, search = "") {
    const r = await apiClient.get<PaginatedResponse<SystemSettingDto>>(
      "/admin/system-settings",
      {
        params: { pageNumber, pageSize, search: search || undefined },
      },
    );
    return r.data;
  },
  async getByKey(key: string) {
    const r = await apiClient.get<ApiResponse<SystemSettingDto>>(
      `/admin/system-settings/${encodeURIComponent(key)}`,
    );
    return r.data.data;
  },
  async upsert(payload: UpsertSystemSettingRequest) {
    const r = await apiClient.post<ApiResponse<SystemSettingDto>>(
      "/admin/system-settings",
      payload,
    );
    return r.data.data;
  },
};
