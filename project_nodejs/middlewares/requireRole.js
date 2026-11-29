const extractRoles = (req) => {
  const user = req.user?.data || req.user || {};
  return (user.roles || []).map((role) => String(role.role_name || role.name || '').toLowerCase());
};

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

module.exports = { requireRole };
