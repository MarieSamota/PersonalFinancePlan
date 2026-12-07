const db = require("../models/index");
const HttpError = require("../utils/httpError");
const { withInviteCode } = require("../utils/inviteCode");
const { isOnline } = require("../socket/rooms");
const {
  emitToTeam,
  joinTeamRoom,
  leaveTeamRoom,
  closeTeamRoom,
} = require("../socket/teams.handlers");

const { Team, TeamMember, Transaction, sequelize } = db;

function teamDto(team, userId, membersCount) {
  return {
    id: team.id,
    title: team.title,
    inviteCode: team.inviteCode,
    ownerId: team.ownerId,
    role: team.ownerId === userId ? "owner" : "member",
    membersCount,
  };
}

async function findTeam(id, userId) {
  const team = await Team.findForMember(id, userId);
  if (!team) {
    throw new HttpError(404, "Команда не найдена");
  }
  return team;
}

function requireOwner(team, userId, message) {
  if (team.ownerId !== userId) {
    throw new HttpError(403, message);
  }
}

async function teamDetail(req, team) {
  const members = await TeamMember.findAll({
    where: { teamId: team.id },
    include: { association: "user", attributes: ["id", "email"] },
    order: [
      ["createdAt", "ASC"],
      ["id", "ASC"],
    ],
  });
  const io = req.app.get("io");
  return {
    ...teamDto(team, req.user.id, members.length),
    members: members.map((m) => ({
      id: m.user.id,
      email: m.user.email,
      role: m.user.id === team.ownerId ? "owner" : "member",
      online: isOnline(io, m.user.id),
    })),
  };
}

function createTeam(title, ownerId) {
  return withInviteCode((inviteCode) =>
    sequelize.transaction(async (transaction) => {
      const team = await Team.create(
        { title, ownerId, inviteCode },
        { transaction },
      );
      await TeamMember.create(
        { teamId: team.id, userId: ownerId },
        { transaction },
      );
      return team;
    }),
  );
}

async function getAll(req, res) {
  const memberships = await TeamMember.findAll({
    where: { userId: req.user.id },
    include: "team",
    order: [
      ["createdAt", "ASC"],
      ["id", "ASC"],
    ],
  });
  const counts = await TeamMember.count({
    where: { teamId: memberships.map((m) => m.teamId) },
    group: ["teamId"],
  });
  const countOf = new Map(counts.map((c) => [c.teamId, c.count]));
  res
    .status(200)
    .json(
      memberships.map((m) =>
        teamDto(m.team, req.user.id, countOf.get(m.teamId)),
      ),
    );
}

async function getOne(req, res) {
  const team = await findTeam(Number(req.params.id), req.user.id);
  res.status(200).json(await teamDetail(req, team));
}

async function create(req, res) {
  const team = await createTeam(req.body.title, req.user.id);
  joinTeamRoom(req.app.get("io"), req.user.id, team.id);
  res.status(201).json(await teamDetail(req, team));
}

async function update(req, res) {
  const team = await findTeam(Number(req.params.id), req.user.id);
  requireOwner(team, req.user.id, "Изменить команду может только создатель");
  await team.update({ title: req.body.title });
  emitToTeam(req.app.get("io"), team.id, "team:updated", {
    team: {
      id: team.id,
      title: team.title,
      inviteCode: team.inviteCode,
      ownerId: team.ownerId,
    },
  });
  res.status(200).json(await teamDetail(req, team));
}

async function remove(req, res) {
  const team = await findTeam(Number(req.params.id), req.user.id);
  requireOwner(team, req.user.id, "Удалить команду может только создатель");
  await team.destroy();
  const io = req.app.get("io");
  emitToTeam(io, team.id, "team:deleted", { teamId: team.id, title: team.title });
  closeTeamRoom(io, team.id);
  res.status(204).end();
}

async function join(req, res) {
  const team = await Team.findOne({ where: { inviteCode: req.body.code } });
  if (!team) {
    throw new HttpError(404, "Команда с таким кодом не найдена");
  }
  const [, created] = await TeamMember.findOrCreate({
    where: { teamId: team.id, userId: req.user.id },
  });
  if (!created) {
    throw new HttpError(409, "Вы уже в этой команде");
  }
  const io = req.app.get("io");
  emitToTeam(
    io,
    team.id,
    "team:member-joined",
    {
      teamId: team.id,
      member: {
        id: req.user.id,
        email: req.user.email,
        role: "member",
        online: isOnline(io, req.user.id),
      },
    },
    req.user.id,
  );
  joinTeamRoom(io, req.user.id, team.id);
  res.status(200).json(await teamDetail(req, team));
}

async function removeMember(req, res) {
  const team = await findTeam(Number(req.params.id), req.user.id);
  const userId = Number(req.params.userId);
  if (userId === req.user.id) {
    if (team.ownerId === userId) {
      throw new HttpError(
        403,
        "Создатель не может выйти из команды – её можно удалить",
      );
    }
  } else {
    requireOwner(team, req.user.id, "Исключить участника может только создатель");
  }

  const deleted = await TeamMember.destroy({
    where: { teamId: team.id, userId },
  });
  if (deleted === 0) {
    throw new HttpError(404, "Участник не найден");
  }
  const io = req.app.get("io");
  emitToTeam(io, team.id, "team:member-left", {
    teamId: team.id,
    userId,
    removed: userId !== req.user.id,
  });
  leaveTeamRoom(io, userId, team.id);
  res.status(204).end();
}

async function transactions(req, res) {
  const team = await findTeam(Number(req.params.id), req.user.id);
  const list = await Transaction.findAll({
    where: { teamId: team.id },
    include: { association: "user", attributes: ["id", "email"] },
    order: [
      ["date", "DESC"],
      ["id", "DESC"],
    ],
  });
  res.status(200).json(list);
}

module.exports = {
  getAll,
  getOne,
  create,
  update,
  remove,
  join,
  removeMember,
  transactions,
};
