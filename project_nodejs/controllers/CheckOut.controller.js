const { CheckOut, Reservation, Employee } = require("../models");
const { logError } = require("../middlewares/logError");
const { Op } = require("sequelize");

const checkOutInclude = [
  { model: Reservation, as: "reservation" },
  { model: Employee, as: "employee" },
];

const validateCheckOut = ({ reservation_id, employee_id, total_amount, damage_fee, discount }) => {
  if (!reservation_id) return "Reservation ID is required";
  if (employee_id !== undefined && employee_id !== null && employee_id !== "" && Number.isNaN(Number(employee_id))) {
    return "Employee ID must be valid";
  }

  for (const [field, value] of [["Total amount", total_amount], ["Damage fee", damage_fee], ["Discount", discount]]) {
    if (value !== undefined && value !== null && value !== "" && (Number.isNaN(Number(value)) || Number(value) < 0)) {
      return `${field} must be a non-negative number`;
    }
  }
  return null;
};

const getAllCheckOut = async (req, res) => {
  try {
    const { checkout_time } = req.query;
    const where = checkout_time ? { checkout_time: { [Op.iLike]: `%${checkout_time}%` } } : {};
    const checkOuts = await CheckOut.findAll({
      where,
      include: checkOutInclude,
      order: [["id", "DESC"]],
    });

    return res.status(200).json({ success: true, message: "Fetched check-outs successfully", data: checkOuts });
  } catch (error) {
    return logError("getAllCheckOut", error, res);
  }
};

const createCheckOut = async (req, res) => {
  try {
    const {
      reservation_id,
      employee_id,
      checkout_time = new Date(),
      total_amount = 0,
      damage_fee = 0,
      discount = 0,
    } = req.body || {};
    const validationError = validateCheckOut({ reservation_id, employee_id, total_amount, damage_fee, discount });
    if (validationError) return res.status(400).json({ success: false, message: validationError });

    const reservation = await Reservation.findByPk(reservation_id);
    if (!reservation) return res.status(404).json({ success: false, message: "Reservation not found" });

    const existingCheckOut = await CheckOut.findOne({ where: { reservation_id } });
    if (existingCheckOut) return res.status(409).json({ success: false, message: "This reservation is already checked out" });

    const checkOut = await CheckOut.create({
      reservation_id,
      employee_id: employee_id || null,
      checkout_time,
      total_amount,
      damage_fee,
      discount,
    });
    return res.status(201).json({ success: true, message: "Check-out created successfully", data: checkOut });
  } catch (error) {
    return logError("createCheckOut", error, res);
  }
};

const updateCheckOut = async (req, res) => {
  try {
    const { id } = req.params;
    const checkOut = await CheckOut.findByPk(id);
    if (!checkOut) return res.status(404).json({ success: false, message: "Check-out not found" });

    const {
      reservation_id = checkOut.reservation_id,
      employee_id = checkOut.employee_id,
      checkout_time = checkOut.checkout_time,
      total_amount = checkOut.total_amount,
      damage_fee = checkOut.damage_fee,
      discount = checkOut.discount,
    } = req.body || {};
    const validationError = validateCheckOut({ reservation_id, employee_id, total_amount, damage_fee, discount });
    if (validationError) return res.status(400).json({ success: false, message: validationError });

    await checkOut.update({
      reservation_id,
      employee_id: employee_id || null,
      checkout_time,
      total_amount,
      damage_fee,
      discount,
    });
    return res.status(200).json({ success: true, message: "Check-out updated successfully", data: checkOut });
  } catch (error) {
    return logError("updateCheckOut", error, res);
  }
};

const deleteCheckOut = async (req, res) => {
  try {
    const { id } = req.params;
    const checkOut = await CheckOut.findByPk(id);
    if (!checkOut) return res.status(404).json({ success: false, message: "Check-out not found" });
    await checkOut.destroy();
    return res.status(200).json({ success: true, message: "Check-out deleted successfully", data: checkOut });
  } catch (error) {
    return logError("deleteCheckOut", error, res);
  }
};

module.exports = { GetAllCheckOut: getAllCheckOut, createCheckOut, updateCheckOut, deleteCheckOut };
