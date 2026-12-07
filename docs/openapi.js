const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema, example) => ({
  "application/json": example === undefined ? { schema } : { schema, example },
});
const body = (name) => ({ required: true, content: json(ref(name)) });
const ok = (description, schema) => ({ description, content: json(schema) });
const error = (description, example) => ({
  description,
  content: json(ref("Error"), { error: example }),
});
const idParam = (name, description) => ({
  name,
  in: "path",
  required: true,
  description,
  schema: { type: "integer", minimum: 1, maximum: 2147483647 },
});

const responses = {
  400: { $ref: "#/components/responses/ValidationError" },
  401: { $ref: "#/components/responses/Unauthorized" },
  405: { $ref: "#/components/responses/MethodNotAllowed" },
  413: { $ref: "#/components/responses/PayloadTooLarge" },
  500: { $ref: "#/components/responses/ServerError" },
};
const withBody = [400, 401, 405, 413, 500];
const withCommon = (own, codes = [400, 401, 405, 500]) => {
  const result = { ...own };
  for (const code of codes) {
    if (!result[code]) {
      result[code] = responses[code];
    }
  }
  return result;
};

const transactionNotFound = error("Транзакция не найдена", "Транзакция не найдена");
const goalNotFound = error("Цель не найдена", "Цель не найдена");
const transactionId = idParam("id", "Идентификатор транзакции");
const goalId = idParam("id", "Идентификатор цели");

