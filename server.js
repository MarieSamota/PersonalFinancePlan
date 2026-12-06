require("dotenv").config({ quiet: true });

const missingEnv = ["DATABASE_URL", "JWT_SECRET"].filter(
  (name) => !process.env[name],
);
if (missingEnv.length > 0) {
  console.error(
    `Не удалось запустить сервер: в .env не заданы ${missingEnv.join(", ")}`,
  );
  process.exit(1);
}

const http = require("http");
const express = require("express");
const cors = require("cors");
const { Server } = require("socket.io");
const transactionsRoutes = require("./routes/transactions.routes");
const goalsRoutes = require("./routes/goals.routes");
const authRoutes = require("./routes/auth.routes");
const authController = require("./controllers/auth.controller");
const authMiddleware = require("./middleware/auth");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const initSocket = require("./socket");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.use("/transactions", authMiddleware, transactionsRoutes);
app.use("/goals", authMiddleware, goalsRoutes);
app.use("/auth", authRoutes);
app.get("/profile", authMiddleware, authController.profile);

app.use(notFound);
app.use(errorHandler);

initSocket(io);

const PORT = 3000;
server.on("error", (err) => {
  const reason =
    err.code === "EADDRINUSE"
      ? `порт ${PORT} уже занят (возможно, сервер уже запущен в другом терминале)`
      : `порт ${PORT} недоступен`;
  console.error(`Не удалось запустить сервер: ${reason}`);
  process.exit(1);
});
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
