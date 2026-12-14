module.exports = (sequelize, DataTypes) => sequelize.define("AuthSession", {
  id: { type: DataTypes.UUID, primaryKey: true },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: "users", key: "id" },
    onDelete: "CASCADE"
  },
  refreshHash: { type: DataTypes.STRING(64), allowNull: false, unique: true },
  expiresAt: { type: DataTypes.DATE, allowNull: false }
}, {
  tableName: "auth_sessions",
  indexes: [{ fields: ["userId", "expiresAt"] }]
});
