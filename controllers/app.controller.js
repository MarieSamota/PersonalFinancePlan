const { MAX_INT } = require("../validators/fields");

const RESOURCES = {
  transactions: { title: "Транзакции", one: "Транзакция", create: "Новая транзакция", edit: "Изменение транзакции" },
  budgets: { title: "Бюджеты", one: "Бюджет", create: "Новый бюджет", edit: "Изменение бюджета" },
  goals: { title: "Цели", one: "Цель", create: "Новая цель", edit: "Изменение цели" },
};

function resourceOf(req) {
  return Object.hasOwn(RESOURCES, req.params.resource) ? req.params.resource : null;
}

function idOf(req) {
  const value = req.params.id;
  const id = Number(value);
  return /^\d{1,10}$/.test(value) && id >= 1 && id <= MAX_INT ? id : null;
}

function show(res, resource, page, id, title) {
  res.render("app/page", { title, resources: RESOURCES, resource, page, id });
}

function login(req, res) {
  res.render("app/login", { title: "Вход" });
}

function home(req, res) {
  res.redirect(`/app/transactions${res.locals.auth}`);
}

function list(req, res, next) {
  const resource = resourceOf(req);
  if (!resource) {
    return next();
  }
  show(res, resource, "list", "", RESOURCES[resource].title);
}

function createForm(req, res, next) {
  const resource = resourceOf(req);
  if (!resource) {
    return next();
  }
  show(res, resource, "create", "", RESOURCES[resource].create);
}

function item(req, res, next) {
  const resource = resourceOf(req);
  const id = idOf(req);
  if (!resource || id === null) {
    return next();
  }
  show(res, resource, "item", id, RESOURCES[resource].one);
}

function editForm(req, res, next) {
  const resource = resourceOf(req);
  const id = idOf(req);
  if (!resource || id === null) {
    return next();
  }
  show(res, resource, "edit", id, RESOURCES[resource].edit);
}

module.exports = { login, home, list, createForm, item, editForm };
