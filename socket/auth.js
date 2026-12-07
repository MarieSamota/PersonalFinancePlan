const { verifyToken } = require("../utils/jwt");

function socketAuth(socket, next) {
  try {
    socket.data.user = verifyToken(socket.handshake.auth?.token);
    next();
  } catch {
    next(new Error("Unauthorized"));
  }
}

module.exports = socketAuth;
