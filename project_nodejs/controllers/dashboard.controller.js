const {
  Room,
  Reservation,
  Payment,
  Customer,
  ServiceOrder,
} = require("../models");
const { logError } = require("../middlewares/logError");
const { Op } = require("sequelize");

const dayRange = (date) => {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { [Op.gte]: start, [Op.lt]: end };
};

const getDashboardSummary = async (req, res) => {
  try {
    const now = new Date();
    const today = dayRange(now);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const [
      totalRooms,
      availableRooms,
      occupiedRooms,
      reservedRooms,
      cleaningRooms,
      maintenanceRooms,
      blockedRooms,
      todayCheckIns,
      todayCheckOuts,
      pendingReservations,
      confirmedReservations,
      checkedInReservations,
      todayRevenue,
      monthRevenue,
      totalGuests,
      openServiceOrders,
      totalServiceOrders,
    ] = await Promise.all([
      Room.count(),
      Room.count({ where: { status: "Available" } }),
      Room.count({ where: { status: "Occupied" } }),
      Room.count({ where: { status: "Reserved" } }),
      Room.count({ where: { status: "Cleaning" } }),
      Room.count({ where: { status: "Maintenance" } }),
      Room.count({ where: { status: "Blocked" } }),
      Reservation.count({ where: { check_in_date: today } }),
      Reservation.count({ where: { check_out_date: today } }),
      Reservation.count({ where: { status: "Pending" } }),
      Reservation.count({ where: { status: "Confirmed" } }),
      Reservation.count({ where: { status: "Checked In" } }),
      Payment.sum("amount", { where: { payment_date: today, status: { [Op.iLike]: "completed" } } }),
      Payment.sum("amount", { where: { payment_date: { [Op.gte]: monthStart, [Op.lt]: monthEnd }, status: { [Op.iLike]: "completed" } } }),
      Customer.count(),
      ServiceOrder.count({ where: { status: { [Op.in]: ["Requested", "In Progress"] } } }),
      ServiceOrder.count(),
    ]);

    return res.status(200).json({
      success: true,
      message: "Dashboard summary fetched successfully",
      data: {
        rooms: {
          total: totalRooms,
          available: availableRooms,
          occupied: occupiedRooms,
          reserved: reservedRooms,
          cleaning: cleaningRooms,
          maintenance: maintenanceRooms,
          blocked: blockedRooms,
        },
        reservations: {
          todayCheckIns,
          todayCheckOuts,
          pending: pendingReservations,
          confirmed: confirmedReservations,
          checkedIn: checkedInReservations,
        },
        revenue: {
          today: Number(todayRevenue || 0),
          month: Number(monthRevenue || 0),
        },
        guests: totalGuests,
        serviceOrders: {
          open: openServiceOrders,
          total: totalServiceOrders,
        },
      },
    });
  } catch (error) {
    return logError("getDashboardSummary", error, res);
  }
};

module.exports = { getDashboardSummary };
