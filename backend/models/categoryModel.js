

const { DataTypes } = require("sequelize");
const { sanitizeRichText } = require("../utils/inputSafety");

module.exports = (sequelize) => {
  const Category = sequelize.define(
    "Category",
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      title: { type: DataTypes.STRING(99), allowNull: false },
      metaTitle: { type: DataTypes.STRING(255) },
      metaDescp: {
        type: DataTypes.TEXT,
        get() { return sanitizeRichText(this.getDataValue("metaDescp")); },
        set(value) { this.setDataValue("metaDescp", sanitizeRichText(value)); }
      },
    },
    {
      tableName: "categories",
      timestamps: false,
    }
  );

  Category.associate = (models) => {
    Category.hasMany(models.Product, { foreignKey: "categoryId", as: "products" });
  };

  return Category;
};
