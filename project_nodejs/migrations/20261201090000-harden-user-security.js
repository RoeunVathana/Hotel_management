'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Users', 'status', {
      allowNull: false,
      type: Sequelize.STRING(24),
      defaultValue: 'ACTIVE',
    });
    await queryInterface.addColumn('Users', 'failed_login_attempts', {
      allowNull: false,
      type: Sequelize.INTEGER,
      defaultValue: 0,
    });
    await queryInterface.addColumn('Users', 'locked_until', {
      allowNull: true,
      type: Sequelize.DATE,
    });
    await queryInterface.addColumn('Users', 'last_login_at', {
      allowNull: true,
      type: Sequelize.DATE,
    });
    await queryInterface.addColumn('Users', 'token_version', {
      allowNull: false,
      type: Sequelize.INTEGER,
      defaultValue: 0,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('Users', 'token_version');
    await queryInterface.removeColumn('Users', 'last_login_at');
    await queryInterface.removeColumn('Users', 'locked_until');
    await queryInterface.removeColumn('Users', 'failed_login_attempts');
    await queryInterface.removeColumn('Users', 'status');
  },
};
