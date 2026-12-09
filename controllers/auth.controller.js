const bcrypt = require("bcrypt");
const crypto = require("crypto");
const { Op, UniqueConstraintError } = require("sequelize");
const db = require("../models/index");
const { signToken } = require("../utils/jwt");
const { sendVerificationEmail, escapeHtml } = require("../utils/mailer");
const { favicon, jarLight, jarDark, wordLight, wordDark } = require("../utils/brandAssets");
const HttpError = require("../utils/httpError");

const { User } = db;

const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_MINUTES = 5;

function emailTaken(res) {
  return res
    .status(409)
    .json({ error: "Пользователь с таким email уже зарегистрирован" });
}

function lockedMessage(lockedUntil) {
  const minutes = Math.ceil((lockedUntil - Date.now()) / 60000);
  return `Вход временно заблокирован из-за неудачных попыток. Попробуйте через ${minutes} мин.`;
}

async function register(req, res) {
  const { email, password } = req.body;

  const existing = await User.findOne({ where: { email } });
  if (existing) {
    return emailTaken(res);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const needsVerification = process.env.EMAIL_VERIFICATION !== "off";
  const emailVerificationToken = needsVerification
    ? crypto.randomBytes(32).toString("hex")
    : null;

  let user;
  try {
    user = await User.create({
      email,
      passwordHash,
      isVerified: !needsVerification,
      emailVerificationToken,
    });
  } catch (err) {
    if (err instanceof UniqueConstraintError) {
      return emailTaken(res);
    }
    throw err;
  }

  if (needsVerification) {
    try {
      await sendVerificationEmail(email, emailVerificationToken);
    } catch (err) {
      console.error(`Не удалось отправить письмо на ${email}: ${err.message}`);
      await user.destroy();
      throw new HttpError(
        503,
        "Не удалось отправить письмо с подтверждением. Попробуйте позже",
      );
    }
  }

  res
    .status(201)
    .json({ id: user.id, email: user.email, isVerified: user.isVerified });
}

async function claimLoginAttempt(user) {
  await User.update(
    { failedLoginAttempts: 0, lockedUntil: null },
    { where: { id: user.id, lockedUntil: { [Op.lte]: new Date() } } },
  );
  const [count, rows] = await User.update(
    { failedLoginAttempts: db.sequelize.literal('"failedLoginAttempts" + 1') },
    {
      where: {
        id: user.id,
        lockedUntil: null,
        failedLoginAttempts: { [Op.lt]: MAX_LOGIN_ATTEMPTS },
      },
      returning: true,
    },
  );
  return count ? rows[0].failedLoginAttempts : null;
}

function lockedResponse(res, lockedUntil) {
  const until = lockedUntil ?? new Date(Date.now() + LOCK_MINUTES * 60000);
  return res.status(429).json({ error: lockedMessage(until) });
}

async function login(req, res) {
  const { email, password } = req.body;

  const user = await User.findOne({ where: { email } });
  if (!user) {
    return res.status(401).json({ error: "Неверный email или пароль" });
  }

  const attempt = await claimLoginAttempt(user);
  if (attempt === null) {
    await user.reload();
    return lockedResponse(res, user.lockedUntil);
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    if (attempt >= MAX_LOGIN_ATTEMPTS) {
      const lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60000);
      await user.update({ lockedUntil });
      return lockedResponse(res, lockedUntil);
    }
    return res.status(401).json({ error: "Неверный email или пароль" });
  }

  await User.update(
    { failedLoginAttempts: 0, lockedUntil: null },
    { where: { id: user.id } },
  );

  if (!user.isVerified) {
    return res.status(403).json({ error: "Email не подтверждён" });
  }

  const token = signToken(user);

  res.status(200).json({ token });
}

async function profile(req, res) {
  const user = await User.findByPk(req.user.id);
  if (!user) {
    return res.status(404).json({ error: "Пользователь не найден" });
  }

  res.status(200).json({
    id: user.id,
    email: user.email,
    isVerified: user.isVerified,
  });
}

