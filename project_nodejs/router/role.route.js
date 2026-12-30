const {createRole, getAllRoles,updateRole, deleteRole}  = require("../controllers/role.controller");
const { validate_token } = require("../middlewares/auth");
const { requireRole } = require("../middlewares/requireRole");

const roleRoute = (app) =>{ 
    const securityAdmin = [validate_token(), requireRole("Super Admin", "Admin", "Hotel Admin")];
    app.get('/api/role', ...securityAdmin, getAllRoles);
    app.post('/api/role', ...securityAdmin, createRole);
    app.put('/api/role/:id', ...securityAdmin, updateRole);
    app.delete("/api/role/:id", ...securityAdmin, deleteRole);
}

module.exports = roleRoute
