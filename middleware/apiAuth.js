const { parseUser } = require("../utils/authUser");

function apiAuth(req, res, next) {
  const userId = parseUser(req.query.auth);
  if (userId === null) {
    return res.status(401).json({
      error:
        "Требуется авторизация: добавьте к адресу параметр ?auth= с номером пользователя, например ?auth=1",
    });
  }

  req.user = { id: userId, name: `Пользователь ${userId}` };
  next();
}

module.exports = apiAuth;
