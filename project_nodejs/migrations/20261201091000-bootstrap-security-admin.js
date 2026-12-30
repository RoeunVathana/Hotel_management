"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const [roleRows] = await queryInterface.sequelize.query(
      'SELECT "id" FROM "Roles" WHERE "role_name" = :roleName LIMIT 1',
      { replacements: { roleName: "Super Admin" } },
    );

    let roleId = roleRows[0]?.id;
    if (!roleId) {
      const now = new Date();
      const [createdRoles] = await queryInterface.sequelize.query(
        'INSERT INTO "Roles" ("role_name", "status", "createdAt", "updatedAt") VALUES (:roleName, true, :createdAt, :updatedAt) RETURNING "id"',
        { replacements: { roleName: "Super Admin", createdAt: now, updatedAt: now } },
      );
      roleId = createdRoles[0]?.id;
    }

    const [users] = await queryInterface.sequelize.query(
      'SELECT "id" FROM "Users" ORDER BY "id" ASC LIMIT 1',
    );
    const userId = users[0]?.id;
    if (!roleId || !userId) return;

    const [existingAssignments] = await queryInterface.sequelize.query(
      'SELECT "user_id" FROM "UserRoles" WHERE "user_id" = :userId AND "role_id" = :roleId LIMIT 1',
      { replacements: { userId, roleId } },
    );
    if (!existingAssignments.length) {
      const now = new Date();
      await queryInterface.bulkInsert("UserRoles", [{ user_id: userId, role_id: roleId, createdAt: now, updatedAt: now }]);
    }
  },

  async down(queryInterface) {
    const [roles] = await queryInterface.sequelize.query(
      'SELECT "id" FROM "Roles" WHERE "role_name" = :roleName LIMIT 1',
      { replacements: { roleName: "Super Admin" } },
    );
    const roleId = roles[0]?.id;
    if (!roleId) return;
    await queryInterface.bulkDelete("UserRoles", { role_id: roleId });
    await queryInterface.bulkDelete("Roles", { id: roleId });
  },
};
