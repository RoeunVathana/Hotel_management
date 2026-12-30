const {
  Reservation,
  ReservationDetail,
  Room,
  RoomType,
  ServiceOrder,
  Service,
  Payment,
  CheckIn,
  CheckOut,
  sequelize,
} = require("../models");
const { logError } = require("../middlewares/logError");
const { Op } = require("sequelize");
const { findRoomConflict, getDateRangeError, normalizeRoomIds } = require("../util/reservationAvailability");

// Helper function that handles response directly
function requireCheck(
  res,
  customer_id,
  reservation_date,
  check_in_date,
  check_out_date,
  total_guest,
  status,
  reservation_details,
) {
  // if (!customer_id) {
  //   res
  //     .status(400)
  //     .json({ success: false, message: "Customer id is required" });
  //   return false;
  // }
  if (!reservation_date) {
    res
      .status(400)
      .json({ success: false, message: "Reservation date is required" });
    return false;
  }
  if (!check_in_date) {
    res
      .status(400)
      .json({ success: false, message: "Check in date is required" });
    return false;
  }
  if (!check_out_date) {
    res
      .status(400)
      .json({ success: false, message: "Check out date is required" });
    return false;
  }
  if (!total_guest) {
    res
      .status(400)
      .json({ success: false, message: "Total guest is required" });
    return false;
  }
  if (!status) {
    res.status(400).json({ success: false, message: "Status is required" });
    return false;
  }
  if (
    !reservation_details ||
    !Array.isArray(reservation_details) ||
    reservation_details.length === 0
  ) {
    res
      .status(400)
      .json({ success: false, message: "Reservation details is required" });
    return false;
  }
  return true;
}

const roomStatusForReservation = (status) => {
  const normalizedStatus = String(status || "").toLowerCase();
  if (["cancelled", "checked out", "completed"].includes(normalizedStatus)) return "Available";
  if (["checked in", "in house"].includes(normalizedStatus)) return "Occupied";
  return "Reserved";
};

const syncRoomStatuses = async (roomIds, status, transaction) => {
  const normalizedRoomIds = [...new Set((roomIds || []).map(Number).filter((id) => Number.isInteger(id) && id > 0))];
  if (!normalizedRoomIds.length) return;
  await Room.update(
    { status: roomStatusForReservation(status) },
    { where: { id: normalizedRoomIds }, transaction },
  );
};

const getReservation = async (req, res) => {
  try {
    const { check_in, check_out } = req.query;
    const whereClause = {};

    if (check_in && check_out) {
      whereClause[Op.and] = [
        { check_in_date: { [Op.gte]: check_in } },
        { check_out_date: { [Op.lte]: check_out } },
      ];
    }

    const reservation = await Reservation.findAll({
      where: whereClause,
      include: [
        {
          model: ReservationDetail,
          as: "reservation_details",
          include: [
            {
              model: Room,
              as: "room",
              include: [
                {
                  model: RoomType,
                  as: "room_type",
                },
              ],
            },
          ],
        },
        {
          model: ServiceOrder,
          as: "service_orders",
          include: [{ model: Service, as: "service" }],
        },
        {
          model: Payment,
          as: "payments",
        },
        {
          model: CheckIn,
          as: "check_in",
        },
        {
          model: CheckOut,
          as: "check_out",
        },
      ],
    });

    return res.status(200).json({
      success: true,
      message: "Reservation found",
      data: reservation,
    });
  } catch (error) {
    return logError("getReservation", error, res);
  }
};

const createReservation = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const {
      customer_id,
      reservation_date,
      check_in_date,
      check_out_date,
      total_guest,
      status,
      reservation_details,
      email,
      phone_guest,
      guest_name,
      note,
    } = req.body;

    // Call check: If validation fails, rollback transaction and stop execution
    const isValid = requireCheck(
      res,
      customer_id,
      reservation_date,
      check_in_date,
      check_out_date,
      total_guest,
      status,
      reservation_details,
    );

    if (!isValid) {
      await t.rollback();
      return; // Stop execution since response was sent inside requireCheck
    }

    const dateError = getDateRangeError(check_in_date, check_out_date);
    if (dateError) {
      await t.rollback();
      return res.status(400).json({ success: false, message: dateError });
    }

    const availability = await findRoomConflict({
      Reservation,
      ReservationDetail,
      Room,
      roomIds: normalizeRoomIds(reservation_details),
      checkInDate: check_in_date,
      checkOutDate: check_out_date,
      status,
      transaction: t,
    });

    if (availability.error) {
      await t.rollback();
      return res.status(400).json({ success: false, message: availability.error });
    }

    if (availability.conflict) {
      const conflictRoom = availability.conflict.reservation_details?.[0];
      await t.rollback();
      return res.status(409).json({
        success: false,
        message: `Room ${conflictRoom?.room_number || conflictRoom?.room_id || "selected"} is already booked for the selected dates`,
      });
    }

    const reservation = await Reservation.create(
      {
        customer_id: customer_id || null,
        reservation_date,
        check_in_date,
        check_out_date,
        total_guest,
        status,
        email,
        phone_guest,
        guest_name,
        note,
      },
      { transaction: t },
    );

    const reservationDetails = reservation_details.map((detail) => ({
      reservation_id: reservation.id,
      room_id: detail.room_id,
      price: detail.price,
      nights: detail.nights,
      subtotal: detail.subtotal,
      room_number: detail.room_number,
    }));

    await ReservationDetail.bulkCreate(reservationDetails, {
      transaction: t,
    });

    await syncRoomStatuses(normalizeRoomIds(reservation_details), status, t);

    await t.commit();

    return res.status(201).json({
      success: true,
      message: "Reservation created successfully",
      data: {
        reservation,
        reservationDetails,
      },
    });
  } catch (error) {
    await t.rollback();
    return logError("createReservation", error, res);
  }
};

