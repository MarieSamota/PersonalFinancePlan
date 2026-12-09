const crypto = require("crypto");

function getStorageKey(req, res) {
  const secret =
    process.env.STORAGE_KEY_SECRET ||
    process.env.JWT_SECRET ||
    "pz4-storage-fallback-secret";
  const key = crypto
    .createHmac("sha256", secret)
    .update(`pz4-storage:${req.user.id}`)
    .digest("base64");

  res.json({
    key,
    algorithm: "AES-256-GCM",
  });
}

module.exports = { getStorageKey };
