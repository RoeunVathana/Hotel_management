const {
  getPublicRooms,
  getPublicServices,
  createPublicBooking,
} = require("../controllers/publicHotel.controller");

const publicHotelRoute = (app) => {
  app.get("/api/public/rooms", getPublicRooms);
  app.get("/api/public/services", getPublicServices);
  app.post("/api/public/booking", createPublicBooking);
};

module.exports = publicHotelRoute;
