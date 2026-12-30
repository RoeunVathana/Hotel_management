const { getReservation, createReservation, updateReservationByStatus, deleteReservation, updateReservation } = require("../controllers/Reservation.controller")
const { validate_token } = require("../middlewares/auth");

const reservationRoute = (app) => {
    const authenticated = validate_token();
    app.get("/api/reservation", authenticated, getReservation),
        app.post("/api/reservation", authenticated, createReservation),
        app.put("/api/reservation/:id", authenticated, updateReservation),
        app.delete("/api/reservation/:id", authenticated, deleteReservation),
        app.put("/api/reservation/status/:id", authenticated, updateReservationByStatus)
}

module.exports = reservationRoute

