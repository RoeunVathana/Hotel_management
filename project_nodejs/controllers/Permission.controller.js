const { Op } = require("sequelize");
const { Permission, PermissionRole, PermissionGroup } = require("../models");
const { logError } = require("../middlewares/logError");

const getAllPermission = async (req, res) => {
  try {
    const { search } = req.query;

    const where = {};

    if (search?.trim()) {
      where.permission_name = {
        [Op.like]: `%${search.trim()}%`,
      };
    }

    const permissions = await Permission.findAll({
      where,
      include: [
        {
          model: PermissionGroup,
          as: "permission_group",
          attributes: ["id", "group_name"],
        },
      ],
      order: [["id", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      message: "Permissions fetched successfully.",
      data: permissions,
    });
  } catch (error) {
    return logError("getAllPermission", error, res);
  }
};

const createPermission = async (req, res) => {
  const t = await Permission.sequelize.transaction();
  try {
    const { permission_name, group_id, route_name, role_id } = req.body || {};
    if (!permission_name) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Permission name is required",
      });
    }

    if (!group_id) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Group id is required",
      });
    }
    if (!route_name) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Route name is required",
      });
    }
    const permission = await Permission.create(
      {
        permission_name,
        group_id,
        route_name,
      },
      { transaction: t },
    );

    if (role_id) {
      await PermissionRole.create({ permission_id: permission.id, role_id }, { transaction: t });
    }
    await t.commit();
    res.status(200).json({
      success: true,
      message: "Permission created successfully",
      data: permission,
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    logError("createPermission", error, res);
  }
};

const updatePermission = async (req, res) => {
  const t = await Permission.sequelize.transaction();
  try {
    const { id } = req.params;
    const { permission_name, group_id, route_name, role_id } = req.body || {};

    const checkPermission = await Permission.findByPk(id, { transaction: t });
    if (!checkPermission) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Permission not found",
      });
    }
    const updatedRows = await Permission.update(
      {
        permission_name,
        group_id,
        route_name,
      },
      {
        where: { id },
        transaction: t,
      },
    );

    if (role_id) {
      await PermissionRole.destroy({ where: { permission_id: id }, transaction: t });
      await PermissionRole.create({ permission_id: id, role_id }, { transaction: t });
    }
    await t.commit();
    res.status(200).json({
      success: true,
      message: "Permission updated successfully",
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    logError("updatePermission", error, res);
  }
};

const deletePermission = async (req, res) => {
  const t = await Permission.sequelize.transaction();
  try {
    const { id } = req.params;


    if(!id){
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Permission id is required",
      })
    }

    await PermissionRole.destroy({ where: { permission_id: id }, transaction: t });
    const permission = await Permission.destroy({ where: { id }, transaction: t });

    if (!permission) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Permission not found",
      });
    }

    await t.commit();

    return res.status(200).json({
      success: true,
      message: "Permission deleted successfully",
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    logError("deletePermission", error, res);
  }
};
module.exports = {
  getAllPermission,
  createPermission,
  updatePermission,
  deletePermission
};
