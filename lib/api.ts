import api from "./axios";
import type { TripAsset, TripPayload } from "./trip-form";

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authApi = {
  login: (data: { email: string; password: string }) =>
    api.post("/auth/login", data),

  forgotPassword: (data: { email: string }) =>
    api.post("/auth/forgot-password", data),

  verifyOtp: (data: { otp: string }) =>
    api.post("/auth/verify-otp", data),

  resetPassword: (data: {
    resetToken: string;
    newPassword: string;
    confirmPassword: string;
  }) => api.post("/auth/reset-password", data),

  changePassword: (data: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) => api.patch("/auth/change-password", data),
};

// ── Dashboard ─────────────────────────────────────────────────────────────────
export const dashboardApi = {
  getStats: () => api.get("/dashboard/stats"),
  getChart: (months = 12) => api.get(`/dashboard/chart?months=${months}`),
};

// ── Trips ─────────────────────────────────────────────────────────────────────
export const tripsApi = {
  getAll: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
  }) => api.get("/trips", { params }),

  getById: (id: string) => api.get(`/trips/${id}`),

  create: (data: TripPayload) => api.post("/trips", data),

  update: (id: string, data: TripPayload) => api.patch(`/trips/${id}`, data),

  duplicate: (id: string) => api.post(`/trips/${id}/duplicate`),

  delete: (id: string) => api.delete(`/trips/${id}`),

  /** Stores a hero image or attachment; save the returned asset as part of the trip */
  uploadAsset: async (file: File): Promise<TripAsset> => {
    const data = new FormData();
    data.append("file", file);
    const res = await api.post("/trips/assets", data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data.data.asset;
  },
};

// ── Travelers ─────────────────────────────────────────────────────────────────
export const travelersApi = {
  getAll: (params?: { page?: number; limit?: number; search?: string }) =>
    api.get("/travelers", { params }),

  getById: (id: string) => api.get(`/travelers/${id}`),

  create: (data: FormData) =>
    api.post("/travelers", data, {
      headers: { "Content-Type": "multipart/form-data" },
    }),

  update: (id: string, data: FormData) =>
    api.patch(`/travelers/${id}`, data, {
      headers: { "Content-Type": "multipart/form-data" },
    }),

  delete: (id: string) => api.delete(`/travelers/${id}`),
};

// ── Suppliers ─────────────────────────────────────────────────────────────────
export const suppliersApi = {
  getAll: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    category?: string;
  }) => api.get("/suppliers", { params }),

  getById: (id: string) => api.get(`/suppliers/${id}`),

  create: (data: FormData) =>
    api.post("/suppliers", data, {
      headers: { "Content-Type": "multipart/form-data" },
    }),

  update: (id: string, data: FormData) =>
    api.patch(`/suppliers/${id}`, data, {
      headers: { "Content-Type": "multipart/form-data" },
    }),

  delete: (id: string) => api.delete(`/suppliers/${id}`),
};

// ── AI Content ────────────────────────────────────────────────────────────────
export const aiContentApi = {
  generate: (data: { destinationName: string; contentType: string }) =>
    api.post("/ai-content/generate", data),
};

// ── Fact Check ────────────────────────────────────────────────────────────────
export const factCheckApi = {
  verify: (data: { text: string }) => api.post("/fact-check/verify", data),
};
