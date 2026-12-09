const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

const HAS_DB = Boolean(process.env.DATABASE_URL);

describe("API integration", { skip: !HAS_DB && "DATABASE_URL is not set" }, () => {
  let server;
  let io;
  let baseUrl;
  let db;

  const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const user1Email = `ci-user1-${suffix}@example.com`;
  const user2Email = `ci-user2-${suffix}@example.com`;
  const password = "TestPassword1";
  let token1;
  let token2;

  async function api(method, urlPath, body, token) {
    const headers = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${baseUrl}${urlPath}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { status: res.status, json, text };
  }

  before(async () => {
    process.env.JWT_SECRET ||= "ci_test_jwt_secret_123456";
    process.env.CLIENT_URL ||= "http://localhost:5173";
    process.env.EMAIL_VERIFICATION = "off";

    const { Server } = require("socket.io");
    const app = require("../app");
    const initSocket = require("../socket");
    db = require("../models");

    server = http.createServer(app);
    io = new Server(server, { cors: { origin: process.env.CLIENT_URL } });
    app.set("io", io);
    initSocket(io);

    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    if (db) {
      await db.User.destroy({ where: { email: [user1Email, user2Email] } });
    }
    if (io) {
      await new Promise((resolve) => io.close(resolve));
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (db) {
      await db.sequelize.close();
    }
  });

  it("handles auth registration, duplicate email, login, profile and method checks", async () => {
    const unauth = await api("GET", "/api/auth/profile");
    assert.equal(unauth.status, 401);

    const badMethod = await api("DELETE", "/api/auth/login");
    assert.equal(badMethod.status, 405);

    const docs = await api("GET", "/api-docs/");
    assert.equal(docs.status, 200);

    const reg1 = await api("POST", "/api/auth/register", {
      email: user1Email,
      password,
    });
    assert.equal(reg1.status, 201);
    assert.equal(reg1.json.isVerified, true);

    const dup = await api("POST", "/api/auth/register", {
      email: user1Email,
      password,
    });
    assert.equal(dup.status, 409);

    const reg2 = await api("POST", "/api/auth/register", {
      email: user2Email,
      password,
    });
    assert.equal(reg2.status, 201);

    const badLogin = await api("POST", "/api/auth/login", {
      email: user1Email,
      password: "WrongPassword1",
    });
    assert.equal(badLogin.status, 401);

    const login1 = await api("POST", "/api/auth/login", {
      email: user1Email,
      password,
    });
    assert.equal(login1.status, 200);
    assert.ok(login1.json.token);
    token1 = login1.json.token;

    const login2 = await api("POST", "/api/auth/login", {
      email: user2Email,
      password,
    });
    assert.equal(login2.status, 200);
    token2 = login2.json.token;

    const profile = await api("GET", "/api/auth/profile", undefined, token1);
    assert.equal(profile.status, 200);
    assert.equal(profile.json.email, user1Email);
  });

  it("performs transaction CRUD, analytics and enforces user isolation", async () => {
    const inc = await api(
      "POST",
      "/api/transactions",
      {
        amount: 1000,
        type: "income",
        category: "Зарплата",
        date: "2026-12-05",
      },
      token1,
    );
    assert.equal(inc.status, 201);

    const exp = await api(
      "POST",
      "/api/transactions",
      {
        amount: 250.5,
        type: "expense",
        category: "Продукты",
        date: "2026-12-06",
      },
      token1,
    );
    assert.equal(exp.status, 201);
    const expId = exp.json.id;

    const foreignRead = await api("GET", `/api/transactions/${expId}`, undefined, token2);
    assert.equal(foreignRead.status, 404);

    const foreignDelete = await api("DELETE", `/api/transactions/${expId}`, undefined, token2);
    assert.equal(foreignDelete.status, 404);

    const analytics = await api(
      "GET",
      "/api/analytics?from=2026-12&to=2026-12",
      undefined,
      token1,
    );
    assert.equal(analytics.status, 200);
    assert.equal(analytics.json.income, 1000);
    assert.equal(analytics.json.expense, 250.5);
    assert.equal(analytics.json.balance, 749.5);

    const updated = await api(
      "PUT",
      `/api/transactions/${expId}`,
      {
        amount: 300,
        type: "expense",
        category: "Продукты",
        date: "2026-12-06",
      },
      token1,
    );
    assert.equal(updated.status, 200);
    assert.equal(Number(updated.json.amount), 300);

    const del = await api("DELETE", `/api/transactions/${expId}`, undefined, token1);
    assert.equal(del.status, 204);
  });

  it("manages budgets, shared goals, and teams", async () => {
    const budget = await api(
      "POST",
      "/api/budgets",
      {
        category: "Транспорт",
        limitAmount: 150,
        startMonth: "2026-12",
      },
      token1,
    );
    assert.equal(budget.status, 201);
    assert.equal(budget.json.version, 1);

    const budgetUpd = await api(
      "PUT",
      `/api/budgets/${budget.json.id}`,
      {
        category: "Транспорт",
        limitAmount: 200,
        startMonth: "2026-12",
        version: 1,
      },
      token1,
    );
    assert.equal(budgetUpd.status, 200);
    assert.equal(budgetUpd.json.version, 2);

    const goal = await api(
      "POST",
      "/api/goals",
      {
        title: "Общая поездка",
        targetAmount: 1000,
        isShared: true,
      },
      token1,
    );
    assert.equal(goal.status, 201);
    assert.ok(goal.json.inviteCode);

    const joined = await api(
      "POST",
      "/api/goals/join",
      { code: goal.json.inviteCode },
      token2,
    );
    assert.equal(joined.status, 200);

    const contrib = await api(
      "POST",
      `/api/goals/${goal.json.id}/contributions`,
      { amount: 200, date: "2026-12-09" },
      token2,
    );
    assert.equal(contrib.status, 201);

    const team = await api("POST", "/api/teams", { title: "Семья" }, token1);
    assert.equal(team.status, 201);
    assert.ok(team.json.inviteCode);

    const teamJoin = await api(
      "POST",
      "/api/teams/join",
      { code: team.json.inviteCode },
      token2,
    );
    assert.equal(teamJoin.status, 200);
  });
});
