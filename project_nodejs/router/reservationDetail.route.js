const { UnRelationshipRoom } = require("../controllers/reservation_Detail.controller");
const { validate_token } = require("../middlewares/auth");

const ReservationDetailRoute = (app) => {
    app.put("/api/reservationDetail/:room_id", validate_token(), UnRelationshipRoom);
};

module.exports = ReservationDetailRoute;
