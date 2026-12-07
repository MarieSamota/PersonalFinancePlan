const { constants, existsSync } = require("fs");
const fs = require("fs/promises");
const path = require("path");

const logsDir = path.join(__dirname, "..", "logs");
const logFile = path.join(logsDir, "access.log");
const APPEND_EXISTING = constants.O_WRONLY | constants.O_APPEND;

let logExisted = existsSync(logFile);

async function writeLine(line) {
  try {
    await fs.appendFile(logFile, `${line}\n`, {
      flag: logExisted ? APPEND_EXISTING : "a",
    });
  } catch (err) {
    if (err.code !== "ENOENT") {
      throw err;
    }
    if (logExisted) {
      console.error(
        existsSync(logsDir)
          ? "Файл журнала запросов был удалён, записи начаты заново"
          : "Папка журнала запросов была удалена, записи начаты заново",
      );
    }
    await fs.mkdir(logsDir, { recursive: true });
    await fs.appendFile(logFile, `${line}\n`);
  }
  logExisted = true;
}

function requestLogger(req, res, next) {
  const start = Date.now();
  res.on("finish", () => {
    const url = req.originalUrl.replace(/(verify-email\/)[^/?]+/, "$1***");
    const time = new Date().toLocaleString("ru-RU", { timeZone: "Europe/Minsk" });
    const line = `[${time}] ${req.method} ${url} ${res.statusCode} ${Date.now() - start} мс`;
    writeLine(line).catch((err) => {
      console.error(`Не удалось записать в журнал запросов: ${err.message}`);
    });
  });
  next();
}

module.exports = requestLogger;
