function goalRoom(goalId) {
  return `goal:${goalId}`;
}

function teamRoom(teamId) {
  return `team:${teamId}`;
}

function userRoom(userId) {
  return `user:${userId}`;
}

function socketsCount(io, room) {
  return io.sockets.adapter.rooms.get(room)?.size ?? 0;
}

function isOnline(io, userId) {
  return io ? socketsCount(io, userRoom(userId)) > 0 : false;
}

module.exports = { goalRoom, teamRoom, userRoom, socketsCount, isOnline };
