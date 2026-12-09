require("dotenv").config({ quiet: true });

const missingEnv = ["DATABASE_URL", "JWT_SECRET", "CLIENT_URL"].filter(
  (name) => !process.env[name],
);
if (process.env.SMTP_HOST && !(process.env.SMTP_USER && process.env.SMTP_PASS)) {
  missingEnv.push("SMTP_USER и SMTP_PASS (указан SMTP_HOST)");
}
if (missingEnv.length > 0) {
  console.error(
    `Не удалось запустить сервер: в .env не заданы ${missingEnv.join(", ")}`,
  );
  process.exit(1);
}

const http = require("http");
const { Server } = require("socket.io");
const app = require("./app");
const initSocket = require("./socket");
const { checkMailer } = require("./utils/mailer");

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.CLIENT_URL } });
app.set("io", io);

initSocket(io);

const PORT = Number(process.env.PORT) || 3000;
server.on("error", (err) => {
  const reason =
    err.code === "EADDRINUSE"
      ? `порт ${PORT} уже занят (возможно, сервер уже запущен в другом терминале)`
      : `порт ${PORT} недоступен`;
  console.error(`Не удалось запустить сервер: ${reason}`);
  process.exit(1);
});
const SOCKET = process.env.APP_SOCKET;
server.listen(SOCKET || PORT, () => {
  if (SOCKET) {
    const fs = require("fs");
    if (process.env.WEB_GID) {
      fs.chownSync(SOCKET, process.getuid(), Number(process.env.WEB_GID));
    }
    fs.chmodSync(SOCKET, 0o660);
  }
  console.log(SOCKET ? "Server running on a Unix socket" : `Server running on http://localhost:${PORT}`);
  if (process.env.EMAIL_VERIFICATION === "off") {
    console.log("Подтверждение почты выключено: аккаунт готов к входу сразу после регистрации");
  } else {
    checkMailer();
  }
});
