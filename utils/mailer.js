const nodemailer = require("nodemailer");

const SERVER_URL = process.env.SERVER_URL || "http://localhost:3000";
const TIMEOUTS = {
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 15000,
};

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((resolve, reject) => {
      setTimeout(() => reject(new Error("нет ответа")), ms).unref();
    }),
  ]);
}

async function createMailer() {
  if (process.env.SMTP_HOST) {
    const port = Number(process.env.SMTP_PORT) || 465;
    const secure = process.env.SMTP_SECURE
      ? process.env.SMTP_SECURE === "true"
      : port === 465 || port === 2465;
    return {
      transport: nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        ...TIMEOUTS,
      }),
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      name: process.env.SMTP_HOST,
      isTest: false,
    };
  }
  try {
    const account = await withTimeout(nodemailer.createTestAccount(), 10000);
    return {
      transport: nodemailer.createTransport({
        host: account.smtp.host,
        port: account.smtp.port,
        secure: account.smtp.secure,
        auth: { user: account.user, pass: account.pass },
        ...TIMEOUTS,
      }),
      from: account.user,
      name: "тестовый ящик Ethereal",
      isTest: true,
    };
  } catch (err) {
    console.error(`Тестовый ящик Ethereal недоступен – ${err.message}`);
    return null;
  }
}

let mailerPromise = null;

function getMailer() {
  if (!mailerPromise) {
    mailerPromise = createMailer();
  }
  return mailerPromise;
}

async function checkMailer() {
  if (process.env.MAIL_BRIDGE_SOCKET) {
    console.log("Почта: письма отправляются через локальный mail-bridge");
    return;
  }
  const mailer = await getMailer();
  if (!mailer) {
    console.log("Почта не настроена: ссылки подтверждения выводятся в консоль");
    return;
  }
  try {
    await mailer.transport.verify();
    console.log(`Почта: письма отправляются через ${mailer.name}`);
  } catch (err) {
    console.error(`Почта: не удалось подключиться к ${mailer.name} – ${err.message}`);
  }
}

function sendViaBridge(socketPath, email, token) {
  const http = require("http");
  const payload = JSON.stringify({ email, token });
  return new Promise((resolve, reject) => {
    const request = http.request(
      {
        socketPath,
        path: "/verify",
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload),
        },
        timeout: 15000,
      },
      (response) => {
        response.resume();
        response.on("end", () => {
          if (response.statusCode === 204) {
            resolve();
          } else {
            reject(new Error(`Ошибка отправки письма (код ${response.statusCode})`));
          }
        });
      },
    );
    request.on("timeout", () => request.destroy(new Error("Время отправки истекло")));
    request.on("error", reject);
    request.end(payload);
  });
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildVerificationEmail(link) {
  const safeLink = escapeHtml(link);
  const font = "'Nunito',-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";
  const subject = "Подтверждение почты в Kupiika";
  const text = [
    "Здравствуйте!",
    "",
    "Вы указали этот адрес при регистрации в Kupiika.",
    "Чтобы подтвердить почту и войти в свой план на месяц, откройте ссылку:",
    link,
    "",
    "Если это были не вы, просто проигнорируйте это письмо.",
    "",
    "--",
    "Kupiika · личные финансы без суеты",
  ].join("\n");

  const html = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#f2f3f0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f3f0;">
  <tr>
    <td align="center" style="padding:28px 12px;">
      <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px;background:#ffffff;border:1px solid #e3e7e4;border-radius:24px;overflow:hidden;">
        <tr>
          <td style="background:#2e3a40;padding:24px 32px;border-bottom:4px solid #c9d5b5;">
            <span style="font:800 24px/1 ${font};letter-spacing:-0.02em;color:#f2f3f0;">Kupiika</span>
            <span style="font:600 13px/1 ${font};color:#a9bccb;padding-left:10px;">личные финансы без суеты</span>
          </td>
        </tr>
        <tr>
          <td style="padding:32px 32px 24px;">
            <h1 style="margin:0 0 14px;font:800 22px/1.3 ${font};letter-spacing:-0.02em;color:#2e3a40;">Подтвердите почту</h1>
            <p style="margin:0 0 16px;font:500 16px/1.6 ${font};color:#2e3a40;">Здравствуйте! Вы указали этот адрес при регистрации в Kupiika.</p>
            <p style="margin:0 0 24px;font:500 16px/1.6 ${font};color:#56626a;">Нажмите на кнопку ниже, чтобы подтвердить адрес и войти в свой план на месяц.</p>
            <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
              <tr>
                <td align="center" style="background:#535435;border-radius:999px;">
                  <a href="${safeLink}" style="display:inline-block;padding:14px 30px;font:800 16px/1 ${font};color:#f2f3f0;text-decoration:none;border-radius:999px;">Подтвердить почту</a>
                </td>
              </tr>
            </table>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="background:#f2f3f0;border:1px solid #dce2e3;border-radius:16px;padding:14px 18px;">
                  <p style="margin:0 0 6px;font:700 12px/1.4 ${font};color:#56626a;">Если кнопка не открывается, скопируйте ссылку в браузер:</p>
                  <p style="margin:0;font:600 13px/1.5 ${font};word-break:break-all;"><a href="${safeLink}" style="color:#4f6d7e;text-decoration:underline;">${safeLink}</a></p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:18px 32px 26px;border-top:1px solid #e3e7e4;font:500 12px/1.6 ${font};color:#56626a;">
            Вы получили это письмо, потому что этот адрес указали при регистрации в Kupiika. Если это были не вы, просто проигнорируйте письмо.
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;

  return { subject, text, html };
}

async function sendVerificationEmail(email, token) {
  if (process.env.MAIL_BRIDGE_SOCKET) {
    await sendViaBridge(process.env.MAIL_BRIDGE_SOCKET, email, token);
    return;
  }
  const link = `${SERVER_URL}/api/auth/verify-email/${token}`;
  const mailer = await getMailer();
  if (!mailer) {
    console.log(`Подтверждение email для ${email}: ${link}`);
    return;
  }
  const message = buildVerificationEmail(link);
  const info = await mailer.transport.sendMail({
    from: `"Kupiika" <${mailer.from}>`,
    to: email,
    subject: message.subject,
    text: message.text,
    html: message.html,
  });
  if (mailer.isTest) {
    console.log(`Письмо для ${email}: ${nodemailer.getTestMessageUrl(info)}`);
  }
}

module.exports = { checkMailer, sendVerificationEmail, buildVerificationEmail, escapeHtml };
