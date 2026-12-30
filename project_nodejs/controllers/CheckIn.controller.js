const { CheckIn, Reservation, Employee } = require("../models");
const { logError } = require("../middlewares/logError");
const { Op } = require("sequelize");

const checkInInclude = [
  { model: Reservation, as: "reservation" },
  { model: Employee, as: "employee" },
];

const validateCheckIn = ({ reservation_id, employee_id, deposit }) => {
  if (!reservation_id) return "Reservation ID is required";
  if (employee_id !== undefined && employee_id !== null && employee_id !== "" && Number.isNaN(Number(employee_id))) {
    return "Employee ID must be valid";
  }
  if (deposit !== undefined && deposit !== null && deposit !== "" && (Number.isNaN(Number(deposit)) || Number(deposit) < 0)) {
    return "Deposit must be a non-negative number";
  }
  return null;
};

const getAllCheckIn = async (req, res) => {
  try {
    const { checkin_time } = req.query;
    const where = checkin_time ? { checkin_time: { [Op.iLike]: `%${checkin_time}%` } } : {};
    const checkIns = await CheckIn.findAll({
      where,
      include: checkInInclude,
      order: [["id", "DESC"]],
    });

    return res.status(200).json({ success: true, message: "Fetched check-ins successfully", data: checkIns });
  } catch (error) {
    return logError("getAllCheckIn", error, res);
  }
};

const createCheckIn = async (req, res) => {
  try {
    const { reservation_id, employee_id, checkin_time = new Date(), deposit = 0 } = req.body || {};
    const validationError = validateCheckIn({ reservation_id, employee_id, deposit });
    if (validationError) return res.status(400).json({ success: false, message: validationError });

    const reservation = await Reservation.findByPk(reservation_id);
    if (!reservation) return res.status(404).json({ success: false, message: "Reservation not found" });

    const existingCheckIn = await CheckIn.findOne({ where: { reservation_id } });
    if (existingCheckIn) return res.status(409).json({ success: false, message: "This reservation is already checked in" });

    const checkIn = await CheckIn.create({ reservation_id, employee_id: employee_id || null, checkin_time, deposit });
    return res.status(201).json({ success: true, message: "Check-in created successfully", data: checkIn });
  } catch (error) {
    return logError("createCheckIn", error, res);
  }
};

const updateCheckIn = async (req, res) => {
  try {
    const { id } = req.params;
    const checkIn = await CheckIn.findByPk(id);
    if (!checkIn) return res.status(404).json({ success: false, message: "Check-in not found" });

    const {
      reservation_id = checkIn.reservation_id,
      employee_id = checkIn.employee_id,
      checkin_time = checkIn.checkin_time,
      deposit = checkIn.deposit,
    } = req.body || {};
    const validationError = validateCheckIn({ reservation_id, employee_id, deposit });
    if (validationError) return res.status(400).json({ success: false, message: validationError });

    await checkIn.update({ reservation_id, employee_id: employee_id || null, checkin_time, deposit });
    return res.status(200).json({ success: true, message: "Check-in updated successfully", data: checkIn });
  } catch (error) {
    return logError("updateCheckIn", error, res);
  }
};

const deleteCheckIn = async (req, res) => {
  try {
    const { id } = req.params;
    const checkIn = await CheckIn.findByPk(id);
    if (!checkIn) return res.status(404).json({ success: false, message: "Check-in not found" });
    await checkIn.destroy();
    return res.status(200).json({ success: true, message: "Check-in deleted successfully", data: checkIn });
  } catch (error) {
    return logError("deleteCheckIn", error, res);
  }
};

module.exports = { getAllCheckIn, createCheckIn, updateCheckIn, deleteCheckIn };
