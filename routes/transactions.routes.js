const express = require("express");
const controller = require("../controllers/transactions.controller");
const schema = require("../validators/transaction.schema");
const { validateBody, validateQuery } = require("../middleware/validate");
const validateId = require("../middleware/validateId");
const methodNotAllowed = require("../middleware/methodNotAllowed");
const addSyncRoutes = require("./sync.routes");
const makeSync = require("../controllers/sync.controller");
const { Transaction } = require("../models/index");

const router = express.Router();

router.param("id", validateId);

addSyncRoutes(
  router,
  makeSync({
    Model: Transaction,
    resource: "transactions",
    notFound: "Транзакция не найдена",
    owned: false,
  }),
  schema.replace,
);

/**
 * @openapi
 * tags:
 *   - name: Transactions
 *     description: Доходы и расходы
 * components:
 *   schemas:
 *     Transaction:
 *       type: object
 *       properties:
 *         id: { type: integer, example: 1 }
 *         amount: { type: number, example: 250 }
 *         type: { type: string, enum: [income, expense], example: income }
 *         category: { type: string, example: Поступления }
 *         date: { type: string, format: date, example: "2026-09-01" }
 *         description: { type: string, example: Стипендия }
 *         isRecurring: { type: boolean, example: true }
 *         version: { type: integer, example: 1 }
 *         createdAt: { type: string, format: date-time }
 *         updatedAt: { type: string, format: date-time }
 *     TransactionInput:
 *       type: object
 *       required: [amount, type, category]
 *       additionalProperties: false
 *       properties:
 *         amount:
 *           type: number
 *           minimum: 0.01
 *           maximum: 9999999999999.99
 *           description: Больше нуля, не больше двух знаков после точки
 *           example: 3500
 *         type: { type: string, enum: [income, expense], example: expense }
 *         category:
 *           type: string
 *           maxLength: 50
 *           description: Не пустая, хотя бы одна буква
 *           example: Кафе
 *         date:
 *           type: string
 *           format: date
 *           description: ГГГГ-ММ-ДД, по умолчанию сегодняшняя дата
 *           example: "2026-11-20"
 *         description:
 *           type: string
 *           maxLength: 50
 *           description: По умолчанию пустая строка
 *           example: Обед с другом
 *         isRecurring:
 *           type: boolean
 *           description: По умолчанию false
 *           example: false
 *     TransactionReplace:
 *       allOf:
 *         - $ref: '#/components/schemas/TransactionInput'
 *         - type: object
 *           required: [version]
 *           properties:
 *             version:
 *               type: integer
 *               minimum: 1
 *               description: Версия, полученная при чтении записи
 *               example: 1
 *     TransactionPatch:
 *       type: object
 *       required: [version]
 *       minProperties: 2
 *       additionalProperties: false
 *       description: Только изменяемые поля и version
 *       properties:
 *         amount: { type: number, example: 4000 }
 *         type: { type: string, enum: [income, expense] }
 *         category: { type: string, maxLength: 50 }
 *         date: { type: string, format: date }
 *         description: { type: string, maxLength: 50 }
 *         isRecurring: { type: boolean }
 *         version: { type: integer, minimum: 1, example: 1 }
 */

/**
 * @openapi
 * /transactions:
 *   get:
 *     tags: [Transactions]
 *     summary: Список транзакций с фильтрами, поиском и сортировкой
 *     parameters:
 *       - name: type
 *         in: query
 *         description: Фильтр по типу
 *         schema: { type: string, enum: [income, expense] }
 *       - name: category
 *         in: query
 *         description: Фильтр по категории (точное совпадение без учёта регистра)
 *         schema: { type: string, maxLength: 50 }
 *       - $ref: '#/components/parameters/Search'
 *       - name: sort
 *         in: query
 *         description: Поле сортировки
 *         schema: { type: string, enum: [id, date, amount, category], default: id }
 *       - $ref: '#/components/parameters/Order'
 *     responses:
 *       200:
 *         description: Массив транзакций (может быть пустым)
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Transaction' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       500: { $ref: '#/components/responses/ServerError' }
 *   post:
 *     tags: [Transactions]
 *     summary: Создать транзакцию
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/TransactionInput' }
 *     responses:
 *       201:
 *         description: Транзакция создана
 *         headers:
 *           Location:
 *             description: Адрес созданной записи
 *             schema: { type: string, example: /api/v1/transactions/4 }
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Transaction' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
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
 * /transactions/{id}:
 *   get:
 *     tags: [Transactions]
 *     summary: Получить транзакцию по id
 *     parameters:
 *       - $ref: '#/components/parameters/Id'
 *     responses:
 *       200:
 *         description: Транзакция
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Transaction' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       500: { $ref: '#/components/responses/ServerError' }
 *   put:
 *     tags: [Transactions]
 *     summary: Полностью заменить транзакцию
 *     description: Нужно прислать все обязательные поля и version. Необязательные поля, которых нет в запросе, сбрасываются к значениям по умолчанию.
 *     parameters:
 *       - $ref: '#/components/parameters/Id'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/TransactionReplace' }
 *     responses:
 *       200:
 *         description: Транзакция заменена, version увеличена на 1
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Transaction' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409: { $ref: '#/components/responses/Conflict' }
 *       413: { $ref: '#/components/responses/PayloadTooLarge' }
 *       503: { $ref: '#/components/responses/LogUnavailable' }
 *       500: { $ref: '#/components/responses/ServerError' }
 *   patch:
 *     tags: [Transactions]
 *     summary: Частично изменить транзакцию
 *     description: Меняются только присланные поля, остальные остаются прежними. Обязательны version и хотя бы одно изменяемое поле.
 *     parameters:
 *       - $ref: '#/components/parameters/Id'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/TransactionPatch' }
 *     responses:
 *       200:
 *         description: Транзакция изменена, version увеличена на 1
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Transaction' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409: { $ref: '#/components/responses/Conflict' }
 *       413: { $ref: '#/components/responses/PayloadTooLarge' }
 *       503: { $ref: '#/components/responses/LogUnavailable' }
 *       500: { $ref: '#/components/responses/ServerError' }
 *   delete:
 *     tags: [Transactions]
 *     summary: Удалить транзакцию
 *     parameters:
 *       - $ref: '#/components/parameters/Id'
 *       - name: version
 *         in: query
 *         description: Версия, которую видел пользователь. Если запись с тех пор изменили, она не удаляется (409)
 *         schema: { type: integer, minimum: 1, example: 1 }
 *     responses:
 *       204:
 *         description: Транзакция удалена, тело ответа пустое
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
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
