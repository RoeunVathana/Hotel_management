const { body } = require("express-validator");
const {
  getAllUsers,
  registerUser,
  updateUser,
  deleteUser,
  LoginUser,
  getCurrentUser,
  updateUserStatus,
  updateUserRoles,
} = require("../controllers/user.controller");
const { validateCheck } = require("../middlewares/logError");
const { uploadAny } = require("../uploads/upload");
const { validate_token } = require("../middlewares/auth");
const { requireRole } = require("../middlewares/requireRole");
const rateLimit = require("express-rate-limit");
const { beginGoogleLogin, googleCallback, exchangeGoogleCode } = require("../controllers/googleAuth.controller");

const userValidation = [
  body("username")
    .notEmpty()
    .withMessage("Username is required"),

  body("password")
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters long"),

  body("first_name")
    .notEmpty()
    .withMessage("First name is required"),

  body("last_name")
    .notEmpty()
    .withMessage("Last name is required"),

  body("gender")
    .notEmpty()
    .withMessage("Gender is required"),

  body("phone")
    .notEmpty()
    .withMessage("Phone is required"),

];

const userUpdateValidation = [
  body("username").optional().trim().notEmpty().withMessage("Username cannot be empty"),
  body("password").optional().isLength({ min: 8 }).withMessage("Password must be at least 8 characters long"),
];

const authenticated = validate_token();
const securityAdmin = requireRole("Super Admin", "Admin", "Hotel Admin");
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, message: "Too many login attempts. Try again later", data: null },
});
const registrationGuard = (req, res, next) => {
  if (String(process.env.ALLOW_PUBLIC_REGISTRATION || "false").toLowerCase() === "true") {
    return next();
  }

  return authenticated(req, res, () => securityAdmin(req, res, next));
};

const UserRouter = (app) => {
  app.get("/api/user/google", beginGoogleLogin);
  app.get("/api/user/google/callback", googleCallback);
  app.post("/api/user/google/exchange", exchangeGoogleCode);
  app.get("/api/user", authenticated, securityAdmin, getAllUsers);
  app.get("/api/user/me", authenticated, getCurrentUser);
  app.post("/api/user", registrationGuard, uploadAny, userValidation, validateCheck, registerUser);
  app.put("/api/user/:id", authenticated, securityAdmin, uploadAny, userUpdateValidation, validateCheck, updateUser);
  app.patch("/api/user/:id/status", authenticated, securityAdmin, updateUserStatus);
  app.put("/api/user/:id/roles", authenticated, securityAdmin, updateUserRoles);
  app.delete("/api/user/:id", authenticated, securityAdmin, deleteUser);
  app.post("/api/user/login", loginLimiter, LoginUser);
};

module.exports = UserRouter;
