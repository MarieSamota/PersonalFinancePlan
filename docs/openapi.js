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
    title: "Kupiika – REST API",
    version: "1.0.0",
    description:
      "REST API системы для построения персонального финансового плана: доходы и расходы, личные и общие цели, команды и лимиты, аналитика, регистрация и вход.\n\n" +
      "Все адреса начинаются с /api. Все адреса, кроме регистрации, входа и подтверждения почты, требуют JWT: получите токен в POST /auth/login, нажмите Authorize и вставьте его. Каждый пользователь видит только свои записи, а также данные своих команд и общих целей.\n\n" +
      "Ответы – JSON. Ошибка проверки полей – 400 со списком details по каждому полю; неверный номер в адресе, запрос без тела или некорректный JSON – 400 только с полем error; тело больше 10 КБ – 413; метод, который адрес не поддерживает, – 405 и заголовок Allow.",
  },
  servers: [{ url: "/api" }],
  tags: [
    { name: "Аутентификация", description: "Регистрация, подтверждение почты, вход" },
    { name: "Транзакции", description: "Доходы и расходы пользователя" },
    { name: "Команды", description: "Команды с общими лимитами: создать, вступить по коду, участники, расходы команды" },
    { name: "Бюджеты", description: "Личные и командные лимиты расходов по категориям" },
    { name: "Аналитика", description: "Доходы, расходы и категории за период из месяцев" },
    { name: "Цели", description: "Личные и общие цели: пополнения, теги, участники по коду, список «Что купить», лента" },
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
                message: { type: "string", example: "Поле «Сумма» должно быть больше нуля" },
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
          email: { type: "string", format: "email", maxLength: 253, example: "maria@example.com" },
          password: { type: "string", maxLength: 16, example: "supersecret1" },
        },
      },
      RegisterInput: {
        type: "object",
        required: ["email", "password"],
        additionalProperties: false,
        properties: {
          email: { type: "string", format: "email", maxLength: 253, example: "maria@example.com" },
          password: {
            type: "string",
            minLength: 6,
            maxLength: 16,
            description: "От 6 до 16 символов, хотя бы одна буква и одна цифра",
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
          description: { type: "string", maxLength: 200, description: "Может быть пустой строкой", example: "Хлеб и молоко" },
          isRecurring: { type: "boolean", example: false },
          teamId: { type: "integer", nullable: true, description: "Команда, к которой отнесён расход (только для expense и только своя команда); не указано или null – личный. Для дохода – только null", example: null },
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
          teamId: { type: "integer", nullable: true, example: null },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      TeamInput: {
        type: "object",
        required: ["title"],
        additionalProperties: false,
        properties: {
          title: { type: "string", maxLength: 50, description: "Хотя бы одна буква", example: "Квартира" },
        },
      },
      JoinInput: {
        type: "object",
        required: ["code"],
        additionalProperties: false,
        properties: {
          code: { type: "string", pattern: "^[A-Za-z0-9]{6}$", description: "Код приглашения: 6 латинских букв и цифр; пробелы по краям убираются, регистр не важен", example: "T4R8KD" },
        },
      },
      Team: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          title: { type: "string", example: "Квартира" },
          inviteCode: { type: "string", example: "T4R8KD" },
          ownerId: { type: "integer", example: 2 },
          role: { type: "string", enum: ["owner", "member"], description: "Роль текущего пользователя", example: "owner" },
          membersCount: { type: "integer", example: 2 },
        },
      },
      TeamDetail: {
        allOf: [
          ref("Team"),
          {
            type: "object",
            properties: {
              members: {
                type: "array",
                description: "В порядке вступления, создатель первый",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "integer", example: 3 },
                    email: { type: "string", example: "anya@example.com" },
                    role: { type: "string", enum: ["owner", "member"], example: "member" },
                    online: { type: "boolean", description: "Подключён ли сейчас по Socket.IO", example: true },
                  },
                },
              },
            },
          },
        ],
      },
      TeamTransaction: {
        allOf: [
          ref("Transaction"),
          {
            type: "object",
            properties: {
              user: { type: "object", properties: { id: { type: "integer", example: 3 }, email: { type: "string", example: "anya@example.com" } } },
            },
          },
        ],
      },
      BudgetInput: {
        type: "object",
        required: ["category", "limitAmount", "startMonth"],
        additionalProperties: false,
        properties: {
          teamId: { type: "integer", nullable: true, description: "Команда (лимит команды задаёт только её создатель); не указано или null – личный лимит", example: null },
          category: { type: "string", maxLength: 50, description: "Хотя бы одна буква; сравнивается с категорией расходов без учёта регистра", example: "Продукты" },
          limitAmount: { type: "number", minimum: 0.01, maximum: 9999999999.99, description: "Больше 0, не больше двух знаков после точки", example: 400 },
          startMonth: { type: "string", pattern: "^\\d{4}-\\d{2}$", description: "Первый месяц, ГГГГ-ММ", example: "2026-12" },
          periodMonths: { type: "integer", minimum: 1, maximum: 12, default: 1, description: "Длина периода в месяцах", example: 1 },
          isRecurring: { type: "boolean", default: true, description: "true – период повторяется, false – действует один период", example: true },
        },
      },
      BudgetUpdateInput: {
        type: "object",
        required: ["category", "limitAmount", "startMonth", "version"],
        additionalProperties: false,
        properties: {
          category: { type: "string", maxLength: 50, example: "Продукты" },
          limitAmount: { type: "number", minimum: 0.01, maximum: 9999999999.99, example: 450 },
          startMonth: { type: "string", pattern: "^\\d{4}-\\d{2}$", example: "2026-12" },
          periodMonths: { type: "integer", minimum: 1, maximum: 12, description: "Не указано – остаётся как было", example: 1 },
          isRecurring: { type: "boolean", description: "Не указано – остаётся как было", example: true },
          version: { type: "integer", minimum: 1, description: "Версия лимита из последнего ответа; не совпала – 409", example: 1 },
        },
      },
      Budget: {
        type: "object",
        properties: {
          id: { type: "integer", example: 4 },
          userId: { type: "integer", nullable: true, description: "Заполнено у личного лимита", example: 2 },
          teamId: { type: "integer", nullable: true, description: "Заполнено у лимита команды", example: null },
          category: { type: "string", example: "Продукты" },
          limitAmount: { type: "number", example: 400 },
          startMonth: { type: "string", example: "2026-12" },
          periodMonths: { type: "integer", example: 1 },
          isRecurring: { type: "boolean", example: true },
          version: { type: "integer", example: 1 },
          status: { type: "string", enum: ["active", "upcoming", "ended"], description: "active – действует сейчас; upcoming – startMonth ещё не наступил; ended – разовый лимит закончился", example: "active" },
          period: {
            type: "object",
            description: "Текущий период (для upcoming – первый, для ended – последний)",
            properties: { from: { type: "string", example: "2026-12" }, to: { type: "string", example: "2026-12" } },
          },
          spent: { type: "number", description: "Расходы этой категории за period: у личного – свои расходы без команды, у командного – расходы всех участников, отнесённые к команде", example: 312.4 },
          remaining: { type: "number", description: "limitAmount − spent, при превышении отрицательное", example: 87.6 },
          over: { type: "boolean", description: "spent больше limitAmount", example: false },
          byMember: {
            type: "array",
            description: "Только у лимита команды: кто сколько потратил за period, по убыванию",
            items: { type: "object", properties: { userId: { type: "integer", example: 3 }, email: { type: "string", example: "anya@example.com" }, spent: { type: "number", example: 96 } } },
          },
        },
      },
      BudgetOverview: {
        type: "object",
        properties: {
          teamId: { type: "integer", nullable: true, description: "null – лимиты «Мои»", example: null },
          month: { type: "string", description: "Текущий месяц (Минск)", example: "2026-12" },
          canEdit: { type: "boolean", description: "Может ли пользователь создавать и менять эти лимиты (свои – всегда, командные – только создатель команды)", example: true },
          budgets: { type: "array", items: ref("Budget") },
          totals: {
            type: "object",
            description: "Только по действующим (status = active) лимитам",
            properties: {
              limit: { type: "number", description: "Лимит на период", example: 650 },
              spent: { type: "number", description: "Потрачено", example: 386 },
              remaining: { type: "number", description: "Осталось по лимитам = сумма (лимит − потрачено)", example: 264 },
            },
          },
        },
      },
      Analytics: {
        type: "object",
        properties: {
          from: { type: "string", example: "2026-07" },
          to: { type: "string", example: "2026-12" },
          months: {
            type: "array",
            description: "Каждый месяц периода по порядку, в том числе пустые",
            items: { type: "object", properties: { month: { type: "string", example: "2026-12" }, income: { type: "number", example: 2450 }, expense: { type: "number", example: 1165.5 }, count: { type: "integer", description: "Число записей за месяц", example: 23 } } },
          },
          categories: {
            type: "array",
            description: "Расходы по категориям за весь период, по убыванию суммы; категории без учёта регистра объединяются, название – как в самой ранней записи",
            items: { type: "object", properties: { category: { type: "string", example: "Продукты" }, amount: { type: "number", example: 312.4 } } },
          },
          income: { type: "number", example: 2450 },
          expense: { type: "number", example: 1165.5 },
          balance: { type: "number", description: "income − expense", example: 1284.5 },
          activeMonths: { type: "integer", description: "Сколько месяцев периода с записями", example: 1 },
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
          kind: { type: "string", enum: ["save", "debt"], description: "save – накопить, debt – погасить долг; по умолчанию save", example: "save" },
          color: { type: "string", enum: ["fog", "sage", "moss", "sand", "stone", "rose", "lilac", "clay"], description: "Цвет цели; если не указан при создании – по номеру цели (id % 8 в порядке списка)", example: "sand" },
        },
      },
      Person: {
        type: "object",
        properties: {
          id: { type: "integer", example: 2 },
          email: { type: "string", example: "anya@example.com" },
        },
      },
      Contribution: {
        type: "object",
        properties: {
          id: { type: "integer", example: 5 },
          goalId: { type: "integer", example: 3 },
          userId: { type: "integer", description: "Кто внёс", example: 2 },
          amount: { type: "number", example: 150 },
          date: { type: "string", format: "date", example: "2026-12-07" },
          note: { type: "string", example: "С зарплаты" },
          author: { allOf: [ref("Person")], description: "Только в ответах с одной целью (не в списке)" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      GoalItem: {
        type: "object",
        description: "Статья списка «Что купить»",
        properties: {
          id: { type: "integer", example: 12 },
          goalId: { type: "integer", example: 3 },
          title: { type: "string", example: "Мясо" },
          plannedAmount: { type: "number", nullable: true, description: "Примерная цена", example: 40 },
          addedById: { type: "integer", description: "Кто добавил", example: 1 },
          boughtById: { type: "integer", nullable: true, description: "Кто купил; null – нужно купить", example: 2 },
          boughtAmount: { type: "number", nullable: true, description: "Сколько заплатили", example: 38 },
          boughtAt: { type: "string", format: "date-time", nullable: true },
          boughtBy: { allOf: [ref("Person")], nullable: true, description: "Только в ответах с одной целью (не в списке)" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      GoalItemInput: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string", maxLength: 100, description: "Хотя бы одна буква", example: "Мясо" },
          plannedAmount: { type: "number", nullable: true, minimum: 0.01, maximum: 9999999999.99, description: "Примерная цена, необязательно; больше 0, не больше двух знаков после точки", example: 40 },
        },
      },
      GoalMember: {
        type: "object",
        properties: {
          id: { type: "integer", example: 2 },
          email: { type: "string", example: "anya@example.com" },
          role: { type: "string", enum: ["owner", "member"], example: "member" },
          online: { type: "boolean", description: "Подключён ли к сокетам сейчас", example: true },
        },
      },
      Contributor: {
        type: "object",
        description: "Строка «Кто сколько внёс»",
        properties: {
          userId: { type: "integer", example: 2 },
          email: { type: "string", example: "anya@example.com" },
          money: { type: "number", description: "Деньгами (пополнения)", example: 50 },
          purchases: { type: "number", description: "Покупками (купленные статьи)", example: 38 },
          total: { type: "number", description: "Всего", example: 88 },
          contributionsCount: { type: "integer", description: "Число пополнений", example: 1 },
        },
      },
      GoalMessage: {
        type: "object",
        properties: {
          id: { type: "integer", example: 41 },
          goalId: { type: "integer", example: 3 },
          userId: { type: "integer", example: 2 },
          email: { type: "string", example: "anya@example.com" },
          type: { type: "string", enum: ["message", "event"], description: "message – сообщение участника, event – пополнение или покупка", example: "event" },
          text: { type: "string", example: "Куплено «Мясо» за 38,00" },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      GoalMessagePage: {
        type: "object",
        properties: {
          messages: { type: "array", items: ref("GoalMessage"), description: "По возрастанию id (старые сверху)" },
          hasMore: { type: "boolean", description: "Есть ли записи старше первой", example: false },
        },
      },
      ContributionInput: {
        type: "object",
        additionalProperties: false,
        properties: {
          amount: { type: "number", minimum: 0.01, maximum: 9999999999.99, description: "Больше 0, не больше двух знаков после точки", example: 150 },
          date: { type: "string", format: "date", description: "По умолчанию – сегодня", example: "2026-12-07" },
          note: { type: "string", maxLength: 200, description: "Может быть пустой строкой", example: "С зарплаты" },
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
          kind: { type: "string", enum: ["save", "debt"], example: "save" },
          color: { type: "string", enum: ["fog", "sage", "moss", "sand", "stone", "rose", "lilac", "clay"], example: "sand" },
          inviteCode: { type: "string", nullable: true, description: "Код приглашения общей цели; null – личная цель", example: "G4R7TB" },
          isShared: { type: "boolean", description: "Общая ли цель", example: true },
          role: { type: "string", enum: ["owner", "member"], description: "Роль текущего пользователя", example: "owner" },
          savedAmount: { type: "number", description: "Пополнения + купленные статьи", example: 450 },
          progress: { type: "integer", description: "Процент накопленного, не больше 100", example: 18 },
          status: { type: "string", enum: ["active", "reached"], example: "active" },
          userId: { type: "integer", description: "Создатель цели", example: 1 },
          contributions: { type: "array", items: ref("Contribution") },
          items: { type: "array", items: ref("GoalItem") },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      GoalDetail: {
        allOf: [
          ref("Goal"),
          {
            type: "object",
            properties: {
              members: { type: "array", items: ref("GoalMember"), description: "Участники; у личной цели – один создатель" },
              contributors: { type: "array", items: ref("Contributor"), description: "Кто сколько внёс, по убыванию; участники и те, кто вышел, но вносил" },
            },
          },
        ],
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
      Unauthorized: error("Нет токена, он недействителен или пользователь удалён", "Токен не предоставлен"),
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
        description: "Создаёт пользователя и отправляет письмо со ссылкой подтверждения. Если письмо отправить не удалось, пользователь не создаётся. Если на сервере задано EMAIL_VERIFICATION=off, письмо не отправляется и аккаунт сразу подтверждён (isVerified: true).",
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
        description: "Расход можно отнести к своей команде полем teamId – тогда участники команды получают события team:transaction и team:budgets.",
        requestBody: body("TransactionInput"),
        responses: withCommon({ 201: ok("Создана", ref("Transaction")), 404: error("teamId – не своя или несуществующая команда", "Команда не найдена") }, withBody),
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
        description: "Менять можно только свою транзакцию, в том числе командный расход. Без teamId расход становится личным.",
        requestBody: body("TransactionInput"),
        responses: withCommon({ 200: ok("Изменена", ref("Transaction")), 404: error("Транзакция не найдена или teamId – не своя команда", "Транзакция не найдена") }, withBody),
      },
      delete: {
        tags: ["Транзакции"],
        summary: "Удалить транзакцию",
        responses: withCommon({ 204: { description: "Удалена, ответ без тела" }, 404: transactionNotFound }),
      },
    },
    "/teams": {
      get: {
        tags: ["Команды"],
        summary: "Мои команды (где я создатель или участник)",
        responses: withCommon({ 200: ok("Команды в порядке вступления", { type: "array", items: ref("Team") }) }, [401, 405, 500]),
      },
      post: {
        tags: ["Команды"],
        summary: "Создать команду",
        description: "Создатель сразу становится участником, код приглашения – 6 символов без похожих букв и цифр.",
        requestBody: body("TeamInput"),
        responses: withCommon({ 201: ok("Создана", ref("TeamDetail")) }, withBody),
      },
    },
    "/teams/join": {
      post: {
        tags: ["Команды"],
        summary: "Вступить по коду приглашения",
        requestBody: body("JoinInput"),
        responses: withCommon(
          {
            200: ok("Команда, в которую вступили", ref("TeamDetail")),
            404: error("Нет команды с таким кодом", "Команда с таким кодом не найдена"),
            409: error("Уже участник", "Вы уже в этой команде"),
          },
          withBody,
        ),
      },
    },
    "/teams/{id}": {
      parameters: [idParam("id", "Идентификатор команды")],
      get: {
        tags: ["Команды"],
        summary: "Команда с участниками",
        responses: withCommon({ 200: ok("Команда", ref("TeamDetail")), 404: error("Нет такой команды или вы не участник", "Команда не найдена") }),
      },
      patch: {
        tags: ["Команды"],
        summary: "Переименовать команду (только создатель)",
        requestBody: body("TeamInput"),
        responses: withCommon(
          {
            200: ok("Изменена", ref("TeamDetail")),
            403: error("Не создатель", "Изменить команду может только создатель"),
            404: error("Нет такой команды или вы не участник", "Команда не найдена"),
          },
          withBody,
        ),
      },
      delete: {
        tags: ["Команды"],
        summary: "Удалить команду (только создатель)",
        description: "Удаляются участники и лимиты команды; расходы, отнесённые к команде, остаются у авторов как личные (teamId = null).",
        responses: withCommon({
          204: { description: "Удалена, ответ без тела" },
          403: error("Не создатель", "Удалить команду может только создатель"),
          404: error("Нет такой команды или вы не участник", "Команда не найдена"),
        }),
      },
    },
    "/teams/{id}/members/{userId}": {
      parameters: [idParam("id", "Идентификатор команды"), idParam("userId", "Идентификатор участника")],
      delete: {
        tags: ["Команды"],
        summary: "Выйти из команды (свой userId) или исключить участника (создатель)",
        description: "Расходы ушедшего участника остаются в истории и лимитах команды.",
        responses: withCommon({
          204: { description: "Участник удалён из команды, ответ без тела" },
          403: error("Создатель выходит сам или участник исключает другого", "Исключить участника может только создатель"),
          404: error("Нет такой команды, вы не участник или userId не участник", "Участник не найден"),
        }),
      },
    },
    "/teams/{id}/transactions": {
      parameters: [idParam("id", "Идентификатор команды")],
      get: {
        tags: ["Команды"],
        summary: "Расходы команды всех участников (новые сверху)",
        responses: withCommon({
          200: ok("Расходы", { type: "array", items: ref("TeamTransaction") }),
          404: error("Нет такой команды или вы не участник", "Команда не найдена"),
        }),
      },
    },
    "/budgets": {
      get: {
        tags: ["Бюджеты"],
        summary: "Лимиты «Мои» или лимиты команды с расчётом текущего периода",
        parameters: [{ name: "teamId", in: "query", description: "Не указан – свои личные лимиты", schema: { type: "integer", minimum: 1 } }],
        responses: withCommon({ 200: ok("Лимиты и итоги", ref("BudgetOverview")), 404: error("Нет такой команды или вы не участник", "Команда не найдена") }),
      },
      post: {
        tags: ["Бюджеты"],
        summary: "Создать лимит",
        description: "У одной категории в одном бюджете (личном или команды) в один месяц действует не больше одного лимита.",
        requestBody: body("BudgetInput"),
        responses: withCommon(
          {
            201: ok("Создан", ref("Budget")),
            403: error("Лимит команды создаёт не создатель", "Лимиты команды задаёт создатель"),
            404: error("teamId – не своя команда", "Команда не найдена"),
            409: error("Лимит категории на эти месяцы уже есть", "Для этой категории лимит на этот период уже есть"),
          },
          withBody,
        ),
      },
    },
    "/budgets/{id}": {
      parameters: [idParam("id", "Идентификатор лимита")],
      get: {
        tags: ["Бюджеты"],
        summary: "Один лимит (свой или своей команды)",
        responses: withCommon({ 200: ok("Лимит", ref("Budget")), 404: error("Не найден", "Лимит не найден") }),
      },
      put: {
        tags: ["Бюджеты"],
        summary: "Изменить лимит целиком (командный – только создатель команды)",
        requestBody: body("BudgetUpdateInput"),
        responses: withCommon(
          {
            200: ok("Изменён, version + 1", ref("Budget")),
            403: error("Лимит команды меняет не создатель", "Лимиты команды задаёт создатель"),
            404: error("Не найден", "Лимит не найден"),
            409: error("version устарела или категория занята", "Лимит уже изменён"),
          },
          withBody,
        ),
      },
      delete: {
        tags: ["Бюджеты"],
        summary: "Удалить лимит (командный – только создатель команды)",
        responses: withCommon({
          204: { description: "Удалён, ответ без тела" },
          403: error("Лимит команды удаляет не создатель", "Лимиты команды задаёт создатель"),
          404: error("Не найден", "Лимит не найден"),
        }),
      },
    },
    "/analytics": {
      get: {
        tags: ["Аналитика"],
        summary: "Свои доходы и расходы за месяцы from–to",
        description: "Считаются все свои транзакции, в том числе отнесённые к командам. Период – не больше 24 месяцев.",
        parameters: [
          { name: "from", in: "query", required: true, description: "Первый месяц, ГГГГ-ММ", schema: { type: "string", example: "2026-07" } },
          { name: "to", in: "query", required: true, description: "Последний месяц, ГГГГ-ММ, не раньше from", schema: { type: "string", example: "2026-12" } },
        ],
        responses: withCommon({ 200: ok("Сводка", ref("Analytics")) }),
      },
    },
    "/goals": {
      get: {
        tags: ["Цели"],
        summary: "Мои цели (личные и общие, где я участник) по страницам",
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
        description: "isShared: true – «Вместе с другими»: у цели появляется код приглашения. По умолчанию цель личная («Только я»). Создатель сразу становится участником.",
        requestBody: { required: true, content: json({ allOf: [ref("GoalInput"), { type: "object", required: ["title", "targetAmount"], properties: { isShared: { type: "boolean", example: true } } }] }) },
        responses: withCommon({ 201: ok("Создана", ref("GoalDetail")) }, withBody),
      },
    },
    "/goals/stats": {
      get: {
        tags: ["Цели"],
        summary: "Сумма и число моих пополнений по месяцам (во всех целях)",
        responses: withCommon({ 200: ok("По месяцам", { type: "array", items: ref("MonthStat") }) }, [401, 405, 500]),
      },
    },
    "/goals/join": {
      post: {
        tags: ["Цели"],
        summary: "Вступить в общую цель по коду",
        description: "Код без учёта регистра. Участникам в комнате цели приходит событие goal:updated (action member-joined).",
        requestBody: body("JoinInput"),
        responses: withCommon(
          {
            200: ok("Цель, в которую вступили", ref("GoalDetail")),
            404: error("Код не найден", "Цель с таким кодом не найдена"),
            409: error("Уже участник", "Вы уже участник этой цели"),
          },
          withBody,
        ),
      },
    },
    "/goals/{id}": {
      parameters: [goalId],
      get: {
        tags: ["Цели"],
        summary: "Одна цель: участники, пополнения, «Что купить», кто сколько внёс",
        responses: withCommon({ 200: ok("Цель", ref("GoalDetail")), 404: goalNotFound }),
      },
      put: {
        tags: ["Цели"],
        summary: "Изменить цель (только создатель)",
        requestBody: { required: true, content: json({ allOf: [ref("GoalInput"), { minProperties: 1 }] }) },
        responses: withCommon({ 200: ok("Изменена", ref("GoalDetail")), 403: error("Не создатель", "Изменить цель может только её создатель"), 404: goalNotFound }, withBody),
      },
      delete: {
        tags: ["Цели"],
        summary: "Удалить цель (только создатель)",
        description: "Вместе с участниками, пополнениями, статьями и лентой. Участникам в комнате приходит goal:deleted.",
        responses: withCommon({ 204: { description: "Удалена, ответ без тела" }, 403: error("Не создатель", "Удалить цель может только её создатель"), 404: goalNotFound }),
      },
    },
    "/goals/{id}/leave": {
      parameters: [goalId],
      post: {
        tags: ["Цели"],
        summary: "Выйти из общей цели (участник)",
        description: "Пополнения и покупки участника остаются в цели.",
        responses: withCommon({ 204: { description: "Вышел, ответ без тела" }, 403: error("Создатель", "Создатель не может выйти из цели, её можно только удалить"), 404: goalNotFound }, [400, 401, 405, 500]),
      },
    },
    "/goals/{id}/contributions": {
      parameters: [goalId],
      post: {
        tags: ["Цели"],
        summary: "Пополнить цель",
        description: "Автор пополнения – текущий пользователь. У общей цели в ленту пишется событие «Пополнение на 50,00».",
        requestBody: { required: true, content: json({ allOf: [ref("ContributionInput"), { required: ["amount"] }] }) },
        responses: withCommon({ 201: ok("Цель с новым взносом", ref("GoalDetail")), 404: goalNotFound }, withBody),
      },
    },
    "/goals/{id}/contributions/{contributionId}": {
      parameters: [goalId, idParam("contributionId", "Идентификатор взноса")],
      patch: {
        tags: ["Цели"],
        summary: "Изменить своё пополнение",
        requestBody: { required: true, content: json({ allOf: [ref("ContributionInput"), { minProperties: 1 }] }) },
        responses: withCommon({ 200: ok("Цель после изменения", ref("GoalDetail")), 403: error("Чужое пополнение", "Изменить взнос может только тот, кто его внёс"), 404: error("Не найдены", "Взнос не найден") }, withBody),
      },
      delete: {
        tags: ["Цели"],
        summary: "Удалить своё пополнение",
        responses: withCommon({ 200: ok("Цель после удаления взноса", ref("GoalDetail")), 403: error("Чужое пополнение", "Удалить взнос может только тот, кто его внёс"), 404: error("Не найдены", "Взнос не найден") }),
      },
    },
    "/goals/{id}/tags": {
      parameters: [goalId],
      post: {
        tags: ["Цели"],
        summary: "Добавить тег (только создатель)",
        description: "Тег приводится к нижнему регистру; если он уже есть, цель не меняется. У цели не больше 20 тегов, при попытке добавить 21-й – 400.",
        requestBody: { required: true, content: json({ type: "object", required: ["tag"], additionalProperties: false, properties: { tag: { type: "string", maxLength: 50, example: "техника" } } }) },
        responses: withCommon({ 200: ok("Цель с тегом", ref("GoalDetail")), 403: error("Не создатель", "Изменить цель может только её создатель"), 404: goalNotFound }, withBody),
      },
    },
    "/goals/{id}/tags/{tag}": {
      parameters: [goalId, { name: "tag", in: "path", required: true, schema: { type: "string", maxLength: 50 } }],
      delete: {
        tags: ["Цели"],
        summary: "Убрать тег (только создатель)",
        responses: withCommon({ 200: ok("Цель без тега", ref("GoalDetail")), 403: error("Не создатель", "Изменить цель может только её создатель"), 404: error("Не найдены", "Тег не найден") }),
      },
    },
    "/goals/{id}/items": {
      parameters: [goalId],
      post: {
        tags: ["Цели"],
        summary: "Добавить статью в «Что купить»",
        requestBody: { required: true, content: json({ allOf: [ref("GoalItemInput"), { required: ["title"] }] }) },
        responses: withCommon({ 201: ok("Цель с новой статьёй", ref("GoalDetail")), 404: goalNotFound }, withBody),
      },
    },
    "/goals/{id}/items/{itemId}": {
      parameters: [goalId, idParam("itemId", "Идентификатор статьи")],
      patch: {
        tags: ["Цели"],
        summary: "Изменить статью (создатель – любую, участник – свою)",
        requestBody: { required: true, content: json({ allOf: [ref("GoalItemInput"), { minProperties: 1 }] }) },
        responses: withCommon({ 200: ok("Цель после изменения", ref("GoalDetail")), 403: error("Чужая статья", "Изменить статью может только тот, кто её добавил, или создатель цели"), 404: error("Не найдена", "Статья не найдена") }, withBody),
      },
      delete: {
        tags: ["Цели"],
        summary: "Удалить статью (создатель – любую, участник – свою)",
        responses: withCommon({ 200: ok("Цель после удаления", ref("GoalDetail")), 403: error("Чужая статья", "Удалить статью может только тот, кто её добавил, или создатель цели"), 404: error("Не найдена", "Статья не найдена") }),
      },
    },
    "/goals/{id}/items/{itemId}/buy": {
      parameters: [goalId, idParam("itemId", "Идентификатор статьи")],
      post: {
        tags: ["Цели"],
        summary: "Отметить «Куплено» с реальной суммой",
        description: "Покупка засчитывается в savedAmount и во вклад покупателя. У общей цели в ленту пишется событие «Куплено «Мясо» за 38,00».",
        requestBody: { required: true, content: json({ type: "object", required: ["amount"], additionalProperties: false, properties: { amount: { type: "number", minimum: 0.01, maximum: 9999999999.99, example: 38 } } }) },
        responses: withCommon({ 200: ok("Цель после покупки", ref("GoalDetail")), 404: error("Не найдена", "Статья не найдена"), 409: error("Уже куплена", "Статья уже куплена") }, withBody),
      },
      delete: {
        tags: ["Цели"],
        summary: "Снять отметку «Куплено» (только своя покупка)",
        responses: withCommon({ 200: ok("Цель после снятия отметки", ref("GoalDetail")), 403: error("Чужая покупка", "Снять отметку может только тот, кто купил"), 404: error("Не найдена", "Статья не найдена"), 409: error("Не куплена", "Статья ещё не куплена") }),
      },
    },
    "/goals/{id}/messages": {
      parameters: [goalId],
      get: {
        tags: ["Цели"],
        summary: "Лента общей цели: сообщения и события",
        description: "Последние limit записей; более старые – с before = id самой старой из полученных. Новые записи приходят через Socket.IO (goal:message).",
        parameters: [
          { name: "before", in: "query", description: "Вернуть записи с id меньше этого", schema: { type: "integer", minimum: 1, maximum: 2147483647 } },
          { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 50 } },
        ],
        responses: withCommon({ 200: ok("Записи ленты", ref("GoalMessagePage")), 404: goalNotFound }),
      },
    },
  },
};
