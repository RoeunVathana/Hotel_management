const { ServiceOrder, Service, Reservation } = require("../models");
const { logError } = require("../middlewares/logError");

const ORDER_STATUSES = ["Requested", "In Progress", "Completed", "Cancelled"];

const serviceOrderInclude = [
  {
    model: Service,
    as: "service",
    attributes: ["id", "service_name", "price", "description"],
  },
  {
    model: Reservation,
    as: "reservation",
    attributes: ["id", "guest_name", "email", "check_in_date", "check_out_date", "status"],
  },
];

const validateOrderInput = ({ reservation_id, service_id, quantity, status }) => {
  if (!reservation_id) return "Reservation is required";
  if (!service_id) return "Service is required";
  if (!Number.isInteger(Number(quantity)) || Number(quantity) < 1) {
    return "Quantity must be a whole number greater than zero";
  }
  if (status && !ORDER_STATUSES.includes(status)) {
    return `Status must be one of: ${ORDER_STATUSES.join(", ")}`;
  }
  return null;
};

const getAllServiceOrders = async (req, res) => {
  try {
    const { status, reservation_id, service_id, search } = req.query;
    const where = {};

    if (status && ORDER_STATUSES.includes(status)) where.status = status;
    if (reservation_id) where.reservation_id = reservation_id;
    if (service_id) where.service_id = service_id;

    const orders = await ServiceOrder.findAll({
      where,
      include: serviceOrderInclude,
      order: [["order_date", "DESC"], ["id", "DESC"]],
    });

    const filteredOrders = search?.trim()
      ? orders.filter((order) => {
          const query = search.trim().toLowerCase();
          return (
            String(order.id).includes(query) ||
            order.service?.service_name?.toLowerCase().includes(query) ||
            order.reservation?.guest_name?.toLowerCase().includes(query)
          );
        })
      : orders;

    return res.status(200).json({
      success: true,
      message: "Fetched service orders successfully",
      data: filteredOrders,
    });
  } catch (error) {
    return logError("getAllServiceOrders", error, res);
  }
};

const createServiceOrder = async (req, res) => {
  try {
    const {
      reservation_id,
      service_id,
      quantity,
      order_date = new Date(),
      status = "Requested",
    } = req.body || {};

    const validationError = validateOrderInput({ reservation_id, service_id, quantity, status });
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const [service, reservation] = await Promise.all([
      Service.findByPk(service_id),
      Reservation.findByPk(reservation_id),
    ]);

    if (!service) return res.status(404).json({ success: false, message: "Service not found" });
    if (!reservation) return res.status(404).json({ success: false, message: "Reservation not found" });

    const order = await ServiceOrder.create({
      reservation_id,
      service_id,
      quantity: Number(quantity),
      total: Number(service.price) * Number(quantity),
      order_date,
      status,
    });

    const createdOrder = await ServiceOrder.findByPk(order.id, { include: serviceOrderInclude });
    return res.status(201).json({
      success: true,
      message: "Service order created successfully",
      data: createdOrder,
    });
  } catch (error) {
    return logError("createServiceOrder", error, res);
  }
};

const updateServiceOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const existingOrder = await ServiceOrder.findByPk(id);

    if (!existingOrder) {
      return res.status(404).json({ success: false, message: "Service order not found" });
    }

    const {
      reservation_id = existingOrder.reservation_id,
      service_id = existingOrder.service_id,
      quantity = existingOrder.quantity,
      order_date = existingOrder.order_date,
      status = existingOrder.status || "Requested",
    } = req.body || {};

    const validationError = validateOrderInput({ reservation_id, service_id, quantity, status });
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const [service, reservation] = await Promise.all([
      Service.findByPk(service_id),
      Reservation.findByPk(reservation_id),
    ]);

    if (!service) return res.status(404).json({ success: false, message: "Service not found" });
    if (!reservation) return res.status(404).json({ success: false, message: "Reservation not found" });

    await existingOrder.update({
      reservation_id,
      service_id,
      quantity: Number(quantity),
      total: Number(service.price) * Number(quantity),
      order_date,
      status,
    });

    const updatedOrder = await ServiceOrder.findByPk(id, { include: serviceOrderInclude });
    return res.status(200).json({
      success: true,
      message: "Service order updated successfully",
      data: updatedOrder,
    });
  } catch (error) {
    return logError("updateServiceOrder", error, res);
  }
};

const deleteServiceOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await ServiceOrder.findByPk(id);

    if (!order) {
      return res.status(404).json({ success: false, message: "Service order not found" });
    }

    await order.destroy();
    return res.status(200).json({
      success: true,
      message: "Service order deleted successfully",
      data: order,
    });
  } catch (error) {
    return logError("deleteServiceOrder", error, res);
  }
};

module.exports = {
  getAllServiceOrders,
  createServiceOrder,
  updateServiceOrder,
  deleteServiceOrder,
};
