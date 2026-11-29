const { Service, ServiceOrder } = require("../models");
const { logError } = require("../middlewares/logError");
const { Op } = require("sequelize");

const validateServiceInput = ({ service_name, price }) => {
  if (!String(service_name || "").trim()) {
    return "Service name is required";
  }

  if (price === undefined || price === null || price === "" || Number.isNaN(Number(price)) || Number(price) < 0) {
    return "A valid non-negative price is required";
  }

  return null;
};

const getAllService = async (req, res) => {
  try {
    const { search } = req.query;
    const where = {};

    if (search?.trim()) {
      const query = `%${search.trim()}%`;
      where[Op.or] = [
        { service_name: { [Op.iLike]: query } },
        { description: { [Op.iLike]: query } },
      ];
    }

    const services = await Service.findAll({
      where,
      order: [["service_name", "ASC"]],
    });

    return res.status(200).json({
      success: true,
      message: "Fetched services successfully",
      data: services,
    });
  } catch (error) {
    return logError("getAllService", error, res);
  }
};

const createService = async (req, res) => {
  try {
    const { service_name, description = "", price } = req.body || {};
    const validationError = validateServiceInput({ service_name, price });

    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const service = await Service.create({
      service_name: String(service_name).trim(),
      description: String(description || "").trim(),
      price: Number(price),
    });

    return res.status(201).json({
      success: true,
      message: "Service created successfully",
      data: service,
    });
  } catch (error) {
    return logError("createService", error, res);
  }
};

const updateService = async (req, res) => {
  try {
    const { id } = req.params;
    const { service_name, description = "", price } = req.body || {};

    if (!id) {
      return res.status(400).json({ success: false, message: "Service id is required" });
    }

    const validationError = validateServiceInput({ service_name, price });
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const service = await Service.findByPk(id);
    if (!service) {
      return res.status(404).json({ success: false, message: "Service not found" });
    }

    await service.update({
      service_name: String(service_name).trim(),
      description: String(description || "").trim(),
      price: Number(price),
    });

    return res.status(200).json({
      success: true,
      message: "Service updated successfully",
      data: service,
    });
  } catch (error) {
    return logError("updateService", error, res);
  }
};

const deleteService = async (req, res) => {
  try {
    const { id } = req.params;
    const service = await Service.findByPk(id);

    if (!service) {
      return res.status(404).json({ success: false, message: "Service not found" });
    }

    const orderCount = await ServiceOrder.count({ where: { service_id: id } });
    if (orderCount > 0) {
      return res.status(409).json({
        success: false,
        message: "This service has existing orders and cannot be deleted. Update the price or keep it for reporting.",
      });
    }

    await service.destroy();

    return res.status(200).json({
      success: true,
      message: "Service deleted successfully",
      data: service,
    });
  } catch (error) {
    return logError("deleteService", error, res);
  }
};

module.exports = { getAllService, createService, updateService, deleteService };
