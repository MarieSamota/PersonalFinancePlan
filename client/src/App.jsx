import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { setUnauthorizedHandler, getTokenUser, isTokenAlive } from "./api";
import { clearHomeCache } from "./homeCache";
import { AuthContext } from "./hooks/useAuth";
import { socket } from "./socket";
import { Layout } from "./layout/Layout";
import { LoginPage } from "./pages/LoginPage";
import { HomePage } from "./pages/HomePage";
import { HistoryPage } from "./pages/HistoryPage";
import { GoalsPage } from "./pages/GoalsPage";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { BudgetsPage } from "./pages/BudgetsPage";

const EXPIRED = "Сессия истекла, войдите снова";

function loadNotice() {
  const saved = localStorage.getItem("token");
  return saved && !isTokenAlive(saved) ? EXPIRED : null;
}

function loadToken() {
  const saved = localStorage.getItem("token");
  if (saved && isTokenAlive(saved)) {
    return saved;
  }
  localStorage.removeItem("token");
  return null;
}

function App() {
  const [notice, setNotice] = useState(loadNotice);
  const [token, setToken] = useState(loadToken);

  const logout = useCallback(() => {
    clearHomeCache();
    localStorage.removeItem("token");
    setToken(null);
  }, []);

  const handleExpired = useCallback(() => {
    logout();
    setNotice(EXPIRED);
  }, [logout]);

  useEffect(() => {
    setUnauthorizedHandler(handleExpired);
  }, [handleExpired]);

  useEffect(() => {
    if (!token) return;
    function handleError(err) {
      if (err.message === "Unauthorized") handleExpired();
    }
    socket.auth = { token };
    socket.on("connect_error", handleError);
    socket.connect();
    return () => {
      socket.off("connect_error", handleError);
      socket.disconnect();
    };
  }, [token, handleExpired]);

  const login = useCallback((newToken) => {
    clearHomeCache();
    localStorage.setItem("token", newToken);
    setToken(newToken);
    setNotice(null);
  }, []);

  const auth = useMemo(
    () => ({ user: token ? getTokenUser(token) : null, logout }),
    [token, logout],
  );

  if (!token) {
    return (
      <Routes>
        <Route path="*" element={<LoginPage notice={notice} onLogin={login} />} />
      </Routes>
    );
  }

  return (
    <AuthContext.Provider value={auth}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="budgets" element={<BudgetsPage />} />
          <Route path="goals" element={<GoalsPage />} />
          <Route path="goals/:id" element={<GoalsPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </AuthContext.Provider>
  );
}

export default App;
