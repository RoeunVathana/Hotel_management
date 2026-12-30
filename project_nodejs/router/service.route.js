const {getAllService, createService, updateService, deleteService} = require("../controllers/service.controller")
const { validate_token } = require("../middlewares/auth");

const serviceRoute = (app) => {
    app.get("/api/service", validate_token(), getAllService),
    app.post("/api/service", validate_token(), createService),
    app.put("/api/service/:id", validate_token(), updateService),
    app.delete("/api/service/:id", validate_token(), deleteService)
}

module.exports = serviceRoute
