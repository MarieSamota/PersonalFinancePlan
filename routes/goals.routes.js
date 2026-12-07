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
  joinSchema,
  itemCreateSchema,
  itemUpdateSchema,
  buySchema,
  goalQuerySchema,
  messagesQuerySchema,
} = require("../validators/goal.schema");

const router = express.Router();

router.param("id", validateId);
router.param("contributionId", validateId);
router.param("itemId", validateId);

router
  .route("/")
  .get(validateQuery(goalQuerySchema), controller.getAll)
  .post(validateBody(goalCreateSchema), controller.create)
  .all(methodNotAllowed("GET", "POST"));

router.route("/stats").get(controller.stats).all(methodNotAllowed("GET"));

router
  .route("/join")
  .post(validateBody(joinSchema), controller.join)
  .all(methodNotAllowed("POST"));

router
  .route("/:id")
  .get(controller.getOne)
  .put(validateBody(goalUpdateSchema), controller.update)
  .delete(controller.remove)
  .all(methodNotAllowed("GET", "PUT", "DELETE"));

router
  .route("/:id/leave")
  .post(controller.leave)
  .all(methodNotAllowed("POST"));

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

router
  .route("/:id/items")
  .post(validateBody(itemCreateSchema), controller.addItem)
  .all(methodNotAllowed("POST"));

router
  .route("/:id/items/:itemId")
  .patch(validateBody(itemUpdateSchema), controller.updateItem)
  .delete(controller.removeItem)
  .all(methodNotAllowed("PATCH", "DELETE"));

router
  .route("/:id/items/:itemId/buy")
  .post(validateBody(buySchema), controller.buyItem)
  .delete(controller.unbuyItem)
  .all(methodNotAllowed("POST", "DELETE"));

router
  .route("/:id/messages")
  .get(validateQuery(messagesQuerySchema), controller.messages)
  .all(methodNotAllowed("GET"));

module.exports = router;
