const { Op } = require("sequelize");
const { Role, Permission, PermissionRole, UserRole, User } = require("../models");
const { logError } = require("../middlewares/logError");

const parseStatus = (status) => {
  if (status === undefined || status === null || status === "") return true;
  return status === true || status === "true" || status === 1 || status === "1";
};

const getAllRoles = async (req, res) => {
  try {
    const {search} = req.query;

    const where = {};

    if (search) {
      where.role_name = {
        [Op.like]: `%${search}%`,
      };
    }

    const roles = await Role.findAll({
      where,
      include: [
        {
          model: Permission,
          as: "permissions",
        },
      ],
      order:[["id", "DESC"]],
    });
    res.status(200).json({
      success: true,
      message: "fetched roles successfully",
      data: roles
    });
  } catch (error) {
    logError("getAllRoles", error, res);
  }
};

const createRole = async (req, res) => {
  // Start the transaction
  const t = await Role.sequelize.transaction();
  try {
    const { role_name, status, userId } = req.body || {};
    if(!String(role_name || "").trim()){
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Role name is required",
      })
    }

    // 1. Create the Role (bound to transaction)
    const role = await Role.create({ role_name: String(role_name).trim(), status: parseStatus(status) }, { transaction: t });

    // 2. Associate the role to the user (bound to transaction)
    // We use .create() here because we are inserting a single record.
    if (userId) {
      const user = await User.findByPk(userId, { transaction: t });
      if (!user) {
        await t.rollback();
        return res.status(404).json({ success: false, message: "User not found" });
      }
      await UserRole.create({ role_id: role.id, user_id: userId }, { transaction: t });
    }

    // 3. Commit changes if everything succeeded
    await t.commit();

    return res.status(201).json({
      success: true,
      message: "Role created successfully",
      data: role,
    });
  } catch (error) {
    // 4. ESSENTIAL: Rollback the transaction on failure
    if (!t.finished) await t.rollback();
    logError("createRole", error, res);
  }
};

const updateRole = async (req, res) => {
  const t = await Role.sequelize.transaction();
  try{
    const {id} = req.params;
    const {role_name, status, userId} = req.body || {};

    if(!String(role_name || "").trim()){
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Role name is required",
      })
    }

    if(!id){
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Role id is required",
      })
    }

    const role = await Role.findByPk(id, { transaction: t, lock: t.LOCK.UPDATE });
    if(!role){
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Role not found",
      })
    }

    await role.update({ role_name: String(role_name).trim(), status: parseStatus(status) }, { transaction: t });

    let userRole = await UserRole.findOne({where:{role_id: id}, transaction: t});
    if(userRole){
      if (userId) {
        const user = await User.findByPk(userId, { transaction: t });
        if (!user) {
          await t.rollback();
          return res.status(404).json({ success: false, message: "User not found" });
        }
        await userRole.update({user_id: userId}, {transaction: t});
      }
    } else if (userId) {
      const user = await User.findByPk(userId, { transaction: t });
      if (!user) {
        await t.rollback();
        return res.status(404).json({ success: false, message: "User not found" });
      }
      userRole = await UserRole.create({ role_id: id, user_id: userId }, { transaction: t });
    }

    await t.commit();

    return res.status(200).json({
      success: true,
      message: "Role updated successfully",
      data: [
        role,
        userRole
      ],
    })

  }catch(error){
    if (!t.finished) await t.rollback();
    logError("updateRole", error, res);
  }
};

const deleteRole = async (req, res) =>{
  const t = await Role.sequelize.transaction();
  try{
    const {id} = req.params;

    if(!id){
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Role id is required",
      })
    }

    const role = await Role.findByPk(id, { transaction: t });
    if(!role){
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Role not found",
      })
    }

    await UserRole.destroy({ where: { role_id: id }, transaction: t });
    await PermissionRole.destroy({ where: { role_id: id }, transaction: t });
    await Role.destroy({where:{id}, transaction: t});
    await t.commit();

    return res.status(200).json({
      success: true,
      message: "Role deleted successfully",
    })
  }catch(error){
    if (!t.finished) await t.rollback();
    logError("deleteRole", error, res);
  }
}

module.exports = { getAllRoles, createRole, updateRole, deleteRole };
