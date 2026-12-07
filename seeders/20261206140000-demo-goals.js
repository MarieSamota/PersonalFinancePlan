"use strict";

const { firstVerifiedUser } = require("../utils/demoUser");

const DEMO_GOALS = [
  {
    title: "Отпуск в Грузии",
    targetAmount: 2000,
    deadline: "2027-06-01",
    tags: ["путешествия", "лето"],
    contributions: [
      { amount: 150, date: "2026-08-05", note: "с зарплаты" },
      { amount: 200, date: "2026-09-05", note: "с зарплаты" },
      { amount: 120, date: "2026-10-05", note: "со стипендии" },
    ],
  },
  {
    title: "Новый ноутбук",
    targetAmount: 2500,
    deadline: "2027-01-15",
    tags: ["техника", "учёба"],
    contributions: [
      { amount: 300, date: "2026-09-10", note: "подработка" },
      { amount: 250, date: "2026-10-10", note: "подработка" },
    ],
  },
  {
    title: "Финансовая подушка",
    targetAmount: 1000,
    deadline: "2026-12-31",
    tags: ["резерв"],
    contributions: [
      { amount: 400, date: "2026-08-20", note: "" },
      { amount: 350, date: "2026-09-20", note: "" },
      { amount: 300, date: "2026-10-01", note: "" },
    ],
  },
];

const TITLES = DEMO_GOALS.map((goal) => goal.title);

module.exports = {
  async up(queryInterface) {
    const user = await firstVerifiedUser(queryInterface);
    if (!user) {
      return;
    }

    const existing = await queryInterface.rawSelect(
      "Goals",
      { where: { userId: user.id, title: TITLES } },
      "id",
    );
    if (existing) {
      return;
    }

    const now = new Date();
    await queryInterface.sequelize.transaction(async (transaction) => {
      for (const { contributions, ...goal } of DEMO_GOALS) {
        const [created] = await queryInterface.bulkInsert(
          "Goals",
          [{ ...goal, userId: user.id, createdAt: now, updatedAt: now }],
          { returning: ["id"], transaction },
        );
        await queryInterface.bulkInsert(
          "GoalContributions",
          contributions.map((c) => ({
            ...c,
            goalId: created.id,
            createdAt: now,
            updatedAt: now,
          })),
          { transaction },
        );
      }
    });
  },

  async down(queryInterface) {
    const user = await firstVerifiedUser(queryInterface);
    if (user) {
      await queryInterface.bulkDelete("Goals", {
        userId: user.id,
        title: TITLES,
      });
    }
  },
};
