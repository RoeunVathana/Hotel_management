const { User, UserProfile, Role, Permission, UserRole, sequelize } = require("../models");
const { logError } = require("../middlewares/logError");
const bcrypt = require("bcrypt");
const { Op } = require("sequelize");
const jwt = require("jsonwebtoken");
const { TOKEN_SECRET } = require("../util/TOKEN_SECRET");
const buildPhotoPath = (file) => {
  if (!file) return null;
  return `/image/${file.filename}`;
};

const activeStatus = "ACTIVE";
const getLockPolicy = () => ({
  maxAttempts: Math.max(Number(process.env.AUTH_MAX_FAILED_LOGINS || 5), 1),
  lockMinutes: Math.max(Number(process.env.AUTH_LOCK_MINUTES || 15), 1),
});

// ====================== GET USERS ======================
const getAllUsers = async (req, res) => {
  try {
    const { id, search } = req.query;

    const where = {};

    if (id) {
      where.id = id;
    }

    if (search) {
      where.username = {
        [Op.like]: `%${search}%`,
      };
    }

    const users = await User.findAll({
      where,
      attributes: {
        exclude: ["password"],
      },
      include: [
        {
          model: Role,
          as: "roles",
          attributes: ["id", "role_name", "status"],
          through: {
            attributes: [],
          },
          include: [
            {
              model: Permission,
              as: "permissions",
              attributes: ["id", "permission_name", "group_id", "route_name"],
              through: {
                attributes: [],
              },
            },
          ],
        },
      ],
      order: [["id", "ASC"]],
    });

    // const userProfile =  [{...users}]

    for (const user of users) {
      const userProfile = await UserProfile.findOne({
        where: { user_id: user.id },
      });
      if (userProfile) {
        user.dataValues.user_profile = userProfile;
      }
    }

    return res.status(200).json({
      success: true,
      message: "Fetch User Successful",
      data: users,
    });
  } catch (error) {
    logError("getAllUsers", error, res);
  }
};
// ====================== REGISTER ======================
const registerUser = async (req, res) => {
  const t = await User.sequelize.transaction();

  try {
    const {
      username,
      password,
      first_name,
      last_name,
      gender,
      phone,
      address,
    } = req.body || {};

    if (!String(username || "").trim()) {
      await t.rollback();
      return res.status(400).json({ success: false, message: "Username is required" });
    }
    if (String(password || "").length < 8) {
      await t.rollback();
      return res.status(400).json({ success: false, message: "Password must be at least 8 characters long" });
    }

    // Get uploaded file
    const file = req.files?.[0];
    const image = buildPhotoPath(file);

    // Check if username already exists
    const existingUser = await User.findOne({
      where: { username },
      transaction: t,
    });

    if (existingUser) {
      await t.rollback();

      return res.status(400).json({
        success: false,
        message: "Username already exists",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const userOne = await User.create(
      {
        username,
        password: hashedPassword,
        status: activeStatus,
      },
      {
        transaction: t,
      }
    );

    // Create user profile
    const profile = await UserProfile.create(
      {
        user_id: userOne.id,
        first_name,
        last_name,
        gender,
        phone,
        address,
        image,
      },
      {
        transaction: t,
      }
    );

    // Commit transaction
    await t.commit();

    // Remove password from response
    const userResponse = userOne.toJSON();
    delete userResponse.password;

    return res.status(201).json({
      success: true,
      message: "User created successfully",
      data: {
        user: userResponse,
        profile,
      },
    });
  } catch (error) {
    // Rollback only if transaction is still active
    if (!t.finished) {
      await t.rollback();
    }

    logError("registerUser", error, res);
  }
};  

// ====================== UPDATE ======================
const updateUser = async (req, res) => {
  const t = await User.sequelize.transaction();

  try {
    const { id } = req.params;

    const {
      username,
      password,
      first_name,
      last_name,
      gender,
      phone,
      address,
    } = req.body;

    const file = req.files?.[0];

    const user = await User.findByPk(id, {
      transaction: t,
    });

    if (!user) {
      await t.rollback();

      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const updateUserData = {};

    if (username) {
      updateUserData.username = username;
    }

    if (password) {
      updateUserData.password = await bcrypt.hash(password, 10);
      updateUserData.token_version = Number(user.token_version || 0) + 1;
    }

    await user.update(updateUserData, {
      transaction: t,
    });

    const profile = await UserProfile.findOne({
      where: {
        user_id: id,
      },
      transaction: t,
    });

    const updateProfileData = {};
    for (const [field, value] of Object.entries({ first_name, last_name, gender, phone, address })) {
      if (value !== undefined) updateProfileData[field] = value;
    }

    if (file) {
      updateProfileData.image = buildPhotoPath(file);
    }

    if (profile) {
      await profile.update(updateProfileData, { transaction: t });
    } else {
      await UserProfile.create({ user_id: id, ...updateProfileData }, { transaction: t });
    }

    await t.commit();

    return res.json({
      success: true,
      message: "User updated successfully",
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    logError("updateUser", error, res);
  }
};

// ====================== DELETE ======================
const deleteUser = async (req, res) => {
  const t = await User.sequelize.transaction();

  try {
    const { id } = req.params;

    if (Number(req.user?.data?.id) === Number(id)) {
      await t.rollback();
      return res.status(400).json({ success: false, message: "You cannot delete your own account" });
    }

    const user = await User.findByPk(id, {
      transaction: t,
    });

    if (!user) {
      await t.rollback();

      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    await UserProfile.destroy({
      where: {
        user_id: id,
      },
      transaction: t,
    });

    await User.destroy({
      where: {
        id,
      },
      transaction: t,
    });

    await t.commit();

    return res.json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    logError("deleteUser", error, res);
  }
};

const LoginUser = async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!String(username || "").trim() || !String(password || "")) {
      return res.status(400).json({ success: false, message: "Username and password are required" });
    }

    const user = await User.findOne({
      where: { username },
      include: [
        {
          model: UserProfile,
          as: "profile", // must match your association
        },
        {
          model: Role,
          as: "roles",
          attributes: ["id", "role_name", "status"],
          through: {
            attributes: [],
          },
          include: [
            {
              model: Permission,
              as: "permissions",
              attributes: ["id", "permission_name", "group_id", "route_name"],
              through: {
                attributes: [],
              },
            },
          ],
        },
      ],
    });

    if (!user) return res.status(401).json({ success: false, message: "Invalid username or password" });

    if (String(user.status || activeStatus).toUpperCase() !== activeStatus) {
      return res.status(403).json({ success: false, message: "This user account is inactive" });
    }

    if (user.locked_until && new Date(user.locked_until).getTime() > Date.now()) {
      return res.status(423).json({ success: false, message: "Too many attempts. Try again later" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      const policy = getLockPolicy();
      const attempts = Number(user.failed_login_attempts || 0) + 1;
      const update = { failed_login_attempts: attempts };
      if (attempts >= policy.maxAttempts) {
        update.locked_until = new Date(Date.now() + policy.lockMinutes * 60 * 1000);
        update.failed_login_attempts = 0;
      }
      await user.update(update);
      return res.status(401).json({ success: false, message: "Invalid username or password" });
    }

    await user.update({ failed_login_attempts: 0, locked_until: null, last_login_at: new Date() });

    // Flatten permissions
    const permissions = [];

    user.roles.filter((role) => role.status !== false).forEach((role) => {
      role.permissions.forEach((permission) => {
        permissions.push(permission);
      });
    });

    const uniquePermissions = [
      ...new Map(permissions.map((p) => [p.id, p])).values(),
    ];

    const ObjUser = {
      id: user.id,
      username: user.username,
      status: user.status,
      token_version: user.token_version || 0,
      profile: user.profile,
      roles: user.roles,
      permissions: uniquePermissions,
    };

    return res.json({
      success: true,
      message: "Login successful",
      data: ObjUser,
      token: await getAccessToken(ObjUser),
    });
  } catch (error) {
    logError("LoginUser", error, res);
  }
};

const getAccessToken = async (paramData) => {
  const access_token = await jwt.sign({ data: paramData }, TOKEN_SECRET, {
    expiresIn: "1d",
  });
  return access_token;
};

const getCurrentUser = async (req, res) => {
  const user = req.user?.data || req.user;
  return res.status(200).json({ success: true, message: "Current user fetched successfully", data: user });
};

const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const status = String(req.body?.status || "").toUpperCase();
    if (!id) return res.status(400).json({ success: false, message: "User id is required" });
    if (!["ACTIVE", "INACTIVE"].includes(status)) return res.status(400).json({ success: false, message: "Status must be ACTIVE or INACTIVE" });
    if (Number(req.user?.data?.id) === Number(id) && status !== activeStatus) {
      return res.status(400).json({ success: false, message: "You cannot deactivate your own account" });
    }

    const user = await User.findByPk(id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    await user.update({ status, token_version: Number(user.token_version || 0) + 1 });
    return res.status(200).json({ success: true, message: "User status updated successfully", data: { id: user.id, status: user.status } });
  } catch (error) {
    return logError("updateUserStatus", error, res);
  }
};

const updateUserRoles = async (req, res) => {
  const t = await User.sequelize.transaction();
  try {
    const { id } = req.params;
    const roleIds = [...new Set((Array.isArray(req.body?.role_ids) ? req.body.role_ids : []).map(Number).filter(Boolean))];
    if (!id) {
      await t.rollback();
      return res.status(400).json({ success: false, message: "User id is required" });
    }
    const user = await User.findByPk(id, { transaction: t, lock: t.LOCK.UPDATE });
    if (!user) {
      await t.rollback();
      return res.status(404).json({ success: false, message: "User not found" });
    }
    const roles = await Role.findAll({ where: { id: roleIds }, transaction: t });
    const activeRoles = roles.filter((role) => role.status !== false);
    if (activeRoles.length !== roleIds.length) {
      await t.rollback();
      return res.status(400).json({ success: false, message: "One or more selected roles are invalid or inactive" });
    }
    await UserRole.destroy({ where: { user_id: id }, transaction: t });
    if (roleIds.length) await UserRole.bulkCreate(roleIds.map((role_id) => ({ user_id: id, role_id })), { transaction: t });
    await user.update({ token_version: Number(user.token_version || 0) + 1 }, { transaction: t });
    await t.commit();
    return res.status(200).json({ success: true, message: "User roles updated successfully", data: activeRoles });
  } catch (error) {
    if (!t.finished) await t.rollback();
    return logError("updateUserRoles", error, res);
  }
};

const handleRefreshToken = async (req, res) => {
  const refreshToken = req.cookies?.refreshToken || req.body.refreshToken;

  if (!refreshToken) {
    return res.status(401).json({ message: "Refresh Token Required" });
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);

    // 1. Generate a new Access Token
    const newAccessToken = await getAccessToken(decoded.data);

    // 2. ROTATION: Generate a brand new Refresh Token
    const newRefreshToken = await getRefreshToken(decoded.data);

    // 3. OPTIONAL: If using database tracking, update it here:
    // await TokenModel.replaceOldWithNew(refreshToken, newRefreshToken);

    // 4. Send the new Refresh Token back in a secure cookie
    // (or include it in the JSON body if you aren't using cookies)
    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      secure: true, // Requires HTTPS
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days matching JWT expiration
    });

    return res.json({ accessToken: newAccessToken });
  } catch (error) {
    return res  
      .status(403)
      .json({ message: "Invalid or Expired Refresh Token" });
  }
};

// Export the functions correctly
module.exports = {
  getAllUsers,
  registerUser,
  updateUser,
  deleteUser,
  LoginUser,
  getCurrentUser,
  updateUserStatus,
  updateUserRoles,
  handleRefreshToken, // Exporting the function handler
};
