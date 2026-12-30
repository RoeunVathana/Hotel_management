'use strict';

/** Development-only seed data. Every record is explicitly labeled DEMO. */
module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();
    const [hotelRows] = await queryInterface.sequelize.query(
      `SELECT id FROM "Hotels" WHERE name = 'DEMO Babel Hotel' LIMIT 1`,
    );
    let hotelId = hotelRows[0]?.id;
    if (!hotelId) {
      await queryInterface.bulkInsert('Hotels', [{
        name: 'DEMO Babel Hotel',
        default_currency: 'USD',
        timezone: 'Asia/Phnom_Penh',
        standard_check_in: '14:00',
        standard_check_out: '12:00',
        tax_percentage: 0,
        service_charge_percentage: 0,
        createdAt: now,
        updatedAt: now,
      }]);
      const [createdHotelRows] = await queryInterface.sequelize.query(`SELECT id FROM "Hotels" WHERE name = 'DEMO Babel Hotel' LIMIT 1`);
      hotelId = createdHotelRows[0].id;
    }

    const [branchRows] = await queryInterface.sequelize.query(
      `SELECT id FROM "Branches" WHERE hotel_id = :hotelId AND code = 'DEMO' LIMIT 1`,
      { replacements: { hotelId } },
    );
    let branchId = branchRows[0]?.id;
    if (!branchId) {
      await queryInterface.bulkInsert('Branches', [{
        hotel_id: hotelId,
        name: 'DEMO Main Branch',
        code: 'DEMO',
        address: 'DEMO TEST DATA - remove after QA',
        phone: '000000000',
        email: 'demo.branch@babel.test',
        currency: 'USD',
        timezone: 'Asia/Phnom_Penh',
        is_active: true,
        createdAt: now,
        updatedAt: now,
      }]);
      const [createdBranchRows] = await queryInterface.sequelize.query(
        `SELECT id FROM "Branches" WHERE hotel_id = :hotelId AND code = 'DEMO' LIMIT 1`,
        { replacements: { hotelId } },
      );
      branchId = createdBranchRows[0].id;
    }

    for (const floorNumber of [1, 2, 3, 4]) {
      const [floorRows] = await queryInterface.sequelize.query(
        `SELECT id FROM "Floors" WHERE branch_id = :branchId AND floor_number = :floorNumber LIMIT 1`,
        { replacements: { branchId, floorNumber } },
      );
      if (!floorRows[0]) {
        await queryInterface.bulkInsert('Floors', [{
          branch_id: branchId,
          name: `DEMO Floor ${floorNumber}`,
          floor_number: floorNumber,
          is_active: true,
          createdAt: now,
          updatedAt: now,
        }]);
      }
    }

    await queryInterface.sequelize.query(
      `UPDATE "Rooms" AS rooms
       SET branch_id = :branchId,
           floor_id = floors.id
       FROM "Floors" AS floors
       WHERE rooms.branch_id IS NULL
         AND floors.branch_id = :branchId
         AND floors.floor_number = rooms.floor`,
      { replacements: { branchId } },
    );
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(
      `UPDATE "Rooms" SET branch_id = NULL, floor_id = NULL WHERE branch_id IN (SELECT id FROM "Branches" WHERE code = 'DEMO')`,
    );
    await queryInterface.bulkDelete('Branches', { code: 'DEMO' });
    await queryInterface.bulkDelete('Hotels', { name: 'DEMO Babel Hotel' });
  },
};
