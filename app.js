const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const swaggerUi = require("swagger-ui-express");
const openapi = require("./docs/openapi");
const requestLogger = require("./middleware/requestLogger");
const transactionsRoutes = require("./routes/transactions.routes");
const goalsRoutes = require("./routes/goals.routes");
const authRoutes = require("./routes/auth.routes");
const teamsRoutes = require("./routes/teams.routes");
const budgetsRoutes = require("./routes/budgets.routes");
const analyticsRoutes = require("./routes/analytics.routes");
const authMiddleware = require("./middleware/auth");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const app = express();

app.set("trust proxy", Number(process.env.TRUST_PROXY) || false);
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openapi));
app.use(requestLogger);
app.use(express.json({ limit: "10kb" }));

const api = express.Router();
api.use("/transactions", authMiddleware, transactionsRoutes);
api.use("/goals", authMiddleware, goalsRoutes);
api.use("/teams", authMiddleware, teamsRoutes);
api.use("/budgets", authMiddleware, budgetsRoutes);
api.use("/analytics", authMiddleware, analyticsRoutes);
api.use("/auth", authRoutes);
app.use("/api", api);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
