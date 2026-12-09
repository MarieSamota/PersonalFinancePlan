const express = require("express");
const { getStorageKey } = require("../controllers/storageKey.controller");
const methodNotAllowed = require("../middleware/methodNotAllowed");

const router = express.Router();

/**
 * @openapi
 * tags:
 *   - name: StorageKey
 *     description: Ключ шифрования локального хранилища браузера
 * /storage-key:
 *   get:
 *     tags: [StorageKey]
 *     summary: Получить 256-битный ключ шифрования для текущего пользователя
 *     responses:
 *       200:
 *         description: Ключ AES-256-GCM в формате Base64
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 key: { type: string }
 *                 algorithm: { type: string, example: "AES-256-GCM" }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       405:
 *         description: Метод не поддерживается
 */
router
  .route("/")
  .get(getStorageKey)
  .all(methodNotAllowed("GET"));

module.exports = router;
