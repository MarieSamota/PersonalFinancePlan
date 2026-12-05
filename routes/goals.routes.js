const express = require("express");
const controller = require("../controllers/goals.controller");
const schema = require("../validators/goal.schema");
const { validateBody, validateQuery } = require("../middleware/validate");
const validateId = require("../middleware/validateId");
const methodNotAllowed = require("../middleware/methodNotAllowed");
const addSyncRoutes = require("./sync.routes");
const makeSync = require("../controllers/sync.controller");
const { Goal } = require("../models/index");

const router = express.Router();

router.param("id", validateId);

addSyncRoutes(
  router,
  makeSync({
    Model: Goal,
    resource: "goals",
    notFound: "Цель не найдена",
    owned: true,
  }),
  schema.replace,
);

/**
 * @openapi
 * tags:
 *   - name: Goals
 *     description: Цели накоплений
 * components:
 *   schemas:
 *     Goal:
 *       type: object
 *       properties:
 *         id: { type: integer, example: 1 }
 *         title: { type: string, example: Ноутбук }
 *         targetAmount: { type: number, example: 2500 }
 *         savedAmount: { type: number, example: 800 }
 *         deadline: { type: string, format: date, nullable: true, example: "2027-06-01" }
 *         ownerId:
 *           type: integer
 *           nullable: true
 *           description: null – общая запись, номер – личная запись этого пользователя
 *           example: null
 *         version: { type: integer, example: 1 }
 *         createdAt: { type: string, format: date-time }
 *         updatedAt: { type: string, format: date-time }
 *     GoalInput:
 *       type: object
 *       required: [title, targetAmount]
 *       additionalProperties: false
 *       description: savedAmount не может быть больше targetAmount
 *       properties:
 *         title:
 *           type: string
 *           maxLength: 50
 *           description: Не пустое, хотя бы одна буква
 *           example: Велосипед
 *         targetAmount:
 *           type: number
 *           minimum: 0.01
 *           maximum: 9999999999999.99
 *           description: Больше нуля, не больше двух знаков после точки
 *           example: 900
 *         savedAmount:
 *           type: number
 *           minimum: 0
 *           maximum: 9999999999999.99
 *           description: По умолчанию 0
 *           example: 150
 *         deadline:
 *           type: string
 *           format: date
 *           nullable: true
 *           description: ГГГГ-ММ-ДД или null, по умолчанию null
 *           example: "2027-05-01"
 *     GoalCreate:
 *       allOf:
 *         - $ref: '#/components/schemas/GoalInput'
 *         - type: object
 *           properties:
 *             personal:
 *               type: boolean
 *               default: false
 *               description: true – личная запись автора запроса; false – общая, её может создать только главный пользователь
 *               example: false
 *     GoalReplace:
 *       allOf:
 *         - $ref: '#/components/schemas/GoalInput'
 *         - type: object
 *           required: [version]
 *           properties:
 *             version:
 *               type: integer
 *               minimum: 1
 *               description: Версия, полученная при чтении записи
 *               example: 1
 *     GoalPatch:
 *       type: object
 *       required: [version]
 *       minProperties: 2
 *       additionalProperties: false
 *       description: Только изменяемые поля и version. Итоговый savedAmount сравнивается с итоговым targetAmount с учётом значений из базы.
 *       properties:
 *         title: { type: string, maxLength: 50 }
 *         targetAmount: { type: number }
 *         savedAmount: { type: number, example: 1000 }
 *         deadline: { type: string, format: date, nullable: true }
 *         version: { type: integer, minimum: 1, example: 1 }
 */

/**
 * @openapi
 * /goals:
 *   get:
 *     tags: [Goals]
 *     summary: Список целей с поиском и сортировкой
 *     parameters:
 *       - $ref: '#/components/parameters/Search'
 *       - name: sort
 *         in: query
 *         description: Поле сортировки
 *         schema: { type: string, enum: [id, title, targetAmount, savedAmount, deadline], default: id }
 *       - $ref: '#/components/parameters/Order'
 *     responses:
 *       200:
 *         description: Массив целей (может быть пустым)
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Goal' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       500: { $ref: '#/components/responses/ServerError' }
 *   post:
 *     tags: [Goals]
 *     summary: Создать цель
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/GoalCreate' }
 *     responses:
 *       201:
 *         description: Цель создана
 *         headers:
 *           Location:
 *             description: Адрес созданной записи
 *             schema: { type: string, example: /api/v1/goals/4 }
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Goal' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       413: { $ref: '#/components/responses/PayloadTooLarge' }
 *       503: { $ref: '#/components/responses/LogUnavailable' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router
  .route("/")
  .get(validateQuery(schema.query), controller.getAll)
  .post(validateBody(schema.create), controller.create)
  .all(methodNotAllowed("GET", "POST"));

/**
 * @openapi
 * /goals/{id}:
 *   get:
 *     tags: [Goals]
 *     summary: Получить цель по id
 *     parameters:
 *       - $ref: '#/components/parameters/Id'
 *     responses:
 *       200:
 *         description: Цель
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Goal' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       500: { $ref: '#/components/responses/ServerError' }
 *   put:
 *     tags: [Goals]
 *     summary: Полностью заменить цель
 *     description: Нужно прислать title, targetAmount и version. Если savedAmount или deadline не прислать, они сбрасываются в 0 и null.
 *     parameters:
 *       - $ref: '#/components/parameters/Id'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/GoalReplace' }
 *     responses:
 *       200:
 *         description: Цель заменена, version увеличена на 1
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Goal' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409: { $ref: '#/components/responses/Conflict' }
 *       413: { $ref: '#/components/responses/PayloadTooLarge' }
 *       503: { $ref: '#/components/responses/LogUnavailable' }
 *       500: { $ref: '#/components/responses/ServerError' }
 *   patch:
 *     tags: [Goals]
 *     summary: Частично изменить цель
 *     description: Меняются только присланные поля. Обязательны version и хотя бы одно изменяемое поле.
 *     parameters:
 *       - $ref: '#/components/parameters/Id'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/GoalPatch' }
 *     responses:
 *       200:
 *         description: Цель изменена, version увеличена на 1
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Goal' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409: { $ref: '#/components/responses/Conflict' }
 *       413: { $ref: '#/components/responses/PayloadTooLarge' }
 *       503: { $ref: '#/components/responses/LogUnavailable' }
 *       500: { $ref: '#/components/responses/ServerError' }
 *   delete:
 *     tags: [Goals]
 *     summary: Удалить цель
 *     parameters:
 *       - $ref: '#/components/parameters/Id'
 *       - name: version
 *         in: query
 *         description: Версия, которую видел пользователь. Если запись с тех пор изменили, она не удаляется (409)
 *         schema: { type: integer, minimum: 1, example: 1 }
 *     responses:
 *       204:
 *         description: Цель удалена, тело ответа пустое
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409:
 *         description: Запись изменена после того, как пользователь её открыл
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { error: Запись изменена другим пользователем после того, как вы её открыли. Посмотрите изменения и повторите удаление }
 *       503: { $ref: '#/components/responses/LogUnavailable' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router
  .route("/:id")
  .get(controller.getOne)
  .put(validateBody(schema.replace), controller.replace)
  .patch(validateBody(schema.patch), controller.patch)
  .delete(validateQuery(schema.remove), controller.remove)
  .all(methodNotAllowed("GET", "PUT", "PATCH", "DELETE"));

module.exports = router;
