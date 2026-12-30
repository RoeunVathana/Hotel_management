const crypto = require("crypto");
const {
  Payment,
  Reservation,
  ReservationDetail,
  Room,
  sequelize,
} = require("../models");
const { logError } = require("../middlewares/logError");
const { Op } = require("sequelize");
const {
  findRoomConflict,
  getDateRangeError,
  normalizeRoomIds,
} = require("../util/reservationAvailability");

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

const asPositiveAmount = (value) => {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? amount : null;
};

const reservationDraftError = (draft) => {
  if (!draft || typeof draft !== "object") return "Reservation details are required";
  if (!draft.check_in_date) return "Check-in date is required";
  if (!draft.check_out_date) return "Check-out date is required";
  if (getDateRangeError(draft.check_in_date, draft.check_out_date)) {
    return getDateRangeError(draft.check_in_date, draft.check_out_date);
  }
  if (!Number(draft.total_guest) || Number(draft.total_guest) < 1) {
    return "At least one guest is required";
  }
  if (!Array.isArray(draft.reservation_details) || !draft.reservation_details.length) {
    return "At least one room is required";
  }
  if (draft.reservation_details.some((detail) => !detail?.room_id)) {
    return "Every reservation room must be selected";
  }
  return null;
};

const createTransactionId = (prefix) => `${prefix}-${crypto.randomUUID()}`;

const authorizeCardPayment = async (req, res) => {
  try {
    const amount = asPositiveAmount(req.body?.amount);
    const card = req.body?.card_details || {};
    const number = String(card.number || "").replace(/\D/g, "");
    const expiry = String(card.expiry || "").trim();
    const cvv = String(card.cvv || "").replace(/\D/g, "");

    if (!amount) return res.status(400).json({ success: false, message: "A positive amount is required" });
    if (!String(card.name || "").trim()) return res.status(400).json({ success: false, message: "Cardholder name is required" });
    if (number.length < 12 || number.length > 19) return res.status(400).json({ success: false, message: "Enter a valid card number" });
    if (!/^(0[1-9]|1[0-2])\/?([0-9]{2}|[0-9]{4})$/.test(expiry)) return res.status(400).json({ success: false, message: "Enter a valid expiry date (MM/YY)" });
    if (cvv.length < 3 || cvv.length > 4) return res.status(400).json({ success: false, message: "Enter a valid security code" });

    return res.status(200).json({
      success: true,
      message: "Card payment authorized",
      data: {
        status: "COMPLETED",
        transaction_id: createTransactionId("CARD"),
        last4: number.slice(-4),
      },
    });
  } catch (error) {
    return logError("authorizeCardPayment", error, res);
  }
};

const authorizeCashPayment = async (req, res) => {
  try {
    const amount = asPositiveAmount(req.body?.amount);
    const details = req.body?.details || {};

    if (!amount) return res.status(400).json({ success: false, message: "A positive amount is required" });
    if (!String(details.recipientName || "").trim()) return res.status(400).json({ success: false, message: "Recipient name is required" });
    if (!String(details.phone || "").trim()) return res.status(400).json({ success: false, message: "Phone number is required" });

    return res.status(200).json({
      success: true,
      message: "Cash payment reservation is ready for collection",
      data: {
        status: "PENDING",
        transaction_id: createTransactionId("CASH"),
      },
    });
  } catch (error) {
    return logError("authorizeCashPayment", error, res);
  }
};

const completeReservationPayment = async (req, res) => {
  const transaction = await sequelize.transaction();

  try {
    const {
      reservation: reservationDraft,
      amount,
      payment_method,
      payment_status = "COMPLETED",
      transaction_id,
    } = req.body || {};
    const normalizedAmount = asPositiveAmount(amount);
    const normalizedMethod = String(payment_method || "").trim().toUpperCase();
    const normalizedStatus = String(payment_status || "COMPLETED").trim().toUpperCase();
    const reservationError = reservationDraftError(reservationDraft);

    if (reservationError) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: reservationError });
    }
    if (!normalizedAmount) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: "A positive amount is required" });
    }
    if (!normalizedMethod) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: "Payment method is required" });
    }
    if (!["COMPLETED", "PENDING"].includes(normalizedStatus)) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: "Unsupported payment status" });
    }

    if (transaction_id) {
      const existingPayment = await Payment.findOne({
        where: { transaction_id },
        include: paymentInclude,
        transaction,
      });
      if (existingPayment) {
        await transaction.commit();
        return res.status(200).json({
          success: true,
          message: "Payment already completed",
          data: { payment: existingPayment, reservation: existingPayment.reservation },
        });
      }
    }

    const availability = await findRoomConflict({
      Reservation,
      ReservationDetail,
      Room,
      roomIds: normalizeRoomIds(reservationDraft.reservation_details),
      checkInDate: reservationDraft.check_in_date,
      checkOutDate: reservationDraft.check_out_date,
      status: reservationDraft.status || "Confirmed",
      transaction,
    });

    if (availability.error) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: availability.error });
    }
    if (availability.conflict) {
      const conflictRoom = availability.conflict.reservation_details?.[0];
      await transaction.rollback();
      return res.status(409).json({
        success: false,
        message: `Room ${conflictRoom?.room_number || conflictRoom?.room_id || "selected"} is already booked for the selected dates`,
      });
    }

    const roomIds = normalizeRoomIds(reservationDraft.reservation_details);
    const rooms = await Room.findAll({ where: { id: roomIds }, transaction, lock: transaction.LOCK.UPDATE });
    if (rooms.length !== roomIds.length) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: "One or more selected rooms no longer exist" });
    }

    const reservation = await Reservation.create({
      customer_id: reservationDraft.customer_id || null,
      reservation_date: reservationDraft.reservation_date || new Date(),
      check_in_date: reservationDraft.check_in_date,
      check_out_date: reservationDraft.check_out_date,
      total_guest: Number(reservationDraft.total_guest),
      status: reservationDraft.status || "Confirmed",
      email: reservationDraft.email || null,
      phone_guest: reservationDraft.phone_guest || null,
      guest_name: reservationDraft.guest_name || null,
      note: reservationDraft.note || null,
    }, { transaction });

    const reservationDetails = reservationDraft.reservation_details.map((detail) => ({
      reservation_id: reservation.id,
      room_id: detail.room_id,
      price: detail.price,
      nights: detail.nights,
      subtotal: detail.subtotal,
      room_number: detail.room_number,
    }));
    await ReservationDetail.bulkCreate(reservationDetails, { transaction });

    const arrival = new Date(reservationDraft.check_in_date);
    const roomStatus = arrival <= new Date() ? "Occupied" : "Reserved";
    await Room.update({ status: roomStatus }, { where: { id: roomIds }, transaction });

    const payment = await Payment.create({
      reservation_id: reservation.id,
      amount: normalizedAmount,
      payment_method: normalizedMethod,
      payment_date: new Date(),
      transaction_id: transaction_id || createTransactionId(normalizedMethod),
      status: normalizedStatus,
    }, { transaction });

    await transaction.commit();
    return res.status(201).json({
      success: true,
      message: normalizedStatus === "PENDING" ? "Reservation created; payment is pending" : "Reservation and payment completed",
      data: { reservation, reservationDetails, payment },
    });
  } catch (error) {
    await transaction.rollback();
    return logError("completeReservationPayment", error, res);
  }
};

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

module.exports = {
  getAllPayment,
  createPayment,
  updatePayment,
  deletePayment,
  authorizeCardPayment,
  authorizeCashPayment,
  completeReservationPayment,
};
