import { useCallback, useEffect, useMemo, useState } from "react";
import { setUnauthorizedHandler, getTokenUser, isTokenAlive } from "./api";
import { useSocketConnection } from "./hooks/useSocketConnection";
import { LoginForm } from "./components/LoginForm";
import { TransactionManager } from "./components/TransactionManager";
import { SharedPlans } from "./components/SharedPlans";
import { Notifications } from "./components/Notifications";
import "./App.css";

function loadToken() {
  const saved = localStorage.getItem("token");
  if (saved && isTokenAlive(saved)) {
    return saved;
  }
  localStorage.removeItem("token");
  return null;
}

function App() {
  const [token, setToken] = useState(loadToken);
  const [notice, setNotice] = useState(null);
  const [view, setView] = useState("transactions");
  const user = useMemo(() => (token ? getTokenUser(token) : null), [token]);

  const handleLogout = useCallback(() => {
    localStorage.removeItem("token");
    setToken(null);
  }, []);

  const handleExpired = useCallback(() => {
    handleLogout();
    setNotice("Сессия истекла, войдите снова");
  }, [handleLogout]);

  useEffect(() => {
    setUnauthorizedHandler(handleExpired);
  }, [handleExpired]);

  const connected = useSocketConnection(token, handleExpired);

  function handleLogin(newToken) {
    localStorage.setItem("token", newToken);
    setToken(newToken);
    setNotice(null);
  }

  if (!token) {
    return (
      <div className="app">
        <LoginForm notice={notice} onLogin={handleLogin} />
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Финансы</h1>
        <nav className="app-nav">
          <button
            className={view === "transactions" ? "active" : ""}
            onClick={() => setView("transactions")}
          >
            Транзакции
          </button>
          <button
            className={view === "plans" ? "active" : ""}
            onClick={() => setView("plans")}
          >
            Купийка
          </button>
        </nav>
        <div className="header-right">
          <div className="current-user">
            <span className="user-email" title={user?.email}>
              {user?.email}
            </span>
            <span className={`connection ${connected ? "online" : ""}`}>
              {connected ? "в сети" : "нет связи"}
            </span>
          </div>
          <button onClick={handleLogout}>Выйти</button>
        </div>
      </header>
      <Notifications />
      {view === "transactions" ? (
        <TransactionManager />
      ) : (
        <SharedPlans user={user} />
      )}
    </div>
  );
}

export default App;
