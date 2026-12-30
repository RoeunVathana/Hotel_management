const {getAllEmployee,deleteEmployee,registerEmployee,updateEmployee,login} = require("../controllers/employee.controller");
const {uploadAny} = require("../uploads/upload")
const { validate_token } = require("../middlewares/auth");
const employeeRoute = (app) => {
    const authenticated = validate_token();
    app.get("/api/employee", authenticated, getAllEmployee);
    app.post("/api/employee", authenticated, uploadAny, registerEmployee);
    app.put("/api/employee/:id", authenticated, uploadAny, updateEmployee);
    app.delete("/api/employee/:id", authenticated, deleteEmployee);
    app.post("/api/employee/login", login);
}

module.exports = employeeRoute
