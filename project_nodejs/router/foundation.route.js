const express = require('express');
const { validate_token } = require('../middlewares/auth');
const { requireRole } = require('../middlewares/requireRole');
const {
  listHotels,
  createHotel,
  listBranches,
  createBranch,
  getBranch,
  updateBranch,
  listFloors,
  createFloor,
  updateFloor,
  listRooms,
  getRoom,
  createRoom,
  updateRoom,
  getAvailability,
} = require('../controllers/foundation.controller');

const foundationRoute = (app) => {
  const router = express.Router();
  const authenticated = validate_token();
  const propertyManager = requireRole('Super Admin', 'Admin', 'Hotel Admin', 'Hotel Manager');

  router.get('/hotels', authenticated, listHotels);
  router.post('/hotels', authenticated, propertyManager, createHotel);
  router.get('/branches', authenticated, listBranches);
  router.post('/branches', authenticated, propertyManager, createBranch);
  router.get('/branches/:id', authenticated, getBranch);
  router.patch('/branches/:id', authenticated, propertyManager, updateBranch);
  router.get('/floors', authenticated, listFloors);
  router.post('/floors', authenticated, propertyManager, createFloor);
  router.patch('/floors/:id', authenticated, propertyManager, updateFloor);
  router.get('/rooms/availability', authenticated, getAvailability);
  router.get('/rooms', authenticated, listRooms);
  router.get('/rooms/:id', authenticated, getRoom);
  router.post('/rooms', authenticated, propertyManager, createRoom);
  router.patch('/rooms/:id', authenticated, propertyManager, updateRoom);

  app.use('/api/v1', router);
};

module.exports = foundationRoute;
