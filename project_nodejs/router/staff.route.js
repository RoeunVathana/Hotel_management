const {getAllStaffs,createStaff,deleteStaff,unRelationshipStaffRoom, updateStaffRoomID,updateStaff,} = require("../controllers/staff.controller");
const { validate_token } = require("../middlewares/auth");

const staffRouter = (app) =>{
    const authenticated = validate_token();
    app.get("/api/staffs", authenticated, getAllStaffs);
    app.post("/api/staffs", authenticated, createStaff);
    app.put("/api/staffs/:id", authenticated, updateStaff);
    app.delete("/api/staffs/:id", authenticated, deleteStaff);
    app.put("/api/staffs/unrelationship/:id", authenticated, unRelationshipStaffRoom);
    app.put("/api/staffs/relationship/:id", authenticated, updateStaffRoomID);
}
module.exports = staffRouter;
