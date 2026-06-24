import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  headers: { "Content-Type": "application/json" },
  timeout: 10000,
});

// Response interceptor for unified error handling
api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const message =
      err.response?.data?.error ||
      err.response?.data?.details?.[0]?.message ||
      err.message ||
      "Something went wrong";
    return Promise.reject(new Error(message));
  }
);

export const postTransaction = (data) => api.post("/transaction", data);
export const getUserSummary = (userId) => api.get(`/summary/${userId}`);
export const getRanking = (limit = 20) => api.get(`/ranking?limit=${limit}`);
