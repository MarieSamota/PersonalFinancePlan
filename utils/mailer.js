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
    return {
      transport: nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        ...TIMEOUTS,
      }),
      from: process.env.SMTP_USER,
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

async function sendVerificationEmail(email, token) {
  const link = `${SERVER_URL}/api/auth/verify-email/${token}`;
  const mailer = await getMailer();
  if (!mailer) {
    console.log(`Подтверждение email для ${email}: ${link}`);
    return;
  }
  const info = await mailer.transport.sendMail({
    from: `"Kupiika" <${mailer.from}>`,
    to: email,
    subject: "Подтверждение почты в Kupiika",
    text: [
      "Здравствуйте!",
      "",
      "Чтобы подтвердить почту и войти в Kupiika, откройте ссылку:",
      link,
      "",
      "Если вы не регистрировались в Kupiika, удалите это письмо.",
    ].join("\n"),
    html: `<p>Здравствуйте!</p>
<p>Чтобы подтвердить почту и войти в Kupiika, нажмите на ссылку:</p>
<p><a href="${link}">Подтвердить почту</a></p>
<p>Если вы не регистрировались в Kupiika, удалите это письмо.</p>`,
  });
  if (mailer.isTest) {
    console.log(`Письмо для ${email}: ${nodemailer.getTestMessageUrl(info)}`);
  }
}

module.exports = { checkMailer, sendVerificationEmail };
