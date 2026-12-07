const jwt = require("jsonwebtoken");

function signToken(user) {
  return jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, {
    expiresIn: "1h",
  });
}

function verifyToken(token) {
  const { id, email } = jwt.verify(token, process.env.JWT_SECRET);
  return { id, email };
}

module.exports = { signToken, verifyToken };
