const jwt = require("jsonwebtoken");
const { verifyToken } = require("../utils/jwt");

function socketAuth(socket, next) {
  try {
    const token = socket.handshake.auth?.token;
    socket.data.user = verifyToken(token);
    socket.data.expiresAt = jwt.decode(token).exp * 1000;
    next();
  } catch {
    next(new Error("Unauthorized"));
  }
}

module.exports = socketAuth;
