const { Op } = require('sequelize');
const {
  sequelize,
  Hotel,
  Branch,
  Floor,
  Room,
  RoomType,
  Reservation,
  ReservationDetail,
} = require('../models');

const success = (res, status, message, data) => res.status(status).json({ success: true, message, data });
const failure = (res, status, message) => res.status(status).json({ success: false, message, data: null });

const parseId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const parseBoolean = (value, fallback = true) => {
  if (value === undefined) return fallback;
  if (typeof value === 'boolean') return value;
  return ['true', '1', 'yes', 'on'].includes(String(value).toLowerCase());
};

const listHotels = async (req, res) => {
  try {
    const hotels = await Hotel.findAll({
      include: [{ model: Branch, as: 'branches', attributes: ['id', 'name', 'code', 'is_active'] }],
      order: [['id', 'ASC']],
    });
    return success(res, 200, 'Hotels fetched successfully', hotels);
  } catch (error) {
    console.error('[listHotels]', error);
    return failure(res, 500, 'Unable to load hotels');
  }
};

const createHotel = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { name, default_currency = 'USD', timezone = 'Asia/Phnom_Penh', standard_check_in = '14:00', standard_check_out = '12:00', tax_percentage = 0, service_charge_percentage = 0 } = req.body || {};
    if (!String(name || '').trim()) {
      await transaction.rollback();
      return failure(res, 400, 'Hotel name is required');
    }

    const hotel = await Hotel.create({
      name: String(name).trim(),
      default_currency,
      timezone,
      standard_check_in,
      standard_check_out,
      tax_percentage,
      service_charge_percentage,
    }, { transaction });

    await transaction.commit();
    return success(res, 201, 'Hotel created successfully', hotel);
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    console.error('[createHotel]', error);
    return failure(res, 500, 'Unable to create hotel');
  }
};

const listBranches = async (req, res) => {
  try {
    const where = {};
    if (req.query.hotel_id !== undefined) {
      const hotelId = parseId(req.query.hotel_id);
      if (!hotelId) return failure(res, 400, 'hotel_id must be a positive integer');
      where.hotel_id = hotelId;
    }

    const branches = await Branch.findAll({
      where,
      include: [
        { model: Hotel, as: 'hotel', attributes: ['id', 'name', 'default_currency', 'timezone'] },
        { model: Floor, as: 'floors', attributes: ['id', 'name', 'floor_number', 'is_active'], order: [['floor_number', 'ASC']] },
      ],
      order: [['id', 'ASC']],
    });
    return success(res, 200, 'Branches fetched successfully', branches);
  } catch (error) {
    console.error('[listBranches]', error);
    return failure(res, 500, 'Unable to load branches');
  }
};

const createBranch = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { hotel_id, name, code, address, phone, email, logo, currency = 'USD', timezone = 'Asia/Phnom_Penh', is_active = true } = req.body || {};
    const hotelId = parseId(hotel_id);
    if (!hotelId || !String(name || '').trim() || !String(code || '').trim()) {
      await transaction.rollback();
      return failure(res, 400, 'hotel_id, name, and code are required');
    }
    const hotel = await Hotel.findByPk(hotelId, { transaction });
    if (!hotel) {
      await transaction.rollback();
      return failure(res, 404, 'Hotel not found');
    }
    const branch = await Branch.create({ hotel_id: hotelId, name: String(name).trim(), code: String(code).trim().toUpperCase(), address, phone, email, logo, currency, timezone, is_active: parseBoolean(is_active) }, { transaction });
    await transaction.commit();
    return success(res, 201, 'Branch created successfully', branch);
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    if (error.name === 'SequelizeUniqueConstraintError') return failure(res, 409, 'Branch code already exists for this hotel');
    console.error('[createBranch]', error);
    return failure(res, 500, 'Unable to create branch');
  }
};

const getBranch = async (req, res) => {
  try {
    const branchId = parseId(req.params.id);
    if (!branchId) return failure(res, 400, 'Branch id must be a positive integer');
    const branch = await Branch.findByPk(branchId, {
      include: [
        { model: Hotel, as: 'hotel', attributes: ['id', 'name', 'default_currency', 'timezone'] },
        { model: Floor, as: 'floors', include: [{ model: Room, as: 'rooms', include: [{ model: RoomType, as: 'room_type' }] }] },
      ],
    });
    if (!branch) return failure(res, 404, 'Branch not found');
    return success(res, 200, 'Branch fetched successfully', branch);
  } catch (error) {
    console.error('[getBranch]', error);
    return failure(res, 500, 'Unable to load branch');
  }
};

