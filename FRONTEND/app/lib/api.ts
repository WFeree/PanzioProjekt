import axios from "axios";
import { notifyAuthChange } from "~/lib/auth";

export const api = axios.create({
  baseURL: "https://localhost:7033",
  headers: { "Content-Type": "application/json" },
});

// Attach the token (from either storage) to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token") ?? sessionStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the token expired, clear it and send the user to /login
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const isLoginCall = error.config?.url?.includes("/api/auth/login");
    if (axios.isAxiosError(error) && error.response?.status === 401 && !isLoginCall) {
      localStorage.removeItem("token");
      localStorage.removeItem("guest");
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("guest");
      notifyAuthChange();
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);
