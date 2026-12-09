require("dotenv").config();
const express = require("express");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./docs/swagger");
const transactionsRoutes = require("./routes/transactions.routes");
const budgetsRoutes = require("./routes/budgets.routes");
const goalsRoutes = require("./routes/goals.routes");
const storageKeyRoutes = require("./routes/storageKey.routes");
const pagesRoutes = require("./routes/pages.routes");
const appRoutes = require("./routes/app.routes");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const requestLogger = require("./middleware/requestLogger");
const apiAuth = require("./middleware/apiAuth");
const requireLog = require("./middleware/requireLog");

const app = express();

app.set("view engine", "ejs");
app.set("views", "./views");
app.locals.formatDate = (date) => {
  if (!date) {
    return "–";
  }
  const [year, month, day] = String(date).split("-");
  return `${day}.${month}.${year}`;
};
app.locals.formatAmount = (amount) => {
  const [whole, fraction = ""] = String(amount).split(".");
  return `${whole}.${fraction.padEnd(2, "0").slice(0, 2)}`;
};

app.use(express.static("public"));

app.use(requestLogger);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use("/api", apiAuth, requireLog);
app.use("/api/v1/transactions", transactionsRoutes);
app.use("/api/v1/budgets", budgetsRoutes);
app.use("/api/v1/goals", goalsRoutes);
app.use("/api/v1/storage-key", storageKeyRoutes);

app.use("/app", appRoutes);
app.use("/", pagesRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = 3000;
app.listen(PORT, (err) => {
  if (err) {
    const reason =
      err.code === "EADDRINUSE"
        ? `порт ${PORT} уже занят (возможно, сервер уже запущен в другом терминале)`
        : `порт ${PORT} недоступен`;
    console.error(`Не удалось запустить сервер: ${reason}`);
    process.exit(1);
  }
  console.log(`Server running on http://localhost:${PORT}`);
});