module.exports = {
  openapi: "3.0.3",
  info: {
    title: "Купийка – REST API",
    version: "1.0.0",
    description:
      "REST API системы для построения персонального финансового плана: доходы и расходы, цели накоплений, регистрация и вход.\n\n" +
      "Все адреса начинаются с /api. Запросы к транзакциям, целям и профилю требуют JWT: получите токен в POST /auth/login, нажмите Authorize и вставьте его. Каждый пользователь видит и меняет только свои записи.\n\n" +
      "Ответы – JSON. Ошибка проверки полей – 400 со списком details по каждому полю; неверный номер в адресе, запрос без тела или некорректный JSON – 400 только с полем error; тело больше 10 КБ – 413; метод, который адрес не поддерживает, – 405 и заголовок Allow.",
  },
  servers: [{ url: "/api" }],
  tags: [
    { name: "Аутентификация", description: "Регистрация, подтверждение почты, вход" },
    { name: "Транзакции", description: "Доходы и расходы пользователя" },
    { name: "Цели", description: "Цели накоплений, взносы и теги" },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
    schemas: {
      Error: {
        type: "object",
        properties: { error: { type: "string" } },
      },
      ValidationError: {
        type: "object",
        required: ["error"],
        properties: {
          error: { type: "string", example: "Ошибка валидации" },
          details: {
            type: "array",
            description: "Есть только у ошибок в полях тела и в параметрах запроса",
            items: {
              type: "object",
              properties: {
                field: { type: "string", example: "amount" },
                message: { type: "string", example: "Поле amount должно быть больше нуля" },
              },
            },
          },
        },
      },
      LoginInput: {
        type: "object",
        required: ["email", "password"],
        additionalProperties: false,
        properties: {
          email: { type: "string", format: "email", maxLength: 254, example: "maria@example.com" },
          password: { type: "string", maxLength: 72, example: "supersecret1" },
        },
      },
      RegisterInput: {
        type: "object",
        required: ["email", "password"],
        additionalProperties: false,
        properties: {
          email: { type: "string", format: "email", maxLength: 254, example: "maria@example.com" },
          password: {
            type: "string",
            minLength: 8,
            maxLength: 72,
            description: "От 8 до 72 символов, хотя бы одна буква и одна цифра",
            example: "supersecret1",
          },
        },
      },
      User: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          email: { type: "string", example: "maria@example.com" },
          isVerified: { type: "boolean", example: false },
        },
      },
      TransactionInput: {
        type: "object",
        required: ["amount", "type", "category"],
        additionalProperties: false,
        properties: {
          amount: { type: "number", minimum: 0.01, maximum: 9999999999.99, description: "Больше 0, не больше двух знаков после точки", example: 12.5 },
          type: { type: "string", enum: ["income", "expense"], example: "expense" },
          category: { type: "string", maxLength: 50, description: "Хотя бы одна буква", example: "Продукты" },
          date: { type: "string", format: "date", description: "ГГГГ-ММ-ДД; по умолчанию – сегодня (Минск)", example: "2026-12-07" },
          description: { type: "string", maxLength: 200, description: "Пустая строка или текст хотя бы с одной буквой", example: "Хлеб и молоко" },
          isRecurring: { type: "boolean", example: false },
        },
      },
      Transaction: {
        type: "object",
        properties: {
          id: { type: "integer", example: 17 },
          amount: { type: "number", example: 12.5 },
          type: { type: "string", example: "expense" },
          category: { type: "string", example: "Продукты" },
          date: { type: "string", format: "date", example: "2026-12-07" },
          description: { type: "string", example: "Хлеб и молоко" },
          isRecurring: { type: "boolean", example: false },
          userId: { type: "integer", example: 1 },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      GoalInput: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string", maxLength: 100, description: "Хотя бы одна буква", example: "Ноутбук" },
          targetAmount: { type: "number", minimum: 1, maximum: 9999999999.99, description: "Не больше двух знаков после точки", example: 2500 },
          deadline: { type: "string", format: "date", nullable: true, example: "2027-06-01" },
          tags: { type: "array", maxItems: 20, items: { type: "string", maxLength: 50 }, description: "Приводятся к нижнему регистру, повторы убираются", example: ["техника"] },
        },
      },
      Contribution: {
        type: "object",
        properties: {
          id: { type: "integer", example: 5 },
          goalId: { type: "integer", example: 3 },
          amount: { type: "number", example: 150 },
          date: { type: "string", format: "date", example: "2026-12-07" },
          note: { type: "string", example: "С зарплаты" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      ContributionInput: {
        type: "object",
        additionalProperties: false,
        properties: {
          amount: { type: "number", minimum: 0.01, maximum: 9999999999.99, description: "Больше 0, не больше двух знаков после точки", example: 150 },
          date: { type: "string", format: "date", description: "По умолчанию – сегодня", example: "2026-12-07" },
          note: { type: "string", maxLength: 200, description: "Пустая строка или текст хотя бы с одной буквой", example: "С зарплаты" },
        },
      },
      Goal: {
        type: "object",
        properties: {
          id: { type: "integer", example: 3 },
          title: { type: "string", example: "Ноутбук" },
          targetAmount: { type: "number", example: 2500 },
          deadline: { type: "string", format: "date", nullable: true, example: "2027-06-01" },
          tags: { type: "array", items: { type: "string" }, example: ["техника"] },
          savedAmount: { type: "number", description: "Сумма взносов", example: 450 },
          progress: { type: "integer", description: "Процент накопленного, не больше 100", example: 18 },
          status: { type: "string", enum: ["active", "reached"], example: "active" },
          userId: { type: "integer", example: 1 },
          contributions: { type: "array", items: ref("Contribution") },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      GoalList: {
        type: "object",
        properties: {
          goals: { type: "array", items: ref("Goal") },
          total: { type: "integer", example: 3 },
          page: { type: "integer", example: 1 },
          limit: { type: "integer", example: 10 },
        },
      },
      MonthStat: {
        type: "object",
        properties: {
          month: { type: "string", example: "2026-12" },
          total: { type: "number", example: 450 },
          count: { type: "integer", example: 3 },
        },
      },
    },
    responses: {
      ValidationError: {
        description: "Данные не прошли проверку",
        content: json(ref("ValidationError")),
      },
      Unauthorized: error("Нет токена или он недействителен", "Токен не предоставлен"),
      MethodNotAllowed: error(
        "Метод не поддерживается этим адресом",
        "Метод PATCH не поддерживается для этого адреса. Доступные методы: GET, POST",
      ),
      PayloadTooLarge: error("Тело запроса больше 10 КБ", "Слишком большое тело запроса"),
      TooManyRequests: error(
        "Слишком много запросов к /auth",
        "Слишком много запросов. Попробуйте через 15 минут",
      ),
      ServerError: error(
        "Ошибка на сервере",
        "Внутренняя ошибка сервера. Попробуйте обновить страницу или вернуться позже",
      ),
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    "/auth/register": {
      post: {
        tags: ["Аутентификация"],
        summary: "Регистрация",
        description: "Создаёт пользователя и отправляет письмо со ссылкой подтверждения. Если письмо отправить не удалось, пользователь не создаётся.",
        security: [],
        requestBody: body("RegisterInput"),
        responses: withCommon(
          {
            201: ok("Пользователь создан", ref("User")),
            409: error("Email уже занят", "Пользователь с таким email уже зарегистрирован"),
            429: { $ref: "#/components/responses/TooManyRequests" },
            503: error("Письмо не отправлено", "Не удалось отправить письмо с подтверждением. Попробуйте позже"),
          },
          [400, 405, 413, 500],
        ),
      },
    },
    "/auth/verify-email/{token}": {
      get: {
        tags: ["Аутентификация"],
        summary: "Подтверждение почты по ссылке из письма",
        security: [],
        parameters: [{ name: "token", in: "path", required: true, schema: { type: "string" } }],
        responses: withCommon(
          {
            200: ok("Почта подтверждена", { type: "object", properties: { message: { type: "string", example: "Email подтверждён, теперь можно войти" } } }),
            400: error("Неверная ссылка", "Неверный или уже использованный токен подтверждения"),
            429: { $ref: "#/components/responses/TooManyRequests" },
          },
          [405, 500],
        ),
      },
    },
    "/auth/login": {
      post: {
        tags: ["Аутентификация"],
        summary: "Вход, выдаёт JWT на 1 час",
        description: "После 5 неверных паролей подряд вход блокируется на 5 минут.",
        security: [],
        requestBody: body("LoginInput"),
        responses: withCommon(
          {
            200: ok("Токен", { type: "object", properties: { token: { type: "string" } } }),
            401: error("Неверный email или пароль", "Неверный email или пароль"),
            403: error("Почта не подтверждена", "Email не подтверждён"),
            429: error(
              "Вход заблокирован или слишком много запросов",
              "Вход временно заблокирован из-за неудачных попыток. Попробуйте через 5 мин.",
            ),
          },
          [400, 405, 413, 500],
        ),
      },
    },
    "/auth/profile": {
      get: {
        tags: ["Аутентификация"],
        summary: "Профиль текущего пользователя",
        responses: withCommon(
          {
            200: ok("Профиль", ref("User")),
            404: error("Пользователь удалён", "Пользователь не найден"),
          },
          [401, 405, 500],
        ),
      },
    },
    "/transactions": {
      get: {
        tags: ["Транзакции"],
        summary: "Список своих транзакций",
        parameters: [
          { name: "type", in: "query", schema: { type: "string", enum: ["income", "expense"] } },
          { name: "category", in: "query", description: "Категория целиком, без учёта регистра", schema: { type: "string", maxLength: 50 } },
          { name: "search", in: "query", description: "Часть описания или категории, без учёта регистра", schema: { type: "string", maxLength: 100 } },
        ],
        responses: withCommon({ 200: ok("Транзакции", { type: "array", items: ref("Transaction") }) }),
      },
      post: {
        tags: ["Транзакции"],
        summary: "Создать транзакцию",
        requestBody: body("TransactionInput"),
        responses: withCommon({ 201: ok("Создана", ref("Transaction")) }, withBody),
      },
    },
    "/transactions/{id}": {
      parameters: [transactionId],
      get: {
        tags: ["Транзакции"],
        summary: "Одна транзакция",
        responses: withCommon({ 200: ok("Транзакция", ref("Transaction")), 404: transactionNotFound }),
      },
      put: {
        tags: ["Транзакции"],
        summary: "Изменить транзакцию целиком",
        requestBody: body("TransactionInput"),
        responses: withCommon({ 200: ok("Изменена", ref("Transaction")), 404: transactionNotFound }, withBody),
      },
      delete: {
        tags: ["Транзакции"],
        summary: "Удалить транзакцию",
        responses: withCommon({ 204: { description: "Удалена, ответ без тела" }, 404: transactionNotFound }),
      },
    },
    "/goals": {
      get: {
        tags: ["Цели"],
        summary: "Список своих целей по страницам",
        parameters: [
          { name: "status", in: "query", schema: { type: "string", enum: ["active", "reached"] } },
          { name: "tag", in: "query", schema: { type: "string", maxLength: 50 } },
          { name: "search", in: "query", description: "Часть названия", schema: { type: "string", maxLength: 100 } },
          { name: "page", in: "query", schema: { type: "integer", minimum: 1, maximum: 1000000, default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 50, default: 10 } },
        ],
        responses: withCommon({ 200: ok("Цели", ref("GoalList")) }),
      },
      post: {
        tags: ["Цели"],
        summary: "Создать цель",
        requestBody: { required: true, content: json({ allOf: [ref("GoalInput"), { required: ["title", "targetAmount"] }] }) },
        responses: withCommon({ 201: ok("Создана", ref("Goal")) }, withBody),
      },
    },
    "/goals/stats": {
      get: {
        tags: ["Цели"],
        summary: "Сумма и число взносов по месяцам",
        responses: withCommon({ 200: ok("По месяцам", { type: "array", items: ref("MonthStat") }) }, [401, 405, 500]),
      },
    },
    "/goals/{id}": {
      parameters: [goalId],
      get: {
        tags: ["Цели"],
        summary: "Одна цель со взносами",
        responses: withCommon({ 200: ok("Цель", ref("Goal")), 404: goalNotFound }),
      },
      put: {
        tags: ["Цели"],
        summary: "Изменить цель (одно или несколько полей)",
        requestBody: { required: true, content: json({ allOf: [ref("GoalInput"), { minProperties: 1 }] }) },
        responses: withCommon({ 200: ok("Изменена", ref("Goal")), 404: goalNotFound }, withBody),
      },
      delete: {
        tags: ["Цели"],
        summary: "Удалить цель вместе со взносами",
        responses: withCommon({ 204: { description: "Удалена, ответ без тела" }, 404: goalNotFound }),
      },
    },
    "/goals/{id}/contributions": {
      parameters: [goalId],
      post: {
        tags: ["Цели"],
        summary: "Добавить взнос",
        requestBody: { required: true, content: json({ allOf: [ref("ContributionInput"), { required: ["amount"] }] }) },
        responses: withCommon({ 201: ok("Цель с новым взносом", ref("Goal")), 404: goalNotFound }, withBody),
      },
    },
    "/goals/{id}/contributions/{contributionId}": {
      parameters: [goalId, idParam("contributionId", "Идентификатор взноса")],
      patch: {
        tags: ["Цели"],
        summary: "Изменить взнос",
        requestBody: { required: true, content: json({ allOf: [ref("ContributionInput"), { minProperties: 1 }] }) },
        responses: withCommon({ 200: ok("Цель после изменения", ref("Goal")), 404: error("Не найдены", "Цель или взнос не найдены") }, withBody),
      },
      delete: {
        tags: ["Цели"],
        summary: "Удалить взнос",
        responses: withCommon({ 200: ok("Цель после удаления взноса", ref("Goal")), 404: error("Не найдены", "Цель или взнос не найдены") }),
      },
    },
    "/goals/{id}/tags": {
      parameters: [goalId],
      post: {
        tags: ["Цели"],
        summary: "Добавить тег",
        description: "Тег приводится к нижнему регистру; если он уже есть, цель не меняется. У цели не больше 20 тегов, при попытке добавить 21-й – 400.",
        requestBody: { required: true, content: json({ type: "object", required: ["tag"], additionalProperties: false, properties: { tag: { type: "string", maxLength: 50, example: "техника" } } }) },
        responses: withCommon({ 200: ok("Цель с тегом", ref("Goal")), 404: goalNotFound }, withBody),
      },
    },
    "/goals/{id}/tags/{tag}": {
      parameters: [goalId, { name: "tag", in: "path", required: true, schema: { type: "string", maxLength: 50 } }],
      delete: {
        tags: ["Цели"],
        summary: "Убрать тег",
        responses: withCommon({ 200: ok("Цель без тега", ref("Goal")), 404: error("Не найдены", "Цель или тег не найдены") }),
      },
    },
  },
};
