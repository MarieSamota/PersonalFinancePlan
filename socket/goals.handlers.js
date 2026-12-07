const db = require("../models/index");
const { goalRoom, userRoom, socketsCount } = require("./rooms");
const { parseId } = require("../utils/parseId");
const { messageView } = require("../utils/goalView");
const { check } = require("../middleware/validate");
const { bodyMessages } = require("../validators/messages");
const { messageSchema } = require("../validators/goal.schema");

const { GoalMember, GoalMessage } = db;

class GoalError extends Error {}

function errorMessage(err) {
  if (err instanceof GoalError) {
    return err.message;
  }
  if (err.name === "SequelizeValidationError") {
    const first = err.errors.find((e) => e.type !== "string violation");
    return first ? first.message : "Некорректные данные";
  }
  console.error(err);
  return "Ошибка сервера";
}

async function requireMember(goalId, userId) {
  const id = parseId(goalId);
  const membership =
    id &&
    (await GoalMember.findOne({ where: { goalId: id, userId }, include: "goal" }));
  if (!membership) {
    throw new GoalError("Цель не найдена");
  }
  return membership.goal;
}

async function sharedGoalRooms(userId) {
  const memberships = await GoalMember.findAll({
    where: { userId },
    include: { association: "goal", attributes: ["inviteCode"] },
  });
  return memberships
    .filter((m) => m.goal.isShared)
    .map((m) => goalRoom(m.goalId));
}

function registerGoalHandlers(io, socket) {
  const user = socket.data.user;
  const presence = { userId: user.id, email: user.email };

  function on(event, handler) {
    socket.on(event, async (payload, ack) => {
      const reply = typeof ack === "function" ? ack : () => {};
      try {
        reply(await handler(payload ?? {}));
      } catch (err) {
        reply({ error: errorMessage(err) });
      }
    });
  }

  function announce(event, isLast) {
    if (isLast(socketsCount(io, userRoom(user.id)))) {
      sharedGoalRooms(user.id)
        .then((rooms) => {
          if (rooms.length > 0) {
            io.to(rooms).except(userRoom(user.id)).emit(event, presence);
          }
        })
        .catch((err) => console.error(err));
    }
  }

  announce("goal:online", (count) => count === 1);
  socket.on("disconnect", () => announce("goal:offline", (count) => count === 0));

  on("goal:open", async ({ goalId }) => {
    const goal = await requireMember(goalId, user.id);
    socket.join(goalRoom(goal.id));
    return {};
  });

  on("goal:close", async ({ goalId }) => {
    const id = parseId(goalId);
    if (id) {
      socket.leave(goalRoom(id));
    }
    return {};
  });

  on("goal:message", async ({ goalId, text }) => {
    const { error, value } = check(messageSchema, { text }, bodyMessages);
    if (error) {
      throw new GoalError(error.details[0].message);
    }
    const goal = await requireMember(goalId, user.id);
    if (!goal.isShared) {
      throw new GoalError("У личной цели нет ленты");
    }
    const message = await GoalMessage.create({
      goalId: goal.id,
      userId: user.id,
      type: "message",
      text: value.text,
    });
    io.to(goalRoom(goal.id)).emit(
      "goal:message",
      messageView(message, user.email),
    );
    return {};
  });

  socket.on("goal:typing", (payload) => {
    const goalId = parseId(payload?.goalId);
    const room = goalRoom(goalId);
    if (goalId && socket.rooms.has(room)) {
      socket.to(room).emit("goal:typing", { goalId, ...presence });
    }
  });
}

module.exports = registerGoalHandlers;
