const socketAuth = require("./auth");
const { userRoom } = require("./rooms");
const { registerTeamHandlers } = require("./teams.handlers");
const registerGoalHandlers = require("./goals.handlers");

function initSocket(io) {
  io.use(socketAuth);

  io.on("connection", (socket) => {
    const { id, email } = socket.data.user;
    console.log("User connected", socket.id, email);
    socket.join(userRoom(id));
    const expiry = setTimeout(
      () => socket.disconnect(true),
      socket.data.expiresAt - Date.now(),
    );

    registerTeamHandlers(io, socket);

    registerGoalHandlers(io, socket);

    socket.on("disconnect", (reason) => {
      clearTimeout(expiry);
      console.log("User disconnected", socket.id, email, reason);
    });
  });
}

module.exports = initSocket;
