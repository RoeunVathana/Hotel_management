const { Payment, Reservation } = require("../models");
const { logError } = require("../middlewares/logError");
const { Op } = require("sequelize");

const validatePayment = ({ reservation_id, amount, payment_method, payment_date, status }) => {
  if (!reservation_id) return "Reservation id is required";
  if (amount === undefined || amount === null || amount === "" || Number.isNaN(Number(amount)) || Number(amount) <= 0) {
    return "A positive amount is required";
  }
  if (!String(payment_method || "").trim()) return "Payment method is required";
  if (!payment_date) return "Payment date is required";
  if (!String(status || "").trim()) return "Status is required";
  return null;
};

const paymentInclude = [{ model: Reservation, as: "reservation" }];

const getAllPayment = async (req, res) => {
  try {
    const { payment_method, date } = req.query;
    const where = {};

    if (payment_method) where.payment_method = { [Op.iLike]: `%${payment_method}%` };
    if (date) where.payment_date = { [Op.iLike]: `%${date}%` };

    const payments = await Payment.findAll({
      where,
      include: paymentInclude,
      order: [["payment_date", "DESC"], ["id", "DESC"]],
    });

    return res.status(200).json({ success: true, message: "Payments fetched successfully", data: payments });
  } catch (error) {
    return logError("getAllPayment", error, res);
  }
};

const createPayment = async (req, res) => {
  try {
    const { reservation_id, amount, payment_method, payment_date, transaction_id, status } = req.body || {};
    const validationError = validatePayment({ reservation_id, amount, payment_method, payment_date, status });
    if (validationError) return res.status(400).json({ success: false, message: validationError });

    const reservation = await Reservation.findByPk(reservation_id);
    if (!reservation) return res.status(404).json({ success: false, message: "Reservation not found" });

    const payment = await Payment.create({ reservation_id, amount, payment_method, payment_date, transaction_id, status });
    return res.status(201).json({ success: true, message: "Payment created successfully", data: payment });
  } catch (error) {
    return logError("createPayment", error, res);
  }
};

const updatePayment = async (req, res) => {
  try {
    const { id } = req.params;
    const payment = await Payment.findByPk(id);
    if (!payment) return res.status(404).json({ success: false, message: "Payment not found" });

    const {
      reservation_id = payment.reservation_id,
      amount = payment.amount,
      payment_method = payment.payment_method,
      payment_date = payment.payment_date,
      transaction_id = payment.transaction_id,
      status = payment.status,
    } = req.body || {};
    const validationError = validatePayment({ reservation_id, amount, payment_method, payment_date, status });
    if (validationError) return res.status(400).json({ success: false, message: validationError });

    await payment.update({ reservation_id, amount, payment_method, payment_date, transaction_id, status });
    return res.status(200).json({ success: true, message: "Payment updated successfully", data: payment });
  } catch (error) {
    return logError("updatePayment", error, res);
  }
};

const deletePayment = async (req, res) => {
  try {
    const { id } = req.params;
    const payment = await Payment.findByPk(id);
    if (!payment) return res.status(404).json({ success: false, message: "Payment not found" });

    await payment.destroy();
    return res.status(200).json({ success: true, message: "Payment deleted successfully", data: payment });
  } catch (error) {
    return logError("deletePayment", error, res);
  }
};

module.exports = { getAllPayment, createPayment, updatePayment, deletePayment };
