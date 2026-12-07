const crypto = require("crypto");
const { UniqueConstraintError } = require("sequelize");
const HttpError = require("./httpError");

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 6;

function generateInviteCode() {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
  }
  return code;
}

async function withInviteCode(create) {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await create(generateInviteCode());
    } catch (err) {
      if (!(err instanceof UniqueConstraintError)) {
        throw err;
      }
    }
  }
  throw new HttpError(
    500,
    "Не удалось создать код приглашения, попробуйте ещё раз",
  );
}

module.exports = { generateInviteCode, withInviteCode };
