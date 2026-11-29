'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('ServiceOrders', 'status', {
      type: Sequelize.STRING,
      allowNull: false,
      defaultValue: 'Requested',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('ServiceOrders', 'status');
  },
};
