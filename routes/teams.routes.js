const express = require("express");
const controller = require("../controllers/teams.controller");
const { validateBody } = require("../middleware/validate");
const validateId = require("../middleware/validateId");
const methodNotAllowed = require("../middleware/methodNotAllowed");
const { teamSchema, joinSchema } = require("../validators/team.schema");

const router = express.Router();

router.param("id", validateId);
router.param("userId", validateId);

router
  .route("/")
  .get(controller.getAll)
  .post(validateBody(teamSchema), controller.create)
  .all(methodNotAllowed("GET", "POST"));

router
  .route("/join")
  .post(validateBody(joinSchema), controller.join)
  .all(methodNotAllowed("POST"));

router
  .route("/:id")
  .get(controller.getOne)
  .patch(validateBody(teamSchema), controller.update)
  .delete(controller.remove)
  .all(methodNotAllowed("GET", "PATCH", "DELETE"));

router
  .route("/:id/members/:userId")
  .delete(controller.removeMember)
  .all(methodNotAllowed("DELETE"));

router
  .route("/:id/transactions")
  .get(controller.transactions)
  .all(methodNotAllowed("GET"));

module.exports = router;
