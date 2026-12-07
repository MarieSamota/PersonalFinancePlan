import axios from "axios";

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL}/api`,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let onUnauthorized = () => {};

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem("token")) {
      localStorage.removeItem("token");
      onUnauthorized();
    }
    return Promise.reject(error);
  },
);

export const login = (email, password) =>
  api.post("/auth/login", { email, password });

export const fetchItems = (search, signal) =>
  api.get("/transactions", {
    params: search ? { search } : undefined,
    signal,
  });
export const addItem = (item) => api.post("/transactions", item);
export const updateItem = (id, updated) =>
  api.put(`/transactions/${id}`, updated);
export const deleteItem = (id) => api.delete(`/transactions/${id}`);

function readToken(token) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(payload), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

export function getTokenUser(token) {
  const data = readToken(token);
  return data && { id: data.id, email: data.email };
}

export function isTokenAlive(token) {
  const data = readToken(token);
  return Boolean(data?.exp) && data.exp * 1000 > Date.now();
}

export function getErrorMessage(err) {
  if (err.response) {
    if (err.response.status >= 500) {
      return "Ошибка сервера. Попробуйте позже.";
    }
    const details = err.response.data?.details;
    if (details?.length) {
      return details.map((d) => d.message).join("\n");
    }
    return err.response.data?.error ?? `Ошибка ${err.response.status}`;
  }
  if (err.request) {
    return "Нет соединения с сервером";
  }
  return err.message;
}
