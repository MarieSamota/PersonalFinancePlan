const express = require("express");
const controller = require("../controllers/budgets.controller");
const { validateBody, validateQuery } = require("../middleware/validate");
const validateId = require("../middleware/validateId");
const methodNotAllowed = require("../middleware/methodNotAllowed");
const {
  budgetCreateSchema,
  budgetUpdateSchema,
  budgetQuerySchema,
} = require("../validators/budget.schema");

const router = express.Router();

router.param("id", validateId);

router
  .route("/")
  .get(validateQuery(budgetQuerySchema), controller.getAll)
  .post(validateBody(budgetCreateSchema), controller.create)
  .all(methodNotAllowed("GET", "POST"));

router
  .route("/:id")
  .get(controller.getOne)
  .put(validateBody(budgetUpdateSchema), controller.update)
  .delete(controller.remove)
  .all(methodNotAllowed("GET", "PUT", "DELETE"));

module.exports = router;
