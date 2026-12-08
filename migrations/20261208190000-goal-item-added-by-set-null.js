"use strict";

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.sequelize.query(
        'ALTER TABLE "GoalItems" ALTER COLUMN "addedById" DROP NOT NULL',
        { transaction },
      );
      await queryInterface.sequelize.query(
        'ALTER TABLE "GoalItems" DROP CONSTRAINT IF EXISTS "GoalItems_addedById_fkey"',
        { transaction },
      );
      await queryInterface.sequelize.query(
        'ALTER TABLE "GoalItems" ADD CONSTRAINT "GoalItems_addedById_fkey" FOREIGN KEY ("addedById") REFERENCES "Users"("id") ON DELETE SET NULL ON UPDATE CASCADE',
        { transaction },
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.sequelize.query(
        'UPDATE "GoalItems" SET "addedById" = "Goals"."userId" FROM "Goals" WHERE "Goals"."id" = "GoalItems"."goalId" AND "GoalItems"."addedById" IS NULL',
        { transaction },
      );
      await queryInterface.sequelize.query(
        'ALTER TABLE "GoalItems" DROP CONSTRAINT IF EXISTS "GoalItems_addedById_fkey"',
        { transaction },
      );
      await queryInterface.sequelize.query(
        'ALTER TABLE "GoalItems" ADD CONSTRAINT "GoalItems_addedById_fkey" FOREIGN KEY ("addedById") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE',
        { transaction },
      );
      await queryInterface.sequelize.query(
        'ALTER TABLE "GoalItems" ALTER COLUMN "addedById" SET NOT NULL',
        { transaction },
      );
    });
  },
};
