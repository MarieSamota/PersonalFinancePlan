import { useState } from "react";
import { login, getErrorMessage } from "../api";
import { WalletIcon } from "./WalletIcon";

export function LoginForm({ notice, onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const response = await login(email, password);
      onLogin(response.data.token);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <form className="login-form card" onSubmit={handleSubmit}>
        <div className="login-logo">
          <WalletIcon size={26} />
        </div>
        <h2>Финансы</h2>
        <p className="login-subtitle">
          Войдите, чтобы вести учёт доходов и расходов
        </p>

        <label className="login-field">
          <span>Email</span>
          <input
            type="email"
            placeholder="name@example.com"
            autoComplete="email"
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label className="login-field">
          <span>Пароль</span>
          <input
            type="password"
            placeholder="Введите пароль"
            autoComplete="current-password"
            maxLength={72}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>

        {(error ?? notice) && (
          <p className="form-error" role="alert">
            {error ?? notice}
          </p>
        )}

        <button type="submit" disabled={submitting}>
          {submitting ? "Вход..." : "Войти"}
        </button>
      </form>
    </div>
  );
}
