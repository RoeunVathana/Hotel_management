const extractRoles = (req) => {
  const user = req.user?.data || req.user || {};
  return (user.roles || []).map((role) => String(role.role_name || role.name || '').toLowerCase());
};

const privilegedRoles = new Set(['super admin', 'admin', 'hotel admin']);

const requireRole = (...allowedRoles) => {
  const normalized = allowedRoles.flat().map((role) => String(role).toLowerCase());

  return (req, res, next) => {
    const roles = extractRoles(req);
    if (roles.some((role) => normalized.includes(role))) {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: 'You do not have permission to manage hotel property settings.',
      data: null,
    });
  };
};

const extractPermissions = (req) => {
  const user = req.user?.data || req.user || {};
  const rolePermissions = (user.roles || []).flatMap((role) => role.permissions || []);
  return [...(user.permissions || []), ...rolePermissions]
    .flatMap((permission) => [permission.permission_name, permission.route_name])
    .filter(Boolean)
    .map((permission) => String(permission).toLowerCase());
};

const requirePermission = (...allowedPermissions) => {
  const normalized = allowedPermissions.flat().map((permission) => String(permission).toLowerCase());

  return (req, res, next) => {
    const roles = extractRoles(req);
    const permissions = extractPermissions(req);
    if (roles.some((role) => privilegedRoles.has(role)) || permissions.some((permission) => normalized.includes(permission))) {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: 'You do not have permission to perform this action.',
      data: null,
    });
  };
};

module.exports = { requireRole, requirePermission, extractRoles, extractPermissions };
