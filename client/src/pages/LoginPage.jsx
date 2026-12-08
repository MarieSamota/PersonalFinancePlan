import { useState } from "react";
import { getErrorMessage, login, register } from "../api";
import { Field } from "../ui/Field";
import { Icon } from "../ui/Icon";
import { Wordmark } from "../ui/Logo";
import { Segmented } from "../ui/Segmented";
import { ThemeToggle } from "../ui/ThemeToggle";
import { LoginJar } from "./login/LoginJar";
import "./login/login.css";

const MODES = [
  { value: "login", label: "Вход" },
  { value: "register", label: "Регистрация" },
];

const TEXTS = {
  login: {
    title: "С возвращением!",
    subtitle: "Войдите, чтобы увидеть свой план на месяц.",
    submit: "Войти",
  },
  register: {
    title: "Новый аккаунт",
    subtitle: "Укажите почту и придумайте пароль.",
    submit: "Зарегистрироваться",
  },
};

const FEATURES = ["бюджеты", "цели", "общие цели"];

function invalidFields(err) {
  const status = err.response?.status;
  if (status === 400) {
    return (err.response.data?.details ?? []).map((detail) => detail.field);
  }
  if (status === 401) {
    return ["email", "password"];
  }
  if (status === 403 || status === 409) {
    return ["email"];
  }
  return [];
}

function joinIds(...ids) {
  return ids.filter(Boolean).join(" ") || undefined;
}

const NEEDS_VERIFICATION = import.meta.env.VITE_EMAIL_VERIFICATION !== "off";

export function LoginPage({ notice, onLogin }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(notice ? { text: notice, fields: [] } : null);
  const [sentTo, setSentTo] = useState(null);
  const texts = TEXTS[mode];
  const isInvalid = (field) => Boolean(error?.fields.includes(field));

  function changeMode(value) {
    setMode(value);
    setError(null);
    setSentTo(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setSentTo(null);
    try {
      if (mode === "login") {
        const response = await login(email, password);
        onLogin(response.data.token);
        return;
      }
      const response = await register(email, password);
      setEmail(response.data.email);
      setPassword("");
      setMode("login");
      setSentTo(response.data);
    } catch (err) {
      setError({ text: getErrorMessage(err), fields: invalidFields(err) });
    }
    setLoading(false);
  }

  return (
    <div className="page login-page">
      <div className="login-top">
        <ThemeToggle />
      </div>

      <div className="login-main">
        <section className="tile login-hero">
          <div className="login-wordmark">
            <Wordmark height={72} />
          </div>
          <div className="login-hero-body">
            <div className="login-hero-text">
              <h1 className="login-hero-title">
                Деньги
                <br />
                без суеты
              </h1>
              <p className="login-hero-lead">
                Откладывайте понемногу и смотрите, как наполняется копилка.
              </p>
              <ul className="login-features">
                {FEATURES.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            </div>
            <LoginJar />
          </div>
        </section>

        <section className="card login-card">
          <Segmented options={MODES} value={mode} onChange={changeMode} wide label="Вход или регистрация" />

          <div className="login-head">
            <h2 className="login-title">{texts.title}</h2>
            <p className="login-subtitle">{texts.subtitle}</p>
          </div>

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <Field label="Почта">
              {(props) => (
                <input
                  {...props}
                  className="input login-input"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  aria-invalid={isInvalid("email")}
                  aria-describedby={joinIds(isInvalid("email") && "login-error")}
                />
              )}
            </Field>

            <Field label="Пароль">
              {(props) => (
                <>
                  <div className="input-wrap">
                    <input
                      {...props}
                      className="input login-input"
                      type={showPassword ? "text" : "password"}
                      autoComplete={mode === "login" ? "current-password" : "new-password"}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      aria-invalid={isInvalid("password")}
                      aria-describedby={joinIds(
                        mode === "register" && "login-password-hint",
                        isInvalid("password") && "login-error",
                      )}
                    />
                    <button
                      type="button"
                      className="input-suffix login-eye"
                      aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      <Icon name={showPassword ? "eye-off" : "eye"} size={20} />
                    </button>
                  </div>
                  {mode === "register" && (
                    <span className="caption muted" id="login-password-hint">
                      От 6 до 16 символов, хотя бы одна буква и одна цифра
                    </span>
                  )}
                </>
              )}
            </Field>

            {error && (
              <p className="form-error" id="login-error" role="alert">
                {error.text}
              </p>
            )}

            <button type="submit" className="btn btn-primary btn-wide login-submit" disabled={loading}>
              {texts.submit}
            </button>
          </form>

          {(sentTo || NEEDS_VERIFICATION) && (
            <div className="notice login-notice" role="status">
              <span className="notice-icon">{sentTo ? <Icon name="check" size={16} /> : "i"}</span>
              <span>
                {!sentTo
                  ? "Новый аккаунт нужно подтвердить: после регистрации на почту придёт ссылка."
                  : sentTo.isVerified
                    ? "Аккаунт создан, можно войти."
                    : `Ссылка для подтверждения отправлена на ${sentTo.email}. После подтверждения можно войти.`}
              </span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
