const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");

const { round, formatAmount } = require("../utils/money");
const { escapeLike } = require("../utils/escapeLike");
const {
  monthIndex,
  monthKey,
  monthDates,
  budgetRange,
  rangesOverlap,
  budgetPeriod,
} = require("../utils/months");
const {
  buildVerificationEmail,
  sendVerificationEmail,
} = require("../utils/mailer");
const { loginSchema, registerSchema } = require("../validators/auth.schema");
const { transactionSchema } = require("../validators/transaction.schema");
const {
  budgetCreateSchema,
  budgetUpdateSchema,
} = require("../validators/budget.schema");
const { goalCreateSchema } = require("../validators/goal.schema");
const { teamSchema, joinSchema } = require("../validators/team.schema");

describe("utils/money", () => {
  it("rounds floating point amounts to 2 decimals", () => {
    assert.equal(round(10.005), 10.01);
    assert.equal(round(0.1 + 0.2), 0.3);
  });

  it("formats amount with 2 fractional digits", () => {
    const formatted = formatAmount(1234.5);
    assert.match(formatted, /1\s?234,50/);
  });
});

describe("utils/escapeLike", () => {
  it("escapes SQL LIKE special characters", () => {
    assert.equal(escapeLike("100%_off\\test"), "100\\%\\_off\\\\test");
  });
});

describe("utils/months", () => {
  it("converts month keys and indexes symmetrically", () => {
    const idx = monthIndex("2026-12");
    assert.equal(monthKey(idx), "2026-12");
    assert.equal(monthKey(idx + 1), "2027-01");
  });

  it("computes exclusive end date for month ranges", () => {
    assert.deepEqual(monthDates("2026-11", "2026-12"), {
      start: "2026-11-01",
      end: "2027-01-01",
    });
  });

  it("detects overlapping and non-overlapping budget ranges", () => {
    const recurring = budgetRange({
      startMonth: "2026-10",
      periodMonths: 1,
      isRecurring: true,
    });
    const fixedBefore = budgetRange({
      startMonth: "2026-08",
      periodMonths: 2,
      isRecurring: false,
    });
    const fixedOverlap = budgetRange({
      startMonth: "2026-09",
      periodMonths: 3,
      isRecurring: false,
    });
    assert.equal(rangesOverlap(recurring, fixedBefore), false);
    assert.equal(rangesOverlap(recurring, fixedOverlap), true);
  });

  it("calculates budgetPeriod statuses", () => {
    const recurring = { startMonth: "2026-01", periodMonths: 3, isRecurring: true };
    assert.deepEqual(budgetPeriod(recurring, "2025-12"), {
      status: "upcoming",
      from: "2026-01",
      to: "2026-03",
    });
    assert.deepEqual(budgetPeriod(recurring, "2026-05"), {
      status: "active",
      from: "2026-04",
      to: "2026-06",
    });

    const fixed = { startMonth: "2026-01", periodMonths: 2, isRecurring: false };
    assert.deepEqual(budgetPeriod(fixed, "2026-04"), {
      status: "ended",
      from: "2026-01",
      to: "2026-02",
    });
  });
});

describe("validators", () => {
  it("validates register and login payloads", () => {
    const ok = registerSchema.validate({
      email: "  Test@Example.COM ",
      password: "Password1",
    });
    assert.equal(ok.error, undefined);
    assert.equal(ok.value.email, "test@example.com");

    const weak = registerSchema.validate({
      email: "user@example.com",
      password: "onlyletters",
    });
    assert.ok(weak.error);

    const loginOk = loginSchema.validate({
      email: "user@example.com",
      password: "x",
    });
    assert.equal(loginOk.error, undefined);
  });

  it("validates transaction rules including income team restriction", () => {
    const valid = transactionSchema.validate({
      amount: 42.5,
      type: "expense",
      category: "Продукты",
      date: "2026-12-09",
    });
    assert.equal(valid.error, undefined);

    const incomeWithTeam = transactionSchema.validate({
      amount: 100,
      type: "income",
      category: "Зарплата",
      teamId: 1,
    });
    assert.ok(incomeWithTeam.error);

    const badDecimals = transactionSchema.validate({
      amount: 10.123,
      type: "expense",
      category: "Кофе",
    });
    assert.ok(badDecimals.error);
  });

  it("validates budgets, goals and teams", () => {
    assert.equal(
      budgetCreateSchema.validate({
        category: "Еда",
        limitAmount: 500,
        startMonth: "2026-12",
      }).error,
      undefined,
    );
    assert.ok(
      budgetUpdateSchema.validate({
        category: "Еда",
        limitAmount: 500,
        startMonth: "2026-12",
      }).error,
    );
    assert.equal(
      goalCreateSchema.validate({
        title: "Отпуск",
        targetAmount: 1000,
        kind: "save",
        color: "fog",
      }).error,
      undefined,
    );
    assert.equal(teamSchema.validate({ title: "Семья" }).error, undefined);
    assert.equal(
      joinSchema.validate({ code: "ab12cd" }).value.code,
      "AB12CD",
    );
  });
});

describe("utils/mailer", () => {
  it("builds safe HTML and text verification email", () => {
    const link = 'https://example.com/verify?t=abc&x="1"<script>';
    const mail = buildVerificationEmail(link);
    assert.equal(mail.subject, "Подтверждение почты в Kupiika");
    assert.match(mail.text, /Подтвердить|откройте ссылку/i);
    assert.ok(!mail.html.includes("<script>"));
    assert.ok(mail.html.includes("&lt;script&gt;"));
    assert.ok(mail.html.includes("Kupiika"));
  });

  it("sends verification payload over MAIL_BRIDGE_SOCKET", async (t) => {
    const isWin = process.platform === "win32";
    const tmpDir = isWin ? null : fs.mkdtempSync(path.join(os.tmpdir(), "kupiika-mail-test-"));
    const sockPath = isWin
      ? `\\\\.\\pipe\\kupiika-mail-test-${process.pid}-${Date.now()}`
      : path.join(tmpDir, "bridge.sock");
    let received = null;

    const server = http.createServer((req, res) => {
      let body = "";
      req.on("data", (chunk) => {
        body += chunk;
      });
      req.on("end", () => {
        received = { method: req.method, url: req.url, body: JSON.parse(body) };
        res.writeHead(204).end();
      });
    });

    await new Promise((resolve) => server.listen(sockPath, resolve));
    const prevSock = process.env.MAIL_BRIDGE_SOCKET;
    process.env.MAIL_BRIDGE_SOCKET = sockPath;

    t.after(async () => {
      if (prevSock === undefined) {
        delete process.env.MAIL_BRIDGE_SOCKET;
      } else {
        process.env.MAIL_BRIDGE_SOCKET = prevSock;
      }
      await new Promise((resolve) => server.close(resolve));
      if (tmpDir) {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });

    await sendVerificationEmail("user@example.com", "a".repeat(64));
    assert.deepEqual(received, {
      method: "POST",
      url: "/verify",
      body: { email: "user@example.com", token: "a".repeat(64) },
    });
  });
});
