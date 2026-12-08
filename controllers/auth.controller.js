const bcrypt = require("bcrypt");
const crypto = require("crypto");
const { Op, UniqueConstraintError } = require("sequelize");
const db = require("../models/index");
const { signToken } = require("../utils/jwt");
const { sendVerificationEmail } = require("../utils/mailer");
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

async function verifyEmail(req, res) {
  const { token } = req.params;

  const user = await User.findOne({
    where: { emailVerificationToken: token },
  });
  if (!user) {
    return res
      .status(400)
      .json({ error: "Неверный или уже использованный токен подтверждения" });
  }

  user.isVerified = true;
  user.emailVerificationToken = null;
  await user.save();

  res.status(200).json({ message: "Email подтверждён, теперь можно войти" });
}

module.exports = { register, login, profile, verifyEmail };