const updateReservation = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;

    if (!id) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Reservation id is required",
      });
    }

    const {
      customer_id,
      reservation_date,
      check_in_date,
      check_out_date,
      total_guest,
      status,
      reservation_details,
      email,
      phone_guest,
      guest_name,
      note,
    } = req.body;

    const isValid = requireCheck(
      res,
      customer_id,
      reservation_date,
      check_in_date,
      check_out_date,
      total_guest,
      status,
      reservation_details,
    );

    if (!isValid) {
      await t.rollback();
      return; // Stop execution
    }

    const checkById = await Reservation.findByPk(id, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!checkById) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Reservation not found",
      });
    }

    const dateError = getDateRangeError(check_in_date, check_out_date);
    if (dateError) {
      await t.rollback();
      return res.status(400).json({ success: false, message: dateError });
    }

    const availability = await findRoomConflict({
      Reservation,
      ReservationDetail,
      Room,
      roomIds: normalizeRoomIds(reservation_details),
      checkInDate: check_in_date,
      checkOutDate: check_out_date,
      status,
      excludeReservationId: id,
      transaction: t,
    });

    if (availability.error) {
      await t.rollback();
      return res.status(400).json({ success: false, message: availability.error });
    }

    if (availability.conflict) {
      const conflictRoom = availability.conflict.reservation_details?.[0];
      await t.rollback();
      return res.status(409).json({
        success: false,
        message: `Room ${conflictRoom?.room_number || conflictRoom?.room_id || "selected"} is already booked for the selected dates`,
      });
    }

    await checkById.update(
      {
        customer_id: customer_id || null,
        reservation_date,
        check_in_date,
        check_out_date,
        total_guest,
        status,
        email,
        phone_guest,
        guest_name,
        note,
      },
      { transaction: t },
    );

    // Remove existing details before creating updated ones
    await ReservationDetail.destroy({
      where: { reservation_id: id },
      transaction: t,
    });

    const reservationDetails = reservation_details.map((detail) => ({
      reservation_id: id,
      room_id: detail.room_id,
      price: detail.price,
      nights: detail.nights,
      subtotal: detail.subtotal,
      room_number: detail.room_number,
    }));

    await ReservationDetail.bulkCreate(reservationDetails, {
      transaction: t,
    });

    await syncRoomStatuses(normalizeRoomIds(reservation_details), status, t);

    await t.commit();

    return res.status(200).json({
      success: true,
      message: "Reservation updated successfully",
      data: {
        reservation: checkById,
        reservationDetails,
      },
    });
  } catch (error) {
    await t.rollback();
    return logError("updateReservation", error, res);
  }
};

const deleteReservation = async (req, res) => {
  try {
    const { id } = req.params;

    const checkById = await Reservation.findByPk(id);
    if (!checkById) {
      return res.status(404).json({
        success: false,
        message: "Reservation not found",
      });
    }

    const relatedDetails = await ReservationDetail.findAll({
      where: { reservation_id: id },
    });

    if (relatedDetails.length > 0) {
      await ReservationDetail.destroy({
        where: { reservation_id: id },
      });
    }

    await checkById.destroy();

    return res.status(200).json({
      success: true,
      message: "Reservation deleted successfully",
      data: checkById,
    });
  } catch (error) {
    return logError("deleteReservation", error, res);
  }
};


const updateReservationByStatus = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!status) {
      await t.rollback();
      return res.status(400).json({ success: false, message: "Reservation status is required" });
    }

    const checkById = await Reservation.findByPk(id, {
      transaction: t,
      lock: t.LOCK.UPDATE,
      include: [{
        model: ReservationDetail,
        as: "reservation_details",
        attributes: ["room_id", "room_number"],
      }],
    });
    if (!checkById) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Reservation not found",
      });
    }

    const availability = await findRoomConflict({
      Reservation,
      ReservationDetail,
      Room,
      roomIds: normalizeRoomIds(checkById.reservation_details),
      checkInDate: checkById.check_in_date,
      checkOutDate: checkById.check_out_date,
      status,
      excludeReservationId: id,
      transaction: t,
    });

    if (availability.error) {
      await t.rollback();
      return res.status(400).json({ success: false, message: availability.error });
    }

    if (availability.conflict) {
      const conflictRoom = availability.conflict.reservation_details?.[0];
      await t.rollback();
      return res.status(409).json({
        success: false,
        message: `Room ${conflictRoom?.room_number || conflictRoom?.room_id || "selected"} is already booked for the selected dates`,
      });
    }

    await checkById.update({ status }, { transaction: t });
    await syncRoomStatuses(normalizeRoomIds(checkById.reservation_details), status, t);
    await t.commit();
    return res.status(200).json({
      success: true,
      message: "Reservation updated successfully",
      data: checkById,
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    return logError("updateReservationByStatus", error, res);
  }
}


// const createRelationshipWithCustomer = async (customer_id, reservation_id) => {
//   try {
//     const id
//     await CustomerReservation.create({
//       customer_id,
//       reservation_id,
//     });
//   } catch (error) {
//     return logError("createRelationshipWithCustomer", error);
//   }
// }
module.exports = {
  getReservation,
  createReservation,
  updateReservation,
  deleteReservation,
  updateReservationByStatus
};
