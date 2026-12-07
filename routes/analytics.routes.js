const express = require("express");
const controller = require("../controllers/analytics.controller");
const { validateQuery } = require("../middleware/validate");
const methodNotAllowed = require("../middleware/methodNotAllowed");
const { analyticsQuerySchema } = require("../validators/analytics.schema");

const router = express.Router();

router
  .route("/")
  .get(validateQuery(analyticsQuerySchema), controller.summary)
  .all(methodNotAllowed("GET"));

module.exports = router;
