const { getDashboardSummary } = require("../controllers/dashboard.controller");
const { validate_token } = require("../middlewares/auth");

const dashboardRoute = (app) => {
  app.get("/api/dashboard/summary", validate_token(), getDashboardSummary);
};

module.exports = dashboardRoute;
