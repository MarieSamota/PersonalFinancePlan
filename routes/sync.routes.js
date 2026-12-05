const { validateBody } = require("../middleware/validate");
const { validateVersionId } = require("../middleware/validateId");
const methodNotAllowed = require("../middleware/methodNotAllowed");

/**
 * @openapi
 * tags:
 *   - name: Collaboration
 *     description: Совместная работа – кто сейчас изменяет запись и сохранённые версии при конфликте изменений
 * components:
 *   parameters:
 *     Resource:
 *       name: resource
 *       in: path
 *       required: true
 *       description: Вид записей
 *       schema: { type: string, enum: [transactions, budgets, goals] }
 *     VersionId:
 *       name: versionId
 *       in: path
 *       required: true
 *       description: Номер сохранённой версии
 *       schema: { type: integer, minimum: 1 }
 *   schemas:
 *     EditStatus:
 *       type: object
 *       properties:
 *         version: { type: integer, description: Текущая версия записи, example: 3 }
 *         editors:
 *           type: array
 *           description: Номера других пользователей, у которых сейчас открыта форма изменения записи
 *           items: { type: integer }
 *           example: [2]
 *     PendingVersion:
 *       type: object
 *       properties:
 *         id: { type: integer, example: 1 }
 *         resource: { type: string, example: transactions }
 *         recordId: { type: integer, example: 4 }
 *         authorId: { type: integer, example: 2 }
 *         baseVersion: { type: integer, description: Версия записи, от которой автор начинал изменения, example: 1 }
 *         data:
 *           type: object
 *           description: Значения полей, которые предлагает автор
 *           example: { amount: 99, type: expense, category: Кафе, date: "2026-12-05", description: Обед, isRecurring: false }
 *         createdAt: { type: string, format: date-time }
 *         updatedAt: { type: string, format: date-time }
 */

/**
 * @openapi
 * /{resource}/versions:
 *   get:
 *     tags: [Collaboration]
 *     summary: Все сохранённые версии видимых пользователю записей
 *     parameters:
 *       - $ref: '#/components/parameters/Resource'
 *     responses:
 *       200:
 *         description: Массив версий (может быть пустым)
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/PendingVersion' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       500: { $ref: '#/components/responses/ServerError' }
 * /{resource}/{id}/editors:
 *   get:
 *     tags: [Collaboration]
 *     summary: Текущая версия записи и кто её сейчас изменяет
 *     parameters:
 *       - $ref: '#/components/parameters/Resource'
 *       - $ref: '#/components/parameters/Id'
 *     responses:
 *       200:
 *         description: Состояние записи
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/EditStatus' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       500: { $ref: '#/components/responses/ServerError' }
 *   put:
 *     tags: [Collaboration]
 *     summary: Отметить, что пользователь изменяет запись
 *     description: Отметка действует 45 секунд, форма изменения продлевает её повторными запросами.
 *     parameters:
 *       - $ref: '#/components/parameters/Resource'
 *       - $ref: '#/components/parameters/Id'
 *     responses:
 *       200:
 *         description: Отметка поставлена, в ответе состояние записи
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/EditStatus' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       500: { $ref: '#/components/responses/ServerError' }
 *   delete:
 *     tags: [Collaboration]
 *     summary: Снять отметку об изменении записи
 *     parameters:
 *       - $ref: '#/components/parameters/Resource'
 *       - $ref: '#/components/parameters/Id'
 *     responses:
 *       204:
 *         description: Отметка снята
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 * /{resource}/{id}/versions:
 *   get:
 *     tags: [Collaboration]
 *     summary: Сохранённые версии одной записи
 *     parameters:
 *       - $ref: '#/components/parameters/Resource'
 *       - $ref: '#/components/parameters/Id'
 *     responses:
 *       200:
 *         description: Массив версий (может быть пустым)
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/PendingVersion' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       500: { $ref: '#/components/responses/ServerError' }
 *   post:
 *     tags: [Collaboration]
 *     summary: Сохранить свою версию записи, чтобы решить конфликт позже
 *     description: Тело такое же, как у PUT этой записи. version – версия, от которой начинались изменения.
 *     parameters:
 *       - $ref: '#/components/parameters/Resource'
 *       - $ref: '#/components/parameters/Id'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             oneOf:
 *               - $ref: '#/components/schemas/TransactionReplace'
 *               - $ref: '#/components/schemas/BudgetReplace'
 *               - $ref: '#/components/schemas/GoalReplace'
 *     responses:
 *       201:
 *         description: Версия сохранена
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/PendingVersion' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       503: { $ref: '#/components/responses/LogUnavailable' }
 *       500: { $ref: '#/components/responses/ServerError' }
 * /{resource}/{id}/versions/{versionId}:
 *   delete:
 *     tags: [Collaboration]
 *     summary: Удалить сохранённую версию (после применения или отказа)
 *     description: Удалить может автор версии или тот, кто может изменять запись.
 *     parameters:
 *       - $ref: '#/components/parameters/Resource'
 *       - $ref: '#/components/parameters/Id'
 *       - $ref: '#/components/parameters/VersionId'
 *     responses:
 *       204:
 *         description: Версия удалена
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       503: { $ref: '#/components/responses/LogUnavailable' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
function addSyncRoutes(router, sync, replaceSchema) {
  router.param("versionId", validateVersionId);

  router
    .route("/versions")
    .get(sync.listAll)
    .all(methodNotAllowed("GET"));

  router
    .route("/:id/editors")
    .get(sync.getEditors)
    .put(sync.startEditing)
    .delete(sync.stopEditing)
    .all(methodNotAllowed("GET", "PUT", "DELETE"));

  router
    .route("/:id/versions")
    .get(sync.listForRecord)
    .post(validateBody(replaceSchema), sync.createVersion)
    .all(methodNotAllowed("GET", "POST"));

  router
    .route("/:id/versions/:versionId")
    .delete(sync.removeVersion)
    .all(methodNotAllowed("DELETE"));
}

module.exports = addSyncRoutes;
