async function firstVerifiedUser(queryInterface) {
  const [user] = await queryInterface.sequelize.query(
    'SELECT "id" FROM "Users" WHERE "isVerified" = true ORDER BY "id" LIMIT 1',
    { type: queryInterface.sequelize.QueryTypes.SELECT },
  );
  return user;
}

module.exports = { firstVerifiedUser };
