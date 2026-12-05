"use strict";
const { Model } = require("sequelize");
const toOrderedJSON = require("../utils/toOrderedJSON");

module.exports = (sequelize, DataTypes) => {
  class PendingVersion extends Model {
    toJSON() {
      return toOrderedJSON(this);
    }
  }

  PendingVersion.init(
    {
      resource: DataTypes.STRING(20),
      recordId: DataTypes.INTEGER,
      authorId: DataTypes.INTEGER,
      baseVersion: DataTypes.INTEGER,
      data: DataTypes.JSONB,
    },
    {
      sequelize,
      modelName: "PendingVersion",
    },
  );

  return PendingVersion;
};
