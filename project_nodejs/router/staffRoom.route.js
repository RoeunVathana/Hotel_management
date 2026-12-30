const {createStaffRoom,getAllStaffRoom,updateStaffRoom,deleteStaffRoom, deleteStaffRoomStaff_id
} = require("../controllers/StaffRoom.controller")
const { validate_token } = require("../middlewares/auth");
const StaffRoomRoute = (app) =>{
    const authenticated = validate_token();
    app.post("/api/staffRoom", authenticated, createStaffRoom);
    app.get("/api/staffRoom", authenticated, getAllStaffRoom);
    app.put("/api/staffRoom/:id", authenticated, updateStaffRoom);
    app.delete("/api/staffRoom/:id", authenticated, deleteStaffRoom);
    app.delete("/api/staffRoom/staff_id/:staff_id", authenticated, deleteStaffRoomStaff_id);
}

module.exports = StaffRoomRoute;
