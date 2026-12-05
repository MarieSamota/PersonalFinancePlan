const { parseUser, makeUser } = require("../utils/authUser");

function appAuth(req, res, next) {
  const userId = parseUser(req.query.auth);
  if (userId === null) {
    return res.redirect("/app/login");
  }

  req.user = makeUser(userId);
  res.locals.user = req.user;
  res.locals.auth = `?auth=${userId}`;
  next();
}

module.exports = appAuth;
