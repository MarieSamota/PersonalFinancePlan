const express = require("express");
const controller = require("../controllers/auth.controller");
const { validateBody } = require("../middleware/validate");
const methodNotAllowed = require("../middleware/methodNotAllowed");
const { credentialsSchema } = require("../validators/auth.schema");

const router = express.Router();

router
  .route("/register")
  .post(validateBody(credentialsSchema), controller.register)
  .all(methodNotAllowed("POST"));

router
  .route("/login")
  .post(validateBody(credentialsSchema), controller.login)
  .all(methodNotAllowed("POST"));

router
  .route("/verify-email/:token")
  .get(controller.verifyEmail)
  .all(methodNotAllowed("GET"));

module.exports = router;
