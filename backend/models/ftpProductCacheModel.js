// backend/models/ftpProductCacheModel.js
const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const FtpProductCache = sequelize.define(
    "FtpProductCache",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      ftpId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      internalSku: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      mfrSku: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      vendorName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      msrp: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: true,
      },
      cogs: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: true,
      },
      weight: {
        type: DataTypes.DECIMAL(12, 4),
        allowNull: true,
      },
      dimensions: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      upc: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      stock: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      distributor: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      tableName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      // Best-known category/subcategory (from Icecat or DB product)
      categoryTitle: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      subCategoryTitle: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      categorySource: {
        type: DataTypes.ENUM("icecat", "db"),
        allowNull: true,
      },
      ftpCreatedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      ftpUpdatedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      lastSyncedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      tableName: "ftp_products_cache",
      timestamps: false,
      indexes: [
        // For fast lookup / upsert targeting
        { fields: ["ftpId"] },
        { fields: ["tableName"] },
        { fields: ["distributor"] },
        { fields: ["vendorName"] },
        { fields: ["mfrSku"] },
        { fields: ["internalSku"] },
        { fields: ["upc"] },
        { fields: ["categoryTitle"] },
        { fields: ["subCategoryTitle"] },
        // Unique-ish composite key (Sequelize sync will create this)
        { unique: true, fields: ["ftpId", "tableName"] },
        // Alternate composite for matching by SKU/brand within distributor/table
        { fields: ["vendorName", "mfrSku"] },
      ],
    }
  );

  return FtpProductCache;
};

