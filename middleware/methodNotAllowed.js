function methodNotAllowed(...methods) {
  const allowed = methods.join(", ");

  return (req, res) => {
    res.set("Allow", allowed);
    res.status(405).json({
      error: `Метод ${req.method} не поддерживается для этого адреса. Доступные методы: ${allowed}`,
    });
  };
}

module.exports = methodNotAllowed;
