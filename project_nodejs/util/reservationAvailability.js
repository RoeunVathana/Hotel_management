const { Op } = require("sequelize");

const normalizeRoomIds = (reservationDetails = []) => reservationDetails
  .map((detail) => Number(detail?.room_id))
  .filter((roomId) => Number.isInteger(roomId) && roomId > 0);

const getDateRangeError = (checkInDate, checkOutDate) => {
  const checkIn = new Date(checkInDate);
  const checkOut = new Date(checkOutDate);

  if (Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime())) {
    return "Valid check-in and check-out dates are required";
  }

  if (checkOut <= checkIn) {
    return "Check-out must be after check-in";
  }

  return null;
};

const findRoomConflict = async ({
  Reservation,
  ReservationDetail,
  Room,
  roomIds,
  checkInDate,
  checkOutDate,
  status,
  excludeReservationId,
  transaction,
}) => {
  const dateError = getDateRangeError(checkInDate, checkOutDate);
  if (dateError) return { error: dateError };

  const uniqueRoomIds = [...new Set(roomIds)];
  if (!uniqueRoomIds.length) return { error: "At least one room is required" };
  if (uniqueRoomIds.length !== roomIds.length) {
    return { error: "A reservation cannot contain the same room more than once" };
  }

  // Lock the room rows first. This serializes two booking requests for the
  // same room before either request checks the reservation details.
  const lockedRooms = await Room.findAll({
    where: { id: { [Op.in]: uniqueRoomIds } },
    attributes: ["id", "room_number", "status"],
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  if (lockedRooms.length !== uniqueRoomIds.length) {
    return { error: "One or more selected rooms do not exist" };
  }

  // Cancelled reservations release the room. All other statuses reserve it.
  if (String(status || "").toLowerCase() === "cancelled") {
    return { roomIds: uniqueRoomIds, conflict: null, rooms: lockedRooms };
  }

  const reservationWhere = {
    [Op.and]: [
      { check_in_date: { [Op.lt]: new Date(checkOutDate) } },
      { check_out_date: { [Op.gt]: new Date(checkInDate) } },
      { status: { [Op.not]: "Cancelled" } },
    ],
  };

  if (excludeReservationId) {
    reservationWhere.id = { [Op.ne]: excludeReservationId };
  }

  const conflict = await Reservation.findOne({
    where: reservationWhere,
    attributes: ["id", "guest_name", "check_in_date", "check_out_date"],
    include: [{
      model: ReservationDetail,
      as: "reservation_details",
      attributes: ["room_id", "room_number"],
      where: { room_id: { [Op.in]: uniqueRoomIds } },
      required: true,
    }],
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  return { roomIds: uniqueRoomIds, conflict, rooms: lockedRooms };
};

module.exports = { findRoomConflict, getDateRangeError, normalizeRoomIds };
