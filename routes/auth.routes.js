const express = require("express");
const controller = require("../controllers/auth.controller");
const { validateBody } = require("../middleware/validate");
const methodNotAllowed = require("../middleware/methodNotAllowed");
const authMiddleware = require("../middleware/auth");
const authLimiter = require("../middleware/authLimiter");
const { loginSchema, registerSchema } = require("../validators/auth.schema");

const router = express.Router();

router
  .route("/register")
  .post(authLimiter, validateBody(registerSchema), controller.register)
  .all(methodNotAllowed("POST"));

router
  .route("/login")
  .post(authLimiter, validateBody(loginSchema), controller.login)
  .all(methodNotAllowed("POST"));

router
  .route("/profile")
  .get(authMiddleware, controller.profile)
  .all(methodNotAllowed("GET"));

router
  .route("/verify-email/:token")
  .get(authLimiter, controller.verifyEmail)
  .all(methodNotAllowed("GET"));

module.exports = router;
