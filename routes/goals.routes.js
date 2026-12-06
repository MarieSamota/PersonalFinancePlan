const express = require("express");
const controller = require("../controllers/goals.controller");
const { validateBody, validateQuery } = require("../middleware/validate");
const validateId = require("../middleware/validateId");
const methodNotAllowed = require("../middleware/methodNotAllowed");
const {
  goalCreateSchema,
  goalUpdateSchema,
  contributionCreateSchema,
  contributionUpdateSchema,
  tagSchema,
  goalQuerySchema,
} = require("../validators/goal.schema");

const router = express.Router();

router.param("id", validateId);
router.param("contributionId", validateId);

router
  .route("/")
  .get(validateQuery(goalQuerySchema), controller.getAll)
  .post(validateBody(goalCreateSchema), controller.create)
  .all(methodNotAllowed("GET", "POST"));

router.route("/stats").get(controller.stats).all(methodNotAllowed("GET"));

router
  .route("/:id")
  .get(controller.getOne)
  .put(validateBody(goalUpdateSchema), controller.update)
  .delete(controller.remove)
  .all(methodNotAllowed("GET", "PUT", "DELETE"));

router
  .route("/:id/contributions")
  .post(validateBody(contributionCreateSchema), controller.addContribution)
  .all(methodNotAllowed("POST"));

router
  .route("/:id/contributions/:contributionId")
  .patch(validateBody(contributionUpdateSchema), controller.updateContribution)
  .delete(controller.removeContribution)
  .all(methodNotAllowed("PATCH", "DELETE"));

router
  .route("/:id/tags")
  .post(validateBody(tagSchema), controller.addTag)
  .all(methodNotAllowed("POST"));

router
  .route("/:id/tags/:tag")
  .delete(controller.removeTag)
  .all(methodNotAllowed("DELETE"));

module.exports = router;
