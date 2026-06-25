import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000/api";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { Accept: "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("auth_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export async function login(email: string, password: string) {
  const { data } = await api.post("/auth/login", { email, password });
  localStorage.setItem("auth_token", data.token);
  localStorage.setItem("auth_user", JSON.stringify(data.user));
  return data;
}

export async function logout() {
  await api.post("/auth/logout");
  localStorage.removeItem("auth_token");
  localStorage.removeItem("auth_user");
}

export async function getDashboard() {
  const { data } = await api.get("/dashboard");
  return data.data;
}

export async function getCollection(path: string, params: Record<string, unknown> = {}) {
  const { data } = await api.get(path, { params });
  return data;
}
