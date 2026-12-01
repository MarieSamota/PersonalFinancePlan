const WRITE_METHODS = ["POST", "PUT", "PATCH", "DELETE"];

function requireLog(req, res, next) {
  if (req.logFailed && WRITE_METHODS.includes(req.method)) {
    return res.status(503).json({
      error: "Изменение данных невозможно из-за проблем с доступом к файлу логов",
    });
  }
  next();
}

module.exports = requireLog;
