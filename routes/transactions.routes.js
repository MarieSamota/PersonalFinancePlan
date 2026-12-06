const express = require("express");
const controller = require("../controllers/transactions.controller");
const { validateBody, validateQuery } = require("../middleware/validate");
const validateId = require("../middleware/validateId");
const methodNotAllowed = require("../middleware/methodNotAllowed");
const {
  transactionSchema,
  transactionQuerySchema,
} = require("../validators/transaction.schema");

const router = express.Router();

router.param("id", validateId);

router
  .route("/")
  .get(validateQuery(transactionQuerySchema), controller.getAll)
  .post(validateBody(transactionSchema), controller.create)
  .all(methodNotAllowed("GET", "POST"));

router
  .route("/:id")
  .get(controller.getOne)
  .put(validateBody(transactionSchema), controller.update)
  .delete(controller.remove)
  .all(methodNotAllowed("GET", "PUT", "DELETE"));

module.exports = router;
