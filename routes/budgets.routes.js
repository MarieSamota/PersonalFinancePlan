const express = require("express");
const controller = require("../controllers/budgets.controller");
const schema = require("../validators/budget.schema");
const { validateBody, validateQuery } = require("../middleware/validate");
const validateId = require("../middleware/validateId");
const methodNotAllowed = require("../middleware/methodNotAllowed");
const addSyncRoutes = require("./sync.routes");
const makeSync = require("../controllers/sync.controller");
const { Budget } = require("../models/index");

const router = express.Router();

router.param("id", validateId);

addSyncRoutes(
  router,
  makeSync({
    Model: Budget,
    resource: "budgets",
    notFound: "Бюджет не найден",
    owned: true,
  }),
  schema.replace,
);

/**
 * @openapi
 * tags:
 *   - name: Budgets
 *     description: Месячные лимиты расходов по категориям
 * components:
 *   schemas:
 *     Budget:
 *       type: object
 *       properties:
 *         id: { type: integer, example: 1 }
 *         category: { type: string, example: Продукты }
 *         limitAmount: { type: number, example: 300 }
 *         month: { type: string, example: "2026-11" }
 *         ownerId:
 *           type: integer
 *           nullable: true
 *           description: null – общая запись, номер – личная запись этого пользователя
 *           example: null
 *         version: { type: integer, example: 1 }
 *         createdAt: { type: string, format: date-time }
 *         updatedAt: { type: string, format: date-time }
 *     BudgetInput:
 *       type: object
 *       required: [category, limitAmount, month]
 *       additionalProperties: false
 *       description: Пара «категория + месяц» уникальна без учёта регистра
 *       properties:
 *         category:
 *           type: string
 *           maxLength: 50
 *           description: Не пустая, хотя бы одна буква
 *           example: Кафе
 *         limitAmount:
 *           type: number
 *           minimum: 0.01
 *           maximum: 9999999999999.99
 *           description: Больше нуля, не больше двух знаков после точки
 *           example: 100
 *         month:
 *           type: string
 *           pattern: '^\d{4}-(0[1-9]|1[0-2])$'
 *           description: Месяц в формате ГГГГ-ММ
 *           example: "2026-11"
 *     BudgetCreate:
 *       allOf:
 *         - $ref: '#/components/schemas/BudgetInput'
 *         - type: object
 *           properties:
 *             personal:
 *               type: boolean
 *               default: false
 *               description: true – личная запись автора запроса; false – общая, её может создать только главный пользователь
 *               example: false
 *     BudgetReplace:
 *       allOf:
 *         - $ref: '#/components/schemas/BudgetInput'
 *         - type: object
 *           required: [version]
 *           properties:
 *             version:
 *               type: integer
 *               minimum: 1
 *               description: Версия, полученная при чтении записи
 *               example: 1
 *     BudgetPatch:
 *       type: object
 *       required: [version]
 *       minProperties: 2
 *       additionalProperties: false
 *       description: Только изменяемые поля и version
 *       properties:
 *         category: { type: string, maxLength: 50 }
 *         limitAmount: { type: number, example: 350 }
 *         month: { type: string, example: "2026-12" }
 *         version: { type: integer, minimum: 1, example: 1 }
 */

/**
 * @openapi
 * /budgets:
 *   get:
 *     tags: [Budgets]
 *     summary: Список бюджетов с фильтром, поиском и сортировкой
 *     parameters:
 *       - name: month
 *         in: query
 *         description: Фильтр по месяцу (ГГГГ-ММ)
 *         schema: { type: string, example: "2026-11" }
 *       - $ref: '#/components/parameters/Search'
 *       - name: sort
 *         in: query
 *         description: Поле сортировки
 *         schema: { type: string, enum: [id, month, category, limitAmount], default: id }
 *       - $ref: '#/components/parameters/Order'
 *     responses:
 *       200:
 *         description: Массив бюджетов (может быть пустым)
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Budget' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       500: { $ref: '#/components/responses/ServerError' }
 *   post:
 *     tags: [Budgets]
 *     summary: Создать бюджет
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/BudgetCreate' }
 *     responses:
 *       201:
 *         description: Бюджет создан
 *         headers:
 *           Location:
 *             description: Адрес созданной записи
 *             schema: { type: string, example: /api/v1/budgets/4 }
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Budget' }
 *       400:
 *         description: Ошибка в полях тела или некорректный JSON
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ValidationError' }
 *             example:
 *               error: Ошибка валидации
 *               details:
 *                 - field: month
 *                   message: Поле month должно быть месяцем в формате ГГГГ-ММ
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       409:
 *         description: Бюджет на эту категорию в этом месяце уже есть
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { error: Бюджет на эту категорию в этом месяце уже существует }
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
 * /budgets/{id}:
 *   get:
 *     tags: [Budgets]
 *     summary: Получить бюджет по id
 *     parameters:
 *       - $ref: '#/components/parameters/Id'
 *     responses:
 *       200:
 *         description: Бюджет
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Budget' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       500: { $ref: '#/components/responses/ServerError' }
 *   put:
 *     tags: [Budgets]
 *     summary: Полностью заменить бюджет
 *     description: Нужно прислать все поля и version.
 *     parameters:
 *       - $ref: '#/components/parameters/Id'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/BudgetReplace' }
 *     responses:
 *       200:
 *         description: Бюджет заменён, version увеличена на 1
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Budget' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409:
 *         description: Запись изменена другим пользователем или такой бюджет уже есть
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       413: { $ref: '#/components/responses/PayloadTooLarge' }
 *       503: { $ref: '#/components/responses/LogUnavailable' }
 *       500: { $ref: '#/components/responses/ServerError' }
 *   patch:
 *     tags: [Budgets]
 *     summary: Частично изменить бюджет
 *     description: Меняются только присланные поля. Обязательны version и хотя бы одно изменяемое поле.
 *     parameters:
 *       - $ref: '#/components/parameters/Id'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/BudgetPatch' }
 *     responses:
 *       200:
 *         description: Бюджет изменён, version увеличена на 1
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Budget' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409:
 *         description: Запись изменена другим пользователем или такой бюджет уже есть
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       413: { $ref: '#/components/responses/PayloadTooLarge' }
 *       503: { $ref: '#/components/responses/LogUnavailable' }
 *       500: { $ref: '#/components/responses/ServerError' }
 *   delete:
 *     tags: [Budgets]
 *     summary: Удалить бюджет
 *     parameters:
 *       - $ref: '#/components/parameters/Id'
 *       - name: version
 *         in: query
 *         description: Версия, которую видел пользователь. Если запись с тех пор изменили, она не удаляется (409)
 *         schema: { type: integer, minimum: 1, example: 1 }
 *     responses:
 *       204:
 *         description: Бюджет удалён, тело ответа пустое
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
