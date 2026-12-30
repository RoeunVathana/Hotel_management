'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Hotels', {
      id: { allowNull: false, autoIncrement: true, primaryKey: true, type: Sequelize.INTEGER },
      name: { allowNull: false, type: Sequelize.STRING },
      default_currency: { allowNull: false, type: Sequelize.STRING(3), defaultValue: 'USD' },
      timezone: { allowNull: false, type: Sequelize.STRING, defaultValue: 'Asia/Phnom_Penh' },
      standard_check_in: { allowNull: false, type: Sequelize.STRING, defaultValue: '14:00' },
      standard_check_out: { allowNull: false, type: Sequelize.STRING, defaultValue: '12:00' },
      tax_percentage: { allowNull: false, type: Sequelize.DECIMAL(10, 4), defaultValue: 0 },
      service_charge_percentage: { allowNull: false, type: Sequelize.DECIMAL(10, 4), defaultValue: 0 },
      createdAt: { allowNull: false, type: Sequelize.DATE },
      updatedAt: { allowNull: false, type: Sequelize.DATE },
    });

    await queryInterface.createTable('Branches', {
      id: { allowNull: false, autoIncrement: true, primaryKey: true, type: Sequelize.INTEGER },
      hotel_id: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: 'Hotels', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      name: { allowNull: false, type: Sequelize.STRING },
      code: { allowNull: false, type: Sequelize.STRING(32) },
      address: { type: Sequelize.TEXT },
      phone: { type: Sequelize.STRING },
      email: { type: Sequelize.STRING },
      logo: { type: Sequelize.STRING },
      currency: { allowNull: false, type: Sequelize.STRING(3), defaultValue: 'USD' },
      timezone: { allowNull: false, type: Sequelize.STRING, defaultValue: 'Asia/Phnom_Penh' },
      is_active: { allowNull: false, type: Sequelize.BOOLEAN, defaultValue: true },
      createdAt: { allowNull: false, type: Sequelize.DATE },
      updatedAt: { allowNull: false, type: Sequelize.DATE },
    });

    await queryInterface.addConstraint('Branches', {
      fields: ['hotel_id', 'code'],
      type: 'unique',
      name: 'branches_hotel_id_code_unique',
    });

    await queryInterface.createTable('Floors', {
      id: { allowNull: false, autoIncrement: true, primaryKey: true, type: Sequelize.INTEGER },
      branch_id: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: 'Branches', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      name: { allowNull: false, type: Sequelize.STRING },
      floor_number: { allowNull: false, type: Sequelize.INTEGER },
      is_active: { allowNull: false, type: Sequelize.BOOLEAN, defaultValue: true },
      createdAt: { allowNull: false, type: Sequelize.DATE },
      updatedAt: { allowNull: false, type: Sequelize.DATE },
    });

    await queryInterface.addConstraint('Floors', {
      fields: ['branch_id', 'floor_number'],
      type: 'unique',
      name: 'floors_branch_id_floor_number_unique',
    });

    await queryInterface.addColumn('Rooms', 'branch_id', {
      type: Sequelize.INTEGER,
      references: { model: 'Branches', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    });

    await queryInterface.addColumn('Rooms', 'floor_id', {
      type: Sequelize.INTEGER,
      references: { model: 'Floors', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    });

    await queryInterface.addIndex('Rooms', ['branch_id'], { name: 'rooms_branch_id_idx' });
    await queryInterface.addIndex('Rooms', ['floor_id'], { name: 'rooms_floor_id_idx' });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('Rooms', 'rooms_floor_id_idx');
    await queryInterface.removeIndex('Rooms', 'rooms_branch_id_idx');
    await queryInterface.removeColumn('Rooms', 'floor_id');
    await queryInterface.removeColumn('Rooms', 'branch_id');
    await queryInterface.dropTable('Floors');
    await queryInterface.dropTable('Branches');
    await queryInterface.dropTable('Hotels');
  },
};
