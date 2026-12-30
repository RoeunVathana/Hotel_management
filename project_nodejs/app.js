require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');

const app = express();
const frontendOrigins = (process.env.FRONTEND_ORIGIN || 'http://localhost:5173').split(',').map((value) => value.trim());

app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  credentials: true,
  origin(origin, callback) {
    if (!origin || frontendOrigins.includes('*') || frontendOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin is not allowed by CORS'));
  },
}));
app.use(cookieParser());
app.use(express.json({ limit: process.env.JSON_BODY_LIMIT || '1mb' }));
app.use(express.urlencoded({ extended: true, limit: process.env.URLENCODED_BODY_LIMIT || '1mb' }));
app.use('/image', express.static(path.join(__dirname, './public/image')));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.API_RATE_LIMIT || 300),
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: (req) => req.path === '/health',
});
app.use('/api/v1', apiLimiter);

app.get('/api/health', (req, res) => res.json({ success: true, message: 'API is healthy', data: { service: 'project_nodejs', timestamp: new Date().toISOString() } }));

const openApiDocument = {
  openapi: '3.0.3',
  info: { title: 'Project Hotel API', version: '1.0.0', description: 'Phase 1 hotel management foundation API.' },
  servers: [{ url: 'http://localhost:3000' }],
  components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } },
  paths: {
    '/api/health': { get: { summary: 'Health check', responses: { 200: { description: 'Healthy' } } } },
    '/api/v1/hotels': {
      get: { summary: 'List hotels', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Hotel list' } } },
      post: { summary: 'Create a hotel', security: [{ bearerAuth: [] }], responses: { 201: { description: 'Created' }, 403: { description: 'Forbidden' } } },
    },
    '/api/v1/branches': {
      get: { summary: 'List branches', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Branch list' } } },
      post: { summary: 'Create a branch', security: [{ bearerAuth: [] }], responses: { 201: { description: 'Created' }, 403: { description: 'Forbidden' } } },
    },
    '/api/v1/floors': {
      get: { summary: 'List floors', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Floor list' } } },
      post: { summary: 'Create a floor', security: [{ bearerAuth: [] }], responses: { 201: { description: 'Created' }, 403: { description: 'Forbidden' } } },
    },
    '/api/v1/rooms': {
      get: { summary: 'List foundation rooms', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Room list' } } },
      post: { summary: 'Create a room', security: [{ bearerAuth: [] }], responses: { 201: { description: 'Created' }, 403: { description: 'Forbidden' } } },
    },
    '/api/v1/rooms/{id}': {
      get: { summary: 'Get one foundation room', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Room details' }, 404: { description: 'Not found' } } },
      patch: { summary: 'Update one foundation room', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Updated' }, 403: { description: 'Forbidden' } } },
    },
    '/api/v1/rooms/availability': { get: { summary: 'Calculate room availability for an interval', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Availability list' } } } },
  },
};
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

const UserRouter = require('./router/user.route');
UserRouter(app);
require('./router/role.route')(app);
require('./router/permission.route')(app);
require('./router/permissionGroup.route')(app);
require('./router/userSentOtp.route')(app);
require('./router/roomType.route')(app);
require('./router/room.route')(app);
require('./router/service.route')(app);
require('./router/serviceOrder.route')(app);
require('./router/dashboard.route')(app);
require('./router/publicHotel.route')(app);
require('./router/reservation.route')(app);
require('./router/payment.route')(app);
require('./router/checkOut.route')(app);
require('./router/checkIn.route')(app);
require('./router/employee.route')(app);
require('./router/customer.route')(app);
require('./router/customerSentOtp.route')(app);
require('./router/staff.route')(app);
require('./router/staffRoom.route')(app);
require('./router/reservationDetail.route')(app);
require('./router/khqr.route')(app);
require('./router/foundation.route')(app);

app.use((error, req, res, next) => {
  console.error('[unhandled-request-error]', error);
  if (res.headersSent) return next(error);
  return res.status(error.status || 500).json({ success: false, message: error.status ? error.message : 'Internal server error', data: null });
});

module.exports = app;
