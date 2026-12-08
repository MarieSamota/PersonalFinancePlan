import axios from "axios";
import { invalidateHomeScope, scopeFromUrl } from "./homeCache";

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL}/api`,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let onUnauthorized = () => {};

export default api;

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

api.interceptors.response.use(
  (response) => {
    const method = response.config?.method?.toLowerCase();
    const url = response.config?.url ?? "";
    if (method && method !== "get" && !url.startsWith("/auth/")) {
      invalidateHomeScope(scopeFromUrl(url));
    }
    return response;
  },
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
export const register = (email, password) =>
  api.post("/auth/register", { email, password });

export const fetchItems = (search, signal) =>
  api.get("/transactions", {
    params: search ? { search } : undefined,
    signal,
  });
export const addItem = (item) => api.post("/transactions", item);
export const updateItem = (id, updated) =>
  api.put(`/transactions/${id}`, updated);
export const deleteItem = (id) => api.delete(`/transactions/${id}`);

export const fetchGoals = (params, signal) =>
  api.get("/goals", { params, signal });
export const fetchGoal = (id, signal) => api.get(`/goals/${id}`, { signal });
export const createGoal = (goal) => api.post("/goals", goal);
export const updateGoal = (id, goal) => api.put(`/goals/${id}`, goal);
export const deleteGoal = (id) => api.delete(`/goals/${id}`);
export const addContribution = (goalId, contribution) =>
  api.post(`/goals/${goalId}/contributions`, contribution);
export const updateContribution = (goalId, id, contribution) =>
  api.patch(`/goals/${goalId}/contributions/${id}`, contribution);
export const deleteContribution = (goalId, id) =>
  api.delete(`/goals/${goalId}/contributions/${id}`);
export const addGoalTag = (goalId, tag) =>
  api.post(`/goals/${goalId}/tags`, { tag });
export const deleteGoalTag = (goalId, tag) =>
  api.delete(`/goals/${goalId}/tags/${encodeURIComponent(tag)}`);
export const joinGoal = (code) => api.post("/goals/join", { code });
export const leaveGoal = (id) => api.post(`/goals/${id}/leave`);
export const fetchMessages = (id, before, signal) =>
  api.get(`/goals/${id}/messages`, { params: { limit: 50, before }, signal });
export const addGoalItem = (id, item) => api.post(`/goals/${id}/items`, item);
export const updateGoalItem = (id, itemId, item) =>
  api.patch(`/goals/${id}/items/${itemId}`, item);
export const deleteGoalItem = (id, itemId) =>
  api.delete(`/goals/${id}/items/${itemId}`);
export const buyGoalItem = (id, itemId, amount) =>
  api.post(`/goals/${id}/items/${itemId}/buy`, { amount });
export const unbuyGoalItem = (id, itemId) =>
  api.delete(`/goals/${id}/items/${itemId}/buy`);

export const fetchBudgets = (teamId, signal) =>
  api.get("/budgets", { params: teamId ? { teamId } : undefined, signal });
export const createBudget = (budget) => api.post("/budgets", budget);
export const updateBudget = (id, budget) => api.put(`/budgets/${id}`, budget);
export const deleteBudget = (id) => api.delete(`/budgets/${id}`);

export const fetchTeams = (signal) => api.get("/teams", { signal });
export const fetchTeam = (id, signal) => api.get(`/teams/${id}`, { signal });
export const fetchTeamTransactions = (id, signal) =>
  api.get(`/teams/${id}/transactions`, { signal });
export const createTeam = (title) => api.post("/teams", { title });
export const updateTeam = (id, title) => api.patch(`/teams/${id}`, { title });
export const joinTeam = (code) => api.post("/teams/join", { code });
export const deleteTeam = (id) => api.delete(`/teams/${id}`);
export const removeMember = (teamId, userId) =>
  api.delete(`/teams/${teamId}/members/${userId}`);

export const fetchAnalytics = (from, to, signal) =>
  api.get("/analytics", { params: { from, to }, signal });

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
