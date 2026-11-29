'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Hotel extends Model {
    static associate(models) {
      Hotel.hasMany(models.Branch, { foreignKey: 'hotel_id', as: 'branches' });
    }
  }

  Hotel.init({
    name: { type: DataTypes.STRING, allowNull: false },
    default_currency: { type: DataTypes.STRING(3), allowNull: false, defaultValue: 'USD' },
    timezone: { type: DataTypes.STRING, allowNull: false, defaultValue: 'Asia/Phnom_Penh' },
    standard_check_in: { type: DataTypes.STRING, allowNull: false, defaultValue: '14:00' },
    standard_check_out: { type: DataTypes.STRING, allowNull: false, defaultValue: '12:00' },
    tax_percentage: { type: DataTypes.DECIMAL(10, 4), allowNull: false, defaultValue: 0 },
    service_charge_percentage: { type: DataTypes.DECIMAL(10, 4), allowNull: false, defaultValue: 0 },
  }, { sequelize, modelName: 'Hotel', tableName: 'Hotels' });

  return Hotel;
};
