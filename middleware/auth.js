const { verifyToken } = require("../utils/jwt");

function auth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Токен не предоставлен" });
  }

  try {
    req.user = verifyToken(authHeader.slice("Bearer ".length));
    next();
  } catch {
    return res.status(401).json({ error: "Неверный или просроченный токен" });
  }
}

module.exports = auth;
