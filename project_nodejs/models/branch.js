'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Branch extends Model {
    static associate(models) {
      Branch.belongsTo(models.Hotel, { foreignKey: 'hotel_id', as: 'hotel' });
      Branch.hasMany(models.Floor, { foreignKey: 'branch_id', as: 'floors' });
      Branch.hasMany(models.Room, { foreignKey: 'branch_id', as: 'rooms' });
    }
  }

  Branch.init({
    hotel_id: { type: DataTypes.INTEGER, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false },
    code: { type: DataTypes.STRING(32), allowNull: false },
    address: DataTypes.TEXT,
    phone: DataTypes.STRING,
    email: DataTypes.STRING,
    logo: DataTypes.STRING,
    currency: { type: DataTypes.STRING(3), allowNull: false, defaultValue: 'USD' },
    timezone: { type: DataTypes.STRING, allowNull: false, defaultValue: 'Asia/Phnom_Penh' },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  }, { sequelize, modelName: 'Branch', tableName: 'Branches' });

  return Branch;
};
