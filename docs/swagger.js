const path = require("path");
const swaggerJsdoc = require("swagger-jsdoc");

const routesPattern = path
  .join(__dirname, "..", "routes", "*.routes.js")
  .replace(/\\/g, "/");

const errorContent = (example) => ({
  "application/json": {
    schema: { $ref: "#/components/schemas/Error" },
    example: { error: example },
  },
});

const definition = {
  openapi: "3.0.0",
  info: {
    title: "PersonalFinancePlan REST API",
    version: "1.0.0",
    description:
      "REST API системы для построения персонального финансового плана: транзакции, бюджеты и цели накоплений.\n\n" +
      "Авторизация имитируется параметром ?auth= с номером пользователя: нажмите Authorize и введите номер, например 1. Без него любой запрос получает 401.\n\n" +
      "Пользователь 1 – главный: только он создаёт, изменяет и удаляет общие бюджеты и цели. Остальные пользователи – участники: смотрят общие записи, пополняют общие цели и ведут свои личные бюджеты и цели. Запрещённое действие получает 403.\n\n" +
      "Все ответы – в формате JSON. Метод, который не поддерживается адресом, получает 405 и заголовок Allow.",
  },
  servers: [{ url: "http://localhost:3000/api/v1" }],
  security: [{ fakeAuth: [] }],
  components: {
    securitySchemes: {
      fakeAuth: {
        type: "apiKey",
        in: "query",
        name: "auth",
        description: "Имитация авторизации: номер пользователя, например 1",
      },
    },
    parameters: {
      Id: {
        name: "id",
        in: "path",
        required: true,
        description: "Идентификатор записи",
        schema: { type: "integer", minimum: 1, maximum: 2147483647 },
      },
      Search: {
        name: "search",
        in: "query",
        description: "Поиск по части текста без учёта регистра",
        schema: { type: "string", maxLength: 50 },
      },
      Order: {
        name: "order",
        in: "query",
        description: "Направление сортировки",
        schema: { type: "string", enum: ["asc", "desc"], default: "asc" },
      },
    },
    schemas: {
      Error: {
        type: "object",
        properties: { error: { type: "string" } },
      },
      ValidationError: {
        type: "object",
        properties: {
          error: { type: "string", example: "Ошибка валидации" },
          details: {
            type: "array",
            items: {
              type: "object",
              properties: {
                field: { type: "string", example: "amount" },
                message: { type: "string", example: "Поле amount обязательно" },
              },
            },
          },
        },
      },
    },
    responses: {
      BadRequest: {
        description:
          "Ошибка в данных: поля тела, параметры строки запроса, некорректный JSON или неверный id",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/ValidationError" },
            example: {
              error: "Ошибка валидации",
              details: [{ field: "amount", message: "Поле amount обязательно" }],
            },
          },
        },
      },
      Unauthorized: {
        description: "Нет параметра ?auth= с номером пользователя",
        content: errorContent(
          "Требуется авторизация: добавьте к адресу параметр ?auth= с номером пользователя, например ?auth=1",
        ),
      },
      Forbidden: {
        description:
          "Действие недоступно: общие записи меняет только главный пользователь, чужие личные записи можно только просматривать",
        content: errorContent(
          "Это действие доступно только главному пользователю",
        ),
      },
      NotFound: {
        description: "Запись с таким id не найдена",
        content: errorContent("Транзакция не найдена"),
      },
      Conflict: {
        description:
          "Запись уже изменена другим пользователем (version не совпадает с текущей)",
        content: errorContent(
          "Запись уже изменена другим пользователем. Получите её заново и повторите изменение",
        ),
      },
      PayloadTooLarge: {
        description: "Тело запроса больше 100 КБ",
        content: errorContent("Слишком большое тело запроса"),
      },
      LogUnavailable: {
        description: "Файл журнала запросов недоступен, изменение данных запрещено",
        content: errorContent(
          "Изменение данных невозможно из-за проблем с доступом к файлу логов",
        ),
      },
      ServerError: {
        description: "Ошибка сервера или базы данных",
        content: errorContent("Проблема с базой данных"),
      },
    },
  },
};

module.exports = swaggerJsdoc({ definition, apis: [routesPattern] });