function buildVerifyPage({ ok, badge, title, message }) {
  const rawUrl = (process.env.CLIENT_URL || "/").trim().replace(/\/+$/, "") || "/";
  const loginUrl = escapeHtml(rawUrl);
  const safeBadge = escapeHtml(badge);
  const safeTitle = escapeHtml(title);
  const safeMessage = escapeHtml(message);
  const badgeClass = ok ? "badge ok" : "badge err";
  const btnText = ok ? "Войти в Kupiika" : "Открыть Kupiika";

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${safeTitle} — Kupiika</title>
<link rel="icon" type="image/svg+xml" href="${favicon}" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito:wght@500;700;800&display=swap" />
<style>
  :root {
    color-scheme: light dark;
    --bg: #f2f3f0;
    --card: #ffffff;
    --border: #dce2e3;
    --ink: #2e3a40;
    --muted: #56626a;
    --btn-bg: #535435;
    --btn-ink: #f2f3f0;
    --ok-bg: #e2ead8;
    --ok-ink: #38492d;
    --err-bg: #f0e1df;
    --err-ink: #6a3430;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #1a1f21;
      --card: #23292c;
      --border: #343d41;
      --ink: #e4e9e8;
      --muted: #a6b2b8;
      --btn-bg: #c9d5b5;
      --btn-ink: #23292c;
      --ok-bg: #32402b;
      --ok-ink: #cfe0bd;
      --err-bg: #442b29;
      --err-ink: #eec4c0;
    }
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    min-height: 100vh;
    display: grid;
    place-items: center;
    padding: 24px 16px;
    background: var(--bg);
    color: var(--ink);
    font-family: "Nunito", -apple-system, "Segoe UI", Helvetica, Arial, sans-serif;
  }
  .card {
    width: 100%;
    max-width: 460px;
    display: flex;
    flex-direction: column;
    align-items: center;
    background: var(--card);
    border: 1px solid var(--border);
    border-radius: 28px;
    padding: 36px 32px;
    text-align: center;
    box-shadow: 0 18px 40px -28px rgba(46, 58, 64, 0.28);
  }
  .brand {
    display: flex;
    align-items: flex-start;
    justify-content: center;
    gap: 11px;
    margin-bottom: 22px;
  }
  .brand img {
    display: block;
    width: auto;
  }
  .brand-jar {
    height: 40px;
    margin-top: 2px;
  }
  .brand-word {
    height: 56px;
  }
  .brand-dark {
    display: none;
  }
  @media (prefers-color-scheme: dark) {
    .brand-light { display: none; }
    .brand-dark { display: flex; }
  }
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 16px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 800;
    margin-bottom: 18px;
  }
  .badge.ok { background: var(--ok-bg); color: var(--ok-ink); }
  .badge.err { background: var(--err-bg); color: var(--err-ink); }
  h1 {
    margin: 0 0 12px;
    font-size: 26px;
    line-height: 1.25;
    font-weight: 800;
    letter-spacing: -0.02em;
  }
  p {
    margin: 0 0 28px;
    font-size: 16px;
    line-height: 1.55;
    color: var(--muted);
  }
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 48px;
    padding: 12px 28px;
    border-radius: 999px;
    background: var(--btn-bg);
    color: var(--btn-ink);
    font-size: 16px;
    font-weight: 800;
    text-decoration: none;
    transition: opacity 0.15s ease;
  }
  .btn:hover { opacity: 0.9; }
</style>
</head>
<body>
  <main class="card">
    <div class="brand brand-light">
      <img class="brand-jar" src="${jarLight}" alt="" />
      <img class="brand-word" src="${wordLight}" alt="Kupiika" />
    </div>
    <div class="brand brand-dark">
      <img class="brand-jar" src="${jarDark}" alt="" />
      <img class="brand-word" src="${wordDark}" alt="Kupiika" />
    </div>
    <div class="${badgeClass}">${safeBadge}</div>
    <h1>${safeTitle}</h1>
    <p>${safeMessage}</p>
    <a class="btn" href="${loginUrl}">${btnText}</a>
  </main>
</body>
</html>`;
}

function wantsHtmlResponse(req) {
  const accept = String(req.get("accept") || "").toLowerCase();
  return accept.includes("text/html") || accept.includes("application/xhtml+xml");
}

async function verifyEmail(req, res) {
  const { token } = req.params;
  const html = wantsHtmlResponse(req);

  const user = await User.findOne({
    where: { emailVerificationToken: token },
  });
  if (!user) {
    const errorText = "Неверный или уже использованный токен подтверждения";
    if (html) {
      return res
        .status(400)
        .type("html")
        .send(
          buildVerifyPage({
            ok: false,
            badge: "Ссылка недействительна",
            title: "Не удалось подтвердить почту",
            message:
              "Ссылка устарела или уже была использована. Если почта уже подтверждена, просто войдите в аккаунт.",
          }),
        );
    }
    return res.status(400).json({ error: errorText });
  }

  user.isVerified = true;
  user.emailVerificationToken = null;
  await user.save();

  if (html) {
    return res
      .status(200)
      .type("html")
      .send(
        buildVerifyPage({
          ok: true,
          badge: "Аккаунт активирован",
          title: "Почта подтверждена",
          message:
            "Спасибо! Ваш адрес электронной почты успешно подтверждён — теперь можно войти в Kupiika.",
        }),
      );
  }

  res.status(200).json({ message: "Email подтверждён, теперь можно войти" });
}

module.exports = { register, login, profile, verifyEmail };