const updateBranch = async (req, res) => {
  try {
    const branchId = parseId(req.params.id);
    if (!branchId) return failure(res, 400, 'Branch id must be a positive integer');
    const branch = await Branch.findByPk(branchId);
    if (!branch) return failure(res, 404, 'Branch not found');
    const allowed = ['name', 'code', 'address', 'phone', 'email', 'logo', 'currency', 'timezone', 'is_active'];
    const changes = Object.fromEntries(Object.entries(req.body || {}).filter(([key]) => allowed.includes(key)));
    if (changes.code) changes.code = String(changes.code).trim().toUpperCase();
    if (changes.is_active !== undefined) changes.is_active = parseBoolean(changes.is_active);
    await branch.update(changes);
    return success(res, 200, 'Branch updated successfully', branch);
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') return failure(res, 409, 'Branch code already exists for this hotel');
    console.error('[updateBranch]', error);
    return failure(res, 500, 'Unable to update branch');
  }
};

const listFloors = async (req, res) => {
  try {
    const where = {};
    if (req.query.branch_id !== undefined) {
      const branchId = parseId(req.query.branch_id);
      if (!branchId) return failure(res, 400, 'branch_id must be a positive integer');
      where.branch_id = branchId;
    }
    const floors = await Floor.findAll({
      where,
      include: [{ model: Branch, as: 'branch', attributes: ['id', 'name', 'code'] }],
      order: [['branch_id', 'ASC'], ['floor_number', 'ASC']],
    });
    return success(res, 200, 'Floors fetched successfully', floors);
  } catch (error) {
    console.error('[listFloors]', error);
    return failure(res, 500, 'Unable to load floors');
  }
};

const createFloor = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { branch_id, name, floor_number, is_active = true } = req.body || {};
    const branchId = parseId(branch_id);
    const floorNumber = Number(floor_number);
    if (!branchId || !String(name || '').trim() || !Number.isInteger(floorNumber)) {
      await transaction.rollback();
      return failure(res, 400, 'branch_id, name, and integer floor_number are required');
    }
    const branch = await Branch.findByPk(branchId, { transaction });
    if (!branch) {
      await transaction.rollback();
      return failure(res, 404, 'Branch not found');
    }
    const floor = await Floor.create({ branch_id: branchId, name: String(name).trim(), floor_number: floorNumber, is_active: parseBoolean(is_active) }, { transaction });
    await transaction.commit();
    return success(res, 201, 'Floor created successfully', floor);
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    if (error.name === 'SequelizeUniqueConstraintError') return failure(res, 409, 'That floor number already exists for this branch');
    console.error('[createFloor]', error);
    return failure(res, 500, 'Unable to create floor');
  }
};

const updateFloor = async (req, res) => {
  try {
    const floorId = parseId(req.params.id);
    if (!floorId) return failure(res, 400, 'Floor id must be a positive integer');
    const floor = await Floor.findByPk(floorId);
    if (!floor) return failure(res, 404, 'Floor not found');
    const changes = {};
    if (req.body?.name !== undefined) changes.name = String(req.body.name).trim();
    if (req.body?.floor_number !== undefined) changes.floor_number = Number(req.body.floor_number);
    if (req.body?.is_active !== undefined) changes.is_active = parseBoolean(req.body.is_active);
    await floor.update(changes);
    return success(res, 200, 'Floor updated successfully', floor);
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') return failure(res, 409, 'That floor number already exists for this branch');
    console.error('[updateFloor]', error);
    return failure(res, 500, 'Unable to update floor');
  }
};

const listRooms = async (req, res) => {
  try {
    const where = {};
    for (const key of ['branch_id', 'floor_id']) {
      if (req.query[key] !== undefined) {
        const id = parseId(req.query[key]);
        if (!id) return failure(res, 400, `${key} must be a positive integer`);
        where[key] = id;
      }
    }
    const rooms = await Room.findAll({
      where,
      include: [
        { model: RoomType, as: 'room_type', attributes: ['id', 'name', 'price_per_night', 'max_guest'] },
        { model: Branch, as: 'branch', attributes: ['id', 'name', 'code'] },
        { model: Floor, as: 'floor_record', attributes: ['id', 'name', 'floor_number'] },
      ],
      order: [['room_number', 'ASC']],
    });
    return success(res, 200, 'Rooms fetched successfully', rooms);
  } catch (error) {
    console.error('[listRooms]', error);
    return failure(res, 500, 'Unable to load rooms');
  }
};

const getRoom = async (req, res) => {
  try {
    const roomId = parseId(req.params.id);
    if (!roomId) return failure(res, 400, 'Room id must be a positive integer');
    const room = await Room.findByPk(roomId, {
      include: [
        { model: RoomType, as: 'room_type' },
        { model: Branch, as: 'branch', attributes: ['id', 'name', 'code'] },
        { model: Floor, as: 'floor_record', attributes: ['id', 'name', 'floor_number'] },
      ],
    });
    if (!room) return failure(res, 404, 'Room not found');
    return success(res, 200, 'Room fetched successfully', room);
  } catch (error) {
    console.error('[getRoom]', error);
    return failure(res, 500, 'Unable to load room');
  }
};

