const {
  getAllServiceOrders,
  createServiceOrder,
  updateServiceOrder,
  deleteServiceOrder,
} = require("../controllers/serviceOrder.controller");
const { validate_token } = require("../middlewares/auth");

const serviceOrderRoute = (app) => {
  app.get("/api/serviceOrder", validate_token(), getAllServiceOrders);
  app.post("/api/serviceOrder", validate_token(), createServiceOrder);
  app.put("/api/serviceOrder/:id", validate_token(), updateServiceOrder);
  app.delete("/api/serviceOrder/:id", validate_token(), deleteServiceOrder);
};

module.exports = serviceOrderRoute;
