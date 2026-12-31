const {
  Room,
  RoomType,
  Service,
  Reservation,
  ReservationDetail,
  ServiceOrder,
  sequelize,
} = require("../models");
const { Op } = require("sequelize");
const { logError } = require("../middlewares/logError");

const dateIsValid = (value) => value && !Number.isNaN(new Date(value).getTime());

const getBookedRoomIds = async (check_in_date, check_out_date) => {
  if (!dateIsValid(check_in_date) || !dateIsValid(check_out_date)) return [];

  const reservations = await Reservation.findAll({
    attributes: [],
    where: {
      [Op.and]: [
        { check_in_date: { [Op.lt]: new Date(check_out_date) } },
        { check_out_date: { [Op.gt]: new Date(check_in_date) } },
        { status: { [Op.not]: "Cancelled" } },
      ],
    },
    include: [
      {
        model: ReservationDetail,
        as: "reservation_details",
        attributes: ["room_id"],
        required: true,
      },
    ],
  });

  return [...new Set(reservations.flatMap((reservation) =>
    reservation.reservation_details.map((detail) => detail.room_id),
  ))];
};

const getPublicRooms = async (req, res) => {
  try {
    const { check_in_date, check_out_date } = req.query;
    const bookedRoomIds = await getBookedRoomIds(check_in_date, check_out_date);
    const hasDateRange = dateIsValid(check_in_date) && dateIsValid(check_out_date);
    // Keep the public room catalogue consistent with the booking flow. A room
    // can be booked when it is not explicitly blocked or under maintenance;
    // date-overlap checks below still remove rooms reserved for the requested
    // stay.
    const where = { status: { [Op.notIn]: ["Blocked", "Maintenance", "Maint"] } };

    if (bookedRoomIds.length) {
      where.id = { [Op.notIn]: bookedRoomIds };
    }

    const rooms = await Room.findAll({
      where,
      include: [{ model: RoomType, as: "room_type" }],
      order: [["room_number", "ASC"]],
    });

    return res.status(200).json({
      success: true,
      message: "Available rooms fetched successfully",
      data: rooms,
    });
  } catch (error) {
    return logError("getPublicRooms", error, res);
  }
};

const getPublicServices = async (req, res) => {
  try {
    const services = await Service.findAll({ order: [["service_name", "ASC"]] });
    return res.status(200).json({
      success: true,
      message: "Hotel services fetched successfully",
      data: services,
    });
  } catch (error) {
    return logError("getPublicServices", error, res);
  }
};

const validateBooking = ({ guest_name, email, check_in_date, check_out_date, total_guest, room_id }) => {
  if (!String(guest_name || "").trim()) return "Guest name is required";
  if (!String(email || "").trim()) return "Email is required";
  if (!dateIsValid(check_in_date) || !dateIsValid(check_out_date)) return "Valid check-in and check-out dates are required";
  if (new Date(check_out_date) <= new Date(check_in_date)) return "Check-out must be after check-in";
  if (!Number.isInteger(Number(total_guest)) || Number(total_guest) < 1) return "Guest count must be at least one";
  if (!room_id) return "A room must be selected";
  return null;
};

const createPublicBooking = async (req, res) => {
  const transaction = await sequelize.transaction();

  try {
    const {
      guest_name,
      email,
      phone,
      check_in_date,
      check_out_date,
      total_guest,
      room_id,
      services = [],
      note,
    } = req.body || {};

    const validationError = validateBooking({
      guest_name,
      email,
      check_in_date,
      check_out_date,
      total_guest,
      room_id,
    });
    if (validationError) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: validationError });
    }

    const room = await Room.findByPk(room_id, {
      include: [{ model: RoomType, as: "room_type" }],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!room || ["Blocked", "Maintenance", "Maint"].includes(room.status)) {
      await transaction.rollback();
      return res.status(409).json({ success: false, message: "This room cannot be booked for the selected stay" });
    }

    const maxGuest = Number(room.room_type?.max_guest || 0);
    if (maxGuest && Number(total_guest) > maxGuest) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: `This room accepts up to ${maxGuest} guests` });
    }

    const conflictingReservation = await Reservation.findOne({
      where: {
        [Op.and]: [
          { check_in_date: { [Op.lt]: new Date(check_out_date) } },
          { check_out_date: { [Op.gt]: new Date(check_in_date) } },
          { status: { [Op.not]: "Cancelled" } },
        ],
      },
      include: [{ model: ReservationDetail, as: "reservation_details", where: { room_id }, required: true }],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (conflictingReservation) {
      await transaction.rollback();
      return res.status(409).json({ success: false, message: "This room is already booked for the selected dates" });
    }

    const nights = Math.max(1, Math.ceil((new Date(check_out_date) - new Date(check_in_date)) / 86400000));
    const roomPrice = Number(room.room_type?.price_per_night || 0);
    const roomSubtotal = roomPrice * nights;

    const requestedServices = Array.isArray(services) ? services : [];
    const serviceIds = [...new Set(requestedServices.map((item) => Number(item.service_id)).filter(Boolean))];
    const serviceRows = serviceIds.length
      ? await Service.findAll({ where: { id: { [Op.in]: serviceIds } }, transaction })
      : [];

    if (serviceRows.length !== serviceIds.length) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: "One or more selected services are not available" });
    }

    const reservation = await Reservation.create({
      customer_id: null,
      guest_name: String(guest_name).trim(),
      email: String(email).trim(),
      reservation_date: new Date(),
      check_in_date,
      check_out_date,
      total_guest: Number(total_guest),
      status: "Pending",
      note: [phone && `Phone: ${phone}`, note].filter(Boolean).join("\n") || null,
    }, { transaction });

    await ReservationDetail.create({
      reservation_id: reservation.id,
      room_id: room.id,
      room_number: room.room_number,
      price: roomPrice,
      nights,
      subtotal: roomSubtotal,
    }, { transaction });

    const serviceOrderRows = serviceRows.map((service) => {
      const requested = requestedServices.find((item) => Number(item.service_id) === service.id);
      const quantity = Math.max(1, Number(requested?.quantity || 1));
      return {
        reservation_id: reservation.id,
        service_id: service.id,
        quantity,
        total: Number(service.price) * quantity,
        order_date: new Date(),
        status: "Requested",
      };
    });

    if (serviceOrderRows.length) {
      await ServiceOrder.bulkCreate(serviceOrderRows, { transaction });
    }

    await room.update({ status: "Reserved" }, { transaction });
    await transaction.commit();

    const serviceTotal = serviceOrderRows.reduce((sum, item) => sum + Number(item.total), 0);
    return res.status(201).json({
      success: true,
      message: "Booking request submitted successfully",
      data: {
        reservation,
        room: room.toJSON(),
        nights,
        room_subtotal: roomSubtotal,
        service_total: serviceTotal,
        total: roomSubtotal + serviceTotal,
      },
    });
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    return logError("createPublicBooking", error, res);
  }
};

module.exports = { getPublicRooms, getPublicServices, createPublicBooking };
