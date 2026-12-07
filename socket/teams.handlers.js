const db = require("../models/index");
const { teamRoom, userRoom, socketsCount } = require("./rooms");
const { budgetOverview } = require("../utils/budgetOverview");

const { TeamMember } = db;

function emitToTeam(io, teamId, event, payload, exceptUserId) {
  if (!io) {
    return;
  }
  const target = io.to(teamRoom(teamId));
  (exceptUserId ? target.except(userRoom(exceptUserId)) : target).emit(
    event,
    payload,
  );
}

function joinTeamRoom(io, userId, teamId) {
  io?.in(userRoom(userId)).socketsJoin(teamRoom(teamId));
}

function leaveTeamRoom(io, userId, teamId) {
  io?.in(userRoom(userId)).socketsLeave(teamRoom(teamId));
}

function closeTeamRoom(io, teamId) {
  io?.in(teamRoom(teamId)).socketsLeave(teamRoom(teamId));
}

async function emitTeamBudgets(io, teamId) {
  if (!io) {
    return;
  }
  try {
    emitToTeam(io, teamId, "team:budgets", await budgetOverview({ teamId }));
  } catch (err) {
    console.error(err);
  }
}

async function emitTeamTransaction(io, teamId, action, transaction, user) {
  emitToTeam(io, teamId, "team:transaction", {
    teamId,
    action,
    transaction: { ...transaction.toJSON(), user },
  });
  await emitTeamBudgets(io, teamId);
}

function registerTeamHandlers(io, socket) {
  const { id } = socket.data.user;

  TeamMember.findAll({ where: { userId: id }, attributes: ["teamId"] })
    .then((memberships) => {
      const rooms = memberships.map((m) => teamRoom(m.teamId));
      socket.join(rooms);
      if (rooms.length > 0 && socketsCount(io, userRoom(id)) === 1) {
        socket.to(rooms).emit("team:online", { userId: id });
      }
    })
    .catch((err) => console.error(err));

  socket.on("disconnecting", () => {
    const rooms = [...socket.rooms].filter((room) => room.startsWith("team:"));
    if (rooms.length > 0 && socketsCount(io, userRoom(id)) === 1) {
      socket.to(rooms).emit("team:offline", { userId: id });
    }
  });
}

module.exports = {
  registerTeamHandlers,
  emitToTeam,
  joinTeamRoom,
  leaveTeamRoom,
  closeTeamRoom,
  emitTeamBudgets,
  emitTeamTransaction,
};
