const {
  getAllPermission,
  createPermissionGroup,
  updatePermissionGroup,
  deletePermissionGroup,
} = require("../controllers/permissionGroup.controller");
const { validate_token } = require("../middlewares/auth");
const { requireRole } = require("../middlewares/requireRole");

const PermissionGroupRoute = (app) => {
  const securityAdmin = [validate_token(), requireRole("Super Admin", "Admin", "Hotel Admin")];
  app.get("/api/permissionGroup", ...securityAdmin, getAllPermission);
  app.post("/api/permissionGroup", ...securityAdmin, createPermissionGroup);
  app.put("/api/permissionGroup/:id", ...securityAdmin, updatePermissionGroup);
  app.delete("/api/permissionGroup/:id", ...securityAdmin, deletePermissionGroup);
};

module.exports = PermissionGroupRoute;
