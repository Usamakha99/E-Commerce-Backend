import axios from "axios";

const BACKEND_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

const api = axios.create({
  baseURL: BACKEND_BASE,
  withCredentials: false,
  timeout: 30000, // Increased timeout
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

let refreshRequest;
const retryExcluded = new Set([
  "/api/users/login", "/api/users/register", "/api/users/verify-email",
  "/api/users/resend-verification", "/api/users/refresh", "/api/users/logout"
]);

api.interceptors.response.use(undefined, async error => {
  const request = error.config;
  if (error.response?.status !== 401 || !request || request.crmRetried ||
      retryExcluded.has(request.url?.split("?")[0])) throw error;

  request.crmRetried = true;
  if (!refreshRequest) {
    const refresh = () => api.post("/api/users/refresh", {});
    refreshRequest = (navigator.locks ? navigator.locks.request("crm-session-refresh", refresh) : refresh())
      .finally(() => { refreshRequest = undefined; });
  }
  try {
    await refreshRequest;
  } catch {
    window.dispatchEvent(new Event("crm-session-expired"));
    throw error;
  }
  return api(request);
});

export default api;
