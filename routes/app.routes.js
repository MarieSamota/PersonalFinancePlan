const express = require("express");
const controller = require("../controllers/app.controller");
const appAuth = require("../middleware/appAuth");

const router = express.Router();

router.get("/login", controller.login);

router.get("/", appAuth, controller.home);
router.get("/:resource", appAuth, controller.list);
router.get("/:resource/new", appAuth, controller.createForm);
router.get("/:resource/:id", appAuth, controller.item);
router.get("/:resource/:id/edit", appAuth, controller.editForm);

module.exports = router;
