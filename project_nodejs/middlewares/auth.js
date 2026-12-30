const jwt = require("jsonwebtoken");
const { TOKEN_SECRET } = require("../util/TOKEN_SECRET");
const { User, Role, Permission } = require("../models");

const unauthorized = (res) => res.status(401).json({
  success: false,
  message: "Authentication required",
  data: null,
});

const validate_token = () => {
  return async (req, res, next) => {
    const authorization = String(req.headers.authorization || "");
    const match = authorization.match(/^Bearer\s+(.+)$/i);
    if (!match) return unauthorized(res);

    try {
      const result = jwt.verify(match[1], TOKEN_SECRET);
      const userId = result?.data?.id;
      if (!userId) return unauthorized(res);

      const user = await User.findByPk(userId, {
        attributes: { exclude: ["password"] },
        include: [
          {
            model: Role,
            as: "roles",
            attributes: ["id", "role_name", "status"],
            through: { attributes: [] },
            include: [{
              model: Permission,
              as: "permissions",
              attributes: ["id", "permission_name", "group_id", "route_name"],
              through: { attributes: [] },
            }],
          },
        ],
      });

      if (!user || String(user.status || "ACTIVE").toUpperCase() !== "ACTIVE") {
        return res.status(403).json({ success: false, message: "User account is inactive", data: null });
      }
      if (Number(result?.data?.token_version || 0) !== Number(user.token_version || 0)) {
        return unauthorized(res);
      }

      const activeRoles = (user.roles || []).filter((role) => role.status !== false);
      const permissions = [...new Map(
        activeRoles.flatMap((role) => role.permissions || []).map((permission) => [permission.id, permission]),
      ).values()];

      req.user = {
        ...result,
        data: {
          ...result.data,
          ...user.toJSON(),
          roles: activeRoles,
          permissions,
        },
      };
      return next();
    } catch {
      return unauthorized(res);
    }
  };
};

module.exports = {validate_token};
