import axios from "axios";

const client = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL, timeout: 20000 });
// Registration is intentionally unauthenticated in demo mode. The backend must
// temporarily allow these endpoints without @PreAuthorize for this demo.
const publicClient = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL, timeout: 20000 });
client.interceptors.request.use(config => {
  const token = sessionStorage.getItem("jwt_pcrr_admin_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const request = async fn => {
  try { return (await fn()).data; }
  catch (error) { throw new Error(error.response?.data?.message || error.message || "Admin API request failed."); }
};

export const adminLogin = payload => request(() => client.post("/api/admin/auth/login", payload));
// DEMO ONLY: send registration without a bearer token. Restore backend role protection before production.
export const adminRegisterPlatformAdmin = payload => request(() => publicClient.post("/api/admin/auth/register", payload));
export const adminRegisterStaff = payload => request(() => publicClient.post("/api/admin/auth/register/staff", payload));

export const adminCategoryApi = {
  pending: () => request(() => client.get("/api/admin/categories/pending")),
  details: id => request(() => client.get(`/api/admin/categories/${id}`)),
  approve: id => request(() => client.patch(`/api/admin/categories/${id}/approve`)),
  reject: (id, payload) => request(() => client.patch(`/api/admin/categories/${id}/reject`, payload)),
  deactivate: id => request(() => client.patch(`/api/admin/categories/${id}/deactivate`)),
};

export const adminOpportunityApi = {
  pending: () => request(() => client.get("/api/admin/opportunities/pending")),
  details: id => request(() => client.get(`/api/admin/opportunities/${id}`)),
  approve: id => request(() => client.post(`/api/admin/opportunities/${id}/approve`)),
  reject: (id, payload) => request(() => client.post(`/api/admin/opportunities/${id}/reject`, payload)),
  suspend: (id, payload) => request(() => client.post(`/api/admin/opportunities/${id}/suspend`, payload)),
  restore: id => request(() => client.post(`/api/admin/opportunities/${id}/restore`)),
};
