const { Room, RoomType, Staff, StaffRoom, sequelize } = require("../models");
const { logError } = require("../middlewares/logError");
const { Op } = require("sequelize");

function requireCheck(res, room_number, room_type_id, floor, status) {
  if (!room_number) {
    return res.status(400).json({
      success: false,
      message: "Room number is required",
    });
  }

  if (!room_type_id) {
    return res.status(400).json({
      success: false,
      message: "Room type id is required",
    });
  }

  if (!floor) {
    return res.status(400).json({
      success: false,
      message: "Floor is required",
    });
  }

  if (!status) {
    return res.status(400).json({
      success: false,
      message: "Status is required",
    });
  }
}

const getAllRoom = async (req, res) => {
  try {
    const { search } = req.query;
    const where = {};

    if (search?.trim()) {
      where.room_number = {
        [Op.like]: `%${search.trim()}%`,
      };
    }

    const rooms = await Room.findAll({
      where,
      include: [
        {
          model: RoomType,
          as: "room_type",
          attributes: [
            "id",
            "name",
            "price_per_night",
            "max_guest",
            "description",
            "image",
          ],
        },
        {
          model: StaffRoom,
          as: "staff_rooms",
          attributes: ["id", "staff_id", "room_id"],
          include: [
            {
              model: Staff,
              as: "staff",
              attributes: ["id", "name", "position", "gender", "age", "phone"],
            },
          ],
        },
      ],
      order: [["id", "DESC"]],
    });
    // Ensure frontend compatibility with room.staffs.id
    const formattedRooms = rooms.map((room) => {
      const plain = room.toJSON();
      const firstStaff = plain.staff_rooms?.[0]?.staff || null;
      return {
        ...plain,
        staffs: firstStaff,
      };
    });

    return res.status(200).json({
      success: true,
      message: "fetched rooms successfully",
      data: formattedRooms,
    });
  } catch (error) {
    logError("getAllRoom", error, res);
  }
};

const createRoom = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { room_number, room_type_id, floor, status, operational_status, housekeeping_status, description } = req.body;

    const validationResponse = requireCheck(res, room_number, room_type_id, floor, status);
    if (validationResponse) {
      await t.rollback();
      return validationResponse;
    }

    const room = await Room.create(
      {
        room_number,
        room_type_id,
        floor,
        status,
        operational_status: operational_status || (['Maintenance', 'Blocked'].includes(status) ? 'OUT_OF_SERVICE' : 'ACTIVE'),
        housekeeping_status: housekeeping_status || (status === 'Cleaning' ? 'DIRTY' : 'CLEAN'),
        description,
      },
      { transaction: t },
    );

    await t.commit();

    return res.status(200).json({
      success: true,
      message: "Room created successfully",
      data: room,
    });
  } catch (error) {
    logError("createRoom", error, res);
  }
};

const updateStatusRoom = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Room id is required",
      });
    }

    if (!status) {
      return res.status(400).json({
        success: false,
        message: "Room status is required",
      });
    }

    const room = await Room.findByPk(id);

    if (!room) {
      return res.status(404).json({
        success: false,
        message: "Room not found",
      });
    }

    const statusFields = { status };
    if (status === 'Cleaning') {
      statusFields.housekeeping_status = 'DIRTY';
    } else if (status === 'Available') {
      statusFields.housekeeping_status = 'CLEAN';
    }
    if (['Maintenance', 'Blocked'].includes(status)) {
      statusFields.operational_status = 'OUT_OF_SERVICE';
    } else {
      statusFields.operational_status = 'ACTIVE';
    }

    await room.update(statusFields);

    return res.status(200).json({
      success: true,
      message: "Room status updated successfully",
      data: room,
    });
  } catch (error) {
    logError("updateStatusRoom", error, res);
  }
};
const updateRoom = async (req, res) => {
  try {
    const { id } = req.params;
    const { room_number, room_type_id, floor, status, operational_status, housekeeping_status, description } = req.body;
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Room id is required",
      });
    }
    const checkById = await Room.findByPk(id);
    if (!checkById) {
      return res.status(404).json({
        success: false,
        message: "Room not found",
      });
    }

    const validationResponse = requireCheck(res, room_number, room_type_id, floor, status);
    if (validationResponse) return validationResponse;

    const room = await Room.update(
      { room_number, room_type_id, floor, status, operational_status, housekeeping_status, description },
      { where: { id } },
    );

    return res.status(200).json({
      success: true,
      message: "Room updated successfully",
      data: checkById,
    });
  } catch (error) {
    logError("updateRoom", error, res);
  }
};

const deleteRoom = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Room id is required",
      });
    }
    const room = await Room.destroy({ where: { id } });
    if (!room) {
      return res.status(404).json({
        success: false,
        message: "Room not found",
      });
    }
    return res.status(200).json({
      success: true,
      message: "Room deleted successfully",
      data: room,
    });
  } catch (error) {
    logError("deleteRoom", error, res);
  }
};

module.exports = {
  getAllRoom,
  createRoom,
  updateRoom,
  deleteRoom,
  updateStatusRoom,
};
