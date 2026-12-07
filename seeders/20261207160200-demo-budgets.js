"use strict";

const { firstVerifiedUser } = require("../utils/demoUser");
const { generateInviteCode } = require("../utils/inviteCode");

const TEAM_TITLE = "Квартира";
const START_MONTH = "2026-12";

const PERSONAL_BUDGETS = [
  { category: "Продукты", limitAmount: 400 },
  { category: "Транспорт", limitAmount: 80 },
  { category: "Кафе", limitAmount: 50 },
  { category: "Развлечения", limitAmount: 120 },
];

const TEAM_BUDGETS = [
  { category: "Коммунальные", limitAmount: 150, periodMonths: 1 },
  { category: "Бытовая химия", limitAmount: 60, periodMonths: 2 },
];

const TEAM_EXPENSES = [
  { member: 0, category: "Коммунальные", amount: 72.5, date: "2026-12-03", description: "Свет и газ" },
  { member: 1, category: "Коммунальные", amount: 72.5, date: "2026-12-03", description: "Вода и отопление" },
  { member: 1, category: "Бытовая химия", amount: 22, date: "2026-12-05", description: "Порошок и губки" },
];

async function secondVerifiedUser(queryInterface, firstId) {
  const [user] = await queryInterface.sequelize.query(
    'SELECT "id" FROM "Users" WHERE "isVerified" = true AND "id" <> :firstId ORDER BY "id" LIMIT 1',
    {
      replacements: { firstId },
      type: queryInterface.sequelize.QueryTypes.SELECT,
    },
  );
  return user;
}

function findTeam(queryInterface, ownerId) {
  return queryInterface.rawSelect(
    "Teams",
    { where: { ownerId, title: TEAM_TITLE } },
    "id",
  );
}

module.exports = {
  async up(queryInterface) {
    const user = await firstVerifiedUser(queryInterface);
    if (!user || (await findTeam(queryInterface, user.id))) {
      return;
    }
    const second = await secondVerifiedUser(queryInterface, user.id);
    const members = second ? [user.id, second.id] : [user.id];
    const now = new Date();
    const stamps = { createdAt: now, updatedAt: now };

    await queryInterface.sequelize.transaction(async (transaction) => {
      const [team] = await queryInterface.bulkInsert(
        "Teams",
        [{ title: TEAM_TITLE, inviteCode: generateInviteCode(), ownerId: user.id, ...stamps }],
        { returning: ["id"], transaction },
      );
      await queryInterface.bulkInsert(
        "TeamMembers",
        members.map((userId) => ({ teamId: team.id, userId, ...stamps })),
        { transaction },
      );

      const personal = await queryInterface.rawSelect(
        "Budgets",
        {
          where: { userId: user.id, category: PERSONAL_BUDGETS.map((b) => b.category) },
          transaction,
        },
        "id",
      );
      const budgets = TEAM_BUDGETS.map((b) => ({ ...b, teamId: team.id }));
      if (!personal) {
        budgets.push(
          ...PERSONAL_BUDGETS.map((b) => ({ ...b, userId: user.id, periodMonths: 1 })),
        );
      }
      await queryInterface.bulkInsert(
        "Budgets",
        budgets.map((b) => ({
          userId: null,
          teamId: null,
          ...b,
          startMonth: START_MONTH,
          isRecurring: true,
          version: 1,
          ...stamps,
        })),
        { transaction },
      );

      await queryInterface.bulkInsert(
        "Transactions",
        TEAM_EXPENSES.filter((e) => e.member < members.length).map(
          ({ member, ...expense }) => ({
            ...expense,
            type: "expense",
            isRecurring: false,
            userId: members[member],
            teamId: team.id,
            ...stamps,
          }),
        ),
        { transaction },
      );
    });
  },

  async down(queryInterface) {
    const user = await firstVerifiedUser(queryInterface);
    if (!user) {
      return;
    }
    await queryInterface.sequelize.transaction(async (transaction) => {
      const teamId = await findTeam(queryInterface, user.id);
      if (teamId) {
        await queryInterface.bulkDelete("Transactions", { teamId }, { transaction });
        await queryInterface.bulkDelete("Teams", { id: teamId }, { transaction });
      }
      await queryInterface.bulkDelete(
        "Budgets",
        {
          userId: user.id,
          category: PERSONAL_BUDGETS.map((b) => b.category),
          startMonth: START_MONTH,
        },
        { transaction },
      );
    });
  },
};