const createRoom = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { room_number, room_type_id, branch_id, floor_id, floor, status = 'Available', operational_status = 'ACTIVE', housekeeping_status = 'CLEAN', description } = req.body || {};
    const roomTypeId = parseId(room_type_id);
    const branchId = parseId(branch_id);
    const floorId = parseId(floor_id);
    if (!String(room_number || '').trim() || !roomTypeId) {
      await transaction.rollback();
      return failure(res, 400, 'room_number and room_type_id are required');
    }
    const roomType = await RoomType.findByPk(roomTypeId, { transaction });
    if (!roomType) {
      await transaction.rollback();
      return failure(res, 404, 'Room type not found');
    }
    let resolvedBranchId = branchId;
    if (branchId && !(await Branch.findByPk(branchId, { transaction }))) {
      await transaction.rollback();
      return failure(res, 404, 'Branch not found');
    }
    if (floorId) {
      const floorRecord = await Floor.findByPk(floorId, { transaction });
      if (!floorRecord) {
        await transaction.rollback();
        return failure(res, 404, 'Floor not found');
      }
      if (resolvedBranchId && resolvedBranchId !== floorRecord.branch_id) {
        await transaction.rollback();
        return failure(res, 400, 'floor_id must belong to branch_id');
      }
      resolvedBranchId = floorRecord.branch_id;
    }
    const room = await Room.create({ room_number: String(room_number).trim(), room_type_id: roomTypeId, branch_id: resolvedBranchId, floor_id: floorId, floor: floor === undefined ? null : floor, status, operational_status, housekeeping_status, description }, { transaction });
    await transaction.commit();
    return success(res, 201, 'Room created successfully', room);
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    console.error('[createRoom]', error);
    return failure(res, 500, 'Unable to create room');
  }
};

const updateRoom = async (req, res) => {
  try {
    const roomId = parseId(req.params.id);
    if (!roomId) return failure(res, 400, 'Room id must be a positive integer');
    const room = await Room.findByPk(roomId);
    if (!room) return failure(res, 404, 'Room not found');
    const allowed = ['room_number', 'room_type_id', 'branch_id', 'floor_id', 'floor', 'status', 'operational_status', 'housekeeping_status', 'description'];
    const changes = Object.fromEntries(Object.entries(req.body || {}).filter(([key]) => allowed.includes(key)));
    for (const key of ['room_type_id', 'branch_id', 'floor_id']) {
      if (changes[key] !== undefined && changes[key] !== null && !parseId(changes[key])) return failure(res, 400, `${key} must be a positive integer`);
    }
    await room.update(changes);
    return success(res, 200, 'Room updated successfully', room);
  } catch (error) {
    console.error('[updateRoom]', error);
    return failure(res, 500, 'Unable to update room');
  }
};

const getAvailability = async (req, res) => {
  try {
    const checkIn = new Date(req.query.check_in);
    const checkOut = new Date(req.query.check_out);
    if (Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime()) || checkIn >= checkOut) return failure(res, 400, 'check_in and check_out must be valid dates with checkout after check-in');

    const rooms = await Room.findAll({
      include: [
        { model: RoomType, as: 'room_type', attributes: ['id', 'name', 'price_per_night', 'max_guest'] },
        {
          model: ReservationDetail,
          as: 'reservation_details',
          required: false,
          include: [{ model: Reservation, as: 'reservation', required: true, where: { check_in_date: { [Op.lt]: checkOut }, check_out_date: { [Op.gt]: checkIn }, status: { [Op.notIn]: ['Cancelled', 'CANCELLED', 'Checked Out', 'COMPLETED'] } }, attributes: ['id', 'status', 'check_in_date', 'check_out_date'] }],
        },
      ],
      order: [['room_number', 'ASC']],
    });
    return success(res, 200, 'Room availability fetched successfully', rooms.map((room) => {
      const value = room.toJSON();
      return { ...value, available: (value.reservation_details || []).length === 0 && value.operational_status !== 'OUT_OF_SERVICE' && value.operational_status !== 'OUT_OF_ORDER' };
    }));
  } catch (error) {
    console.error('[getAvailability]', error);
    return failure(res, 500, 'Unable to calculate room availability');
  }
};

module.exports = { listHotels, createHotel, listBranches, createBranch, getBranch, updateBranch, listFloors, createFloor, updateFloor, listRooms, getRoom, createRoom, updateRoom, getAvailability };
