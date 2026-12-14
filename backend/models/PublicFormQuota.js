module.exports = (sequelize, DataTypes) => sequelize.define("PublicFormQuota", {
  key: { type: DataTypes.STRING(100), primaryKey: true },
  count: { type: DataTypes.INTEGER, allowNull: false },
  reset_at: { type: DataTypes.DATE, allowNull: false }
}, {
  tableName: "public_form_quotas",
  timestamps: false,
  indexes: [{ fields: ["reset_at"] }]
});
