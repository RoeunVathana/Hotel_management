'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Rooms', 'operational_status', {
      allowNull: false,
      type: Sequelize.STRING(32),
      defaultValue: 'ACTIVE',
    });

    await queryInterface.addColumn('Rooms', 'housekeeping_status', {
      allowNull: false,
      type: Sequelize.STRING(32),
      defaultValue: 'CLEAN',
    });

    // Preserve the legacy room board meaning while introducing the two
    // independent operational dimensions used by the v1 foundation API.
    await queryInterface.sequelize.query(`
      UPDATE "Rooms"
      SET housekeeping_status = CASE
        WHEN LOWER(COALESCE(status, '')) IN ('cleaning', 'dirty') THEN 'DIRTY'
        ELSE 'CLEAN'
      END,
      operational_status = CASE
        WHEN LOWER(COALESCE(status, '')) IN ('maintenance', 'blocked') THEN 'OUT_OF_SERVICE'
        ELSE 'ACTIVE'
      END
    `);
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('Rooms', 'housekeeping_status');
    await queryInterface.removeColumn('Rooms', 'operational_status');
  },
};
