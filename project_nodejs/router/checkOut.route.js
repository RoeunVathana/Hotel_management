const {
  GetAllCheckOut,
  createCheckOut,
  updateCheckOut,
  deleteCheckOut,
} = require("../controllers/CheckOut.controller");
const { validate_token } = require("../middlewares/auth");

const checkOutRoute = (app) => {
  const authenticated = validate_token();
  app.get("/api/checkOut", authenticated, GetAllCheckOut);
  app.post("/api/checkOut", authenticated, createCheckOut);
  app.put("/api/checkOut/:id", authenticated, updateCheckOut);
  app.delete("/api/checkOut/:id", authenticated, deleteCheckOut);
};

module.exports = checkOutRoute;
