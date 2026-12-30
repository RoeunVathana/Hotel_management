const {getAllPermission,createPermission,deletePermission,updatePermission} = require("../controllers/permission.controller");
const { validate_token } = require("../middlewares/auth");
const { requireRole } = require("../middlewares/requireRole");

const permissionRoute = (app) => {
    const securityAdmin = [validate_token(), requireRole("Super Admin", "Admin", "Hotel Admin")];
    app.get("/api/permission", ...securityAdmin, getAllPermission);
    app.post("/api/permission", ...securityAdmin, createPermission);
    app.put("/api/permission/:id", ...securityAdmin, updatePermission);
    app.delete("/api/permission/:id", ...securityAdmin, deletePermission);
}

module.exports = permissionRoute
