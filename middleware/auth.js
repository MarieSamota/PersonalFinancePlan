const { verifyToken } = require("../utils/jwt");
const db = require("../models/index");

const INVALID = "Неверный или просроченный токен";

async function auth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Токен не предоставлен" });
  }

  let user;
  try {
    user = verifyToken(authHeader.slice("Bearer ".length));
  } catch {
    return res.status(401).json({ error: INVALID });
  }

  if (!(await db.User.findByPk(user.id, { attributes: ["id"] }))) {
    return res.status(401).json({ error: INVALID });
  }
  req.user = user;
  next();
}

module.exports = auth;
