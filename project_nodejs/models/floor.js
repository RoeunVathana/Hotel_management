'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Floor extends Model {
    static associate(models) {
      Floor.belongsTo(models.Branch, { foreignKey: 'branch_id', as: 'branch' });
      Floor.hasMany(models.Room, { foreignKey: 'floor_id', as: 'rooms' });
    }
  }

  Floor.init({
    branch_id: { type: DataTypes.INTEGER, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false },
    floor_number: { type: DataTypes.INTEGER, allowNull: false },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  }, { sequelize, modelName: 'Floor', tableName: 'Floors' });

  return Floor;
};
