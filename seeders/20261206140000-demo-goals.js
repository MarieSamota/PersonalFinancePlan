"use strict";

const { firstVerifiedUser } = require("../utils/demoUser");
const { generateInviteCode } = require("../utils/inviteCode");
const {
  contributionEventText,
  purchaseEventText,
} = require("../utils/goals");

const OWNER = "owner";
const FRIEND = "friend";

const DEMO_GOALS = [
  {
    title: "Отпуск в Грузии",
    targetAmount: 2000,
    deadline: "2027-06-01",
    tags: ["путешествия", "лето"],
    color: "fog",
    contributions: [
      { amount: 150, at: "2026-08-05T09:00:00Z", note: "с зарплаты" },
      { amount: 200, at: "2026-09-05T09:00:00Z", note: "с зарплаты" },
      { amount: 120, at: "2026-10-05T09:00:00Z", note: "со стипендии" },
    ],
  },
  {
    title: "Новый ноутбук",
    targetAmount: 2500,
    deadline: "2027-01-15",
    tags: ["техника", "учёба"],
    color: "sage",
    contributions: [
      { amount: 300, at: "2026-09-10T09:00:00Z", note: "подработка" },
      { amount: 250, at: "2026-10-10T09:00:00Z", note: "подработка" },
    ],
  },
  {
    title: "Финансовая подушка",
    targetAmount: 1000,
    deadline: "2026-12-31",
    tags: ["резерв"],
    color: "moss",
    contributions: [
      { amount: 400, at: "2026-08-20T09:00:00Z" },
      { amount: 350, at: "2026-09-20T09:00:00Z" },
      { amount: 300, at: "2026-10-01T09:00:00Z" },
    ],
  },
  {
    title: "Погасить кредит за телефон",
    kind: "debt",
    targetAmount: 800,
    deadline: "2027-03-15",
    tags: ["кредит"],
    color: "rose",
    contributions: [
      { amount: 160, at: "2026-09-15T09:00:00Z", note: "платёж" },
      { amount: 160, at: "2026-10-15T09:00:00Z", note: "платёж" },
      { amount: 160, at: "2026-11-15T09:00:00Z", note: "платёж" },
    ],
  },
  {
    title: "Дача на выходные",
    targetAmount: 186,
    deadline: "2026-12-13",
    tags: ["дача"],
    color: "sand",
    shared: true,
    contributions: [
      { by: OWNER, amount: 60, at: "2026-12-05T07:00:00Z" },
      { by: FRIEND, amount: 33, at: "2026-12-06T08:45:00Z" },
      { by: OWNER, amount: 10, at: "2026-12-06T08:50:00Z" },
    ],
    items: [
      { title: "Мясо", plannedAmount: 40, by: FRIEND, boughtAmount: 38, at: "2026-12-06T07:40:00Z" },
      { title: "Уголь", plannedAmount: 10, by: OWNER, boughtAmount: 9, at: "2026-12-06T08:00:00Z" },
      { title: "Овощи", plannedAmount: 15 },
      { title: "Хлеб и соусы", plannedAmount: 8 },
      { title: "Вода", plannedAmount: 6 },
    ],
    chat: [
      { by: FRIEND, text: "Мясо возьму сама, я рядом с рынком", at: "2026-12-06T07:12:00Z" },
      { by: FRIEND, text: "Мне проще скинуть деньгами", at: "2026-12-06T08:40:00Z" },
      { by: OWNER, text: "Овощи куплю вечером", at: "2026-12-06T09:05:00Z" },
    ],
  },
];

const TITLES = DEMO_GOALS.map((goal) => goal.title);

async function secondVerifiedUser(queryInterface, owner) {
  const [user] = await queryInterface.sequelize.query(
    'SELECT "id" FROM "Users" WHERE "isVerified" = true AND "id" <> :ownerId ORDER BY "id" LIMIT 1',
    {
      replacements: { ownerId: owner.id },
      type: queryInterface.sequelize.QueryTypes.SELECT,
    },
  );
  return user;
}

module.exports = {
  async up(queryInterface) {
    const owner = await firstVerifiedUser(queryInterface);
    if (!owner) {
      return;
    }
    const friend = (await secondVerifiedUser(queryInterface, owner)) ?? owner;
    const userId = (by) => (by === FRIEND ? friend.id : owner.id);
    const now = new Date();
    const stamps = (at) => ({ createdAt: at, updatedAt: at });

    await queryInterface.sequelize.transaction(async (transaction) => {
      for (const goal of DEMO_GOALS) {
        const existing = await queryInterface.rawSelect(
          "Goals",
          { where: { userId: owner.id, title: goal.title }, transaction },
          "id",
        );
        if (existing) {
          continue;
        }

        const { contributions, items = [], chat = [], shared, ...fields } = goal;
        const [created] = await queryInterface.bulkInsert(
          "Goals",
          [
            {
              kind: "save",
              ...fields,
              inviteCode: shared ? generateInviteCode() : null,
              userId: owner.id,
              ...stamps(now),
            },
          ],
          { returning: ["id"], transaction },
        );
        const goalId = created.id;

        const members = [...new Set([owner.id, shared ? friend.id : owner.id])];
        await queryInterface.bulkInsert(
          "GoalMembers",
          members.map((id) => ({ goalId, userId: id, ...stamps(now) })),
          { transaction },
        );

        await queryInterface.bulkInsert(
          "GoalContributions",
          contributions.map((c) => ({
            goalId,
            userId: userId(c.by),
            amount: c.amount,
            date: c.at.slice(0, 10),
            note: c.note ?? "",
            ...stamps(new Date(c.at)),
          })),
          { transaction },
        );

        if (items.length > 0) {
          await queryInterface.bulkInsert(
            "GoalItems",
            items.map((item) => ({
              goalId,
              title: item.title,
              plannedAmount: item.plannedAmount,
              addedById: owner.id,
              boughtById: item.by ? userId(item.by) : null,
              boughtAmount: item.boughtAmount ?? null,
              boughtAt: item.at ? new Date(item.at) : null,
              ...stamps(now),
            })),
            { transaction },
          );
        }

        if (shared) {
          const feed = [
            ...contributions.map((c) => ({
              by: c.by,
              at: c.at,
              type: "event",
              text: contributionEventText(c.amount),
            })),
            ...items
              .filter((item) => item.by)
              .map((item) => ({
                by: item.by,
                at: item.at,
                type: "event",
                text: purchaseEventText(item.title, item.boughtAmount),
              })),
            ...chat.map((m) => ({ ...m, type: "message" })),
          ].sort((a, b) => a.at.localeCompare(b.at));

          await queryInterface.bulkInsert(
            "GoalMessages",
            feed.map((m) => ({
              goalId,
              userId: userId(m.by),
              type: m.type,
              text: m.text,
              ...stamps(new Date(m.at)),
            })),
            { transaction },
          );
        }
      }
    });
  },

  async down(queryInterface) {
    const owner = await firstVerifiedUser(queryInterface);
    if (owner) {
      await queryInterface.bulkDelete("Goals", {
        userId: owner.id,
        title: TITLES,
      });
    }
  },
};
