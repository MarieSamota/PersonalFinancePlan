"use strict";

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.sequelize.query(
        'ALTER TABLE "GoalItems" DROP CONSTRAINT IF EXISTS "GoalItems_boughtById_fkey"',
        { transaction },
      );
      await queryInterface.sequelize.query(
        'ALTER TABLE "GoalItems" ADD CONSTRAINT "GoalItems_boughtById_fkey" FOREIGN KEY ("boughtById") REFERENCES "Users"("id") ON DELETE SET NULL ON UPDATE CASCADE',
        { transaction },
      );
      await queryInterface.sequelize.query(
        'ALTER TABLE "GoalItems" DROP CONSTRAINT IF EXISTS "goal_items_bought_complete"',
        { transaction },
      );
      await queryInterface.sequelize.query(
        'ALTER TABLE "GoalItems" ADD CONSTRAINT "goal_items_bought_complete" CHECK (("boughtAmount" IS NULL AND "boughtAt" IS NULL AND "boughtById" IS NULL) OR ("boughtAmount" IS NOT NULL AND "boughtAt" IS NOT NULL))',
        { transaction },
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.sequelize.query(
        'ALTER TABLE "GoalItems" DROP CONSTRAINT IF EXISTS "GoalItems_boughtById_fkey"',
        { transaction },
      );
      await queryInterface.sequelize.query(
        'ALTER TABLE "GoalItems" ADD CONSTRAINT "GoalItems_boughtById_fkey" FOREIGN KEY ("boughtById") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE',
        { transaction },
      );
      await queryInterface.sequelize.query(
        'ALTER TABLE "GoalItems" DROP CONSTRAINT IF EXISTS "goal_items_bought_complete"',
        { transaction },
      );
      await queryInterface.sequelize.query(
        'ALTER TABLE "GoalItems" ADD CONSTRAINT "goal_items_bought_complete" CHECK (("boughtById" IS NULL AND "boughtAmount" IS NULL AND "boughtAt" IS NULL) OR ("boughtById" IS NOT NULL AND "boughtAmount" IS NOT NULL AND "boughtAt" IS NOT NULL))',
        { transaction },
      );
    });
  },
};
