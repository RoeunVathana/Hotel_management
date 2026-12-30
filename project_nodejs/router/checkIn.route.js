const {createCheckIn, getAllCheckIn, updateCheckIn, deleteCheckIn} = require("../controllers/CheckIn.controller");
const { validate_token } = require("../middlewares/auth");

const checkInRoute= (app) => {
    const authenticated = validate_token();
    app.post("/api/checkIn", authenticated, createCheckIn);
    app.get("/api/checkIn", authenticated, getAllCheckIn);
    app.put("/api/checkIn/:id", authenticated, updateCheckIn);
    app.delete("/api/checkIn/:id", authenticated, deleteCheckIn);
}

module.exports = checkInRoute
