function today() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Minsk" });
}

module.exports = { today };
