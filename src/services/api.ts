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

// ─── CRUD Operations ───────────────────────────────────────────────────────

export async function createItem(path: string, payload: Record<string, any>) {
  const { data } = await api.post(path, payload);
  return data;
}

export async function updateItem(path: string, id: number | string, payload: Record<string, any>) {
  const { data } = await api.put(`${path}/${id}`, payload);
  return data;
}

export async function patchItem(path: string, id: number | string, payload: Record<string, any>) {
  const { data } = await api.patch(`${path}/${id}`, payload);
  return data;
}

export async function deleteItem(path: string, id: number | string) {
  const { data } = await api.delete(`${path}/${id}`);
  return data;
}

// ─── Specific Resource Methods ─────────────────────────────────────────────

export async function createService(payload: Record<string, any>) {
  return createItem("/services", payload);
}

export async function updateService(id: number, payload: Record<string, any>) {
  return updateItem("/services", id, payload);
}

export async function deleteService(id: number) {
  return deleteItem("/services", id);
}

export async function createBooking(payload: Record<string, any>) {
  return createItem("/bookings", payload);
}

export async function updateBooking(id: number, payload: Record<string, any>) {
  return updateItem("/bookings", id, payload);
}

export async function cancelBooking(id: number) {
  return patchItem("/bookings", `${id}/cancel`, {});
}

export async function createEmployee(payload: Record<string, any>) {
  return createItem("/employees", payload);
}

export async function updateEmployee(id: number, payload: Record<string, any>) {
  return updateItem("/employees", id, payload);
}

export async function deleteEmployee(id: number) {
  return deleteItem("/employees", id);
}

export async function createCustomer(payload: Record<string, any>) {
  return createItem("/customers", payload);
}

export async function updateCustomer(id: number, payload: Record<string, any>) {
  return updateItem("/customers", id, payload);
}

export async function deleteCustomer(id: number) {
  return deleteItem("/customers", id);
}

export async function createVehicleCategory(payload: Record<string, any>) {
  return createItem("/vehicle-categories", payload);
}

export async function updateVehicleCategory(id: number, payload: Record<string, any>) {
  return updateItem("/vehicle-categories", id, payload);
}

export async function deleteVehicleCategory(id: number) {
  return deleteItem("/vehicle-categories", id);
}
