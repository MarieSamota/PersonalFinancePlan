const root = document.getElementById("app");
const { resource, page, id } = root.dataset;
const userId = Number(root.dataset.user);
const isMain = root.dataset.main === "true";
const auth = new URLSearchParams(location.search).get("auth");
const q = `?auth=${auth}`;

const CONFLICT_PREFIX = "Запись уже изменена другим пользователем";

function formatAmount(value) {
  return Number(value).toFixed(2);
}

function formatDate(value) {
  if (!value) {
    return "–";
  }
  const [year, month, day] = value.split("-");
  return `${day}.${month}.${year}`;
}

function formatMonth(value) {
  const [year, month] = value.split("-");
  return `${month}.${year}`;
}

function addCents(a, b) {
  return Math.round((a + b) * 100) / 100;
}

function ownerLabel(record) {
  if (record.ownerId === null) {
    return "Общий";
  }
  return record.ownerId === userId ? "Личный" : `Личный, Пользователь ${record.ownerId}`;
}

function canEdit(record) {
  if (record.ownerId === undefined) {
    return true;
  }
  return record.ownerId === null ? isMain : record.ownerId === userId;
}

const RESOURCES = {
  transactions: {
    listQuery: "sort=date&order=desc",
    listName: "списку транзакций",
    created: "Транзакция добавлена",
    deleted: "Транзакция удалена",
    gone: "транзакция уже удалена другим пользователем",
    changed: "Транзакция изменена другим пользователем – показаны актуальные данные",
    empty: "Транзакций пока нет.",
    fields: [
      { name: "description", label: "Название", type: "text" },
      { name: "amount", label: "Сумма", type: "amount" },
      { name: "type", label: "Тип", type: "select", options: [["expense", "Расход"], ["income", "Доход"]] },
      { name: "category", label: "Категория", type: "text" },
      { name: "date", label: "Дата", type: "date" },
      { name: "isRecurring", label: "Регулярная транзакция", type: "checkbox" },
    ],
    title: (t) => t.description || t.category,
    row: (t) => ({
      sub: [formatDate(t.date), t.description ? t.category : ""],
      right: `${t.type === "income" ? "+" : "-"}${formatAmount(t.amount)}`,
      rightClass: t.type,
    }),
    info: (t) => [
      ["Сумма", `${t.type === "income" ? "+" : "-"}${formatAmount(t.amount)}`],
      ["Тип", t.type === "income" ? "Доход" : "Расход"],
      ["Дата", formatDate(t.date)],
      ["Категория", t.category],
      ["Регулярная", t.isRecurring ? "Да" : "Нет"],
    ],
    patches: [
      {
        verb: "изменить",
        button: (t) => (t.isRecurring ? "Сделать разовой" : "Сделать регулярной"),
        body: (t) => ({ isRecurring: !t.isRecurring }),
        done: (t) => (t.isRecurring ? "Транзакция отмечена как регулярная" : "Транзакция отмечена как разовая"),
      },
    ],
  },
  budgets: {
    listQuery: "sort=month&order=desc",
    listName: "списку бюджетов",
    created: "Бюджет добавлен",
    deleted: "Бюджет удалён",
    gone: "бюджет уже удалён другим пользователем",
    changed: "Бюджет изменён другим пользователем – показаны актуальные данные",
    empty: "Бюджетов пока нет.",
    fields: [
      { name: "category", label: "Категория", type: "text" },
      { name: "limitAmount", label: "Лимит на месяц", type: "amount" },
      { name: "month", label: "Месяц", type: "month" },
    ],
    title: (b) => b.category,
    owned: true,
    row: (b) => ({
      sub: [formatMonth(b.month), b.ownerId === null ? "" : ownerLabel(b)],
      right: formatAmount(b.limitAmount),
    }),
    info: (b) => [
      ["Месяц", formatMonth(b.month)],
      ["Лимит", formatAmount(b.limitAmount)],
      ["Доступ", ownerLabel(b)],
    ],
    patches: [
      {
        verb: "изменить лимит",
        input: "Новый лимит",
        button: () => "Изменить лимит",
        body: (b, value) => ({ limitAmount: value }),
        done: (b) => `Лимит изменён на ${formatAmount(b.limitAmount)}`,
      },
    ],
  },
  goals: {
    listQuery: "",
    listName: "списку целей",
    created: "Цель добавлена",
    deleted: "Цель удалена",
    gone: "цель уже удалена другим пользователем",
    changed: "Цель изменена другим пользователем – показаны актуальные данные",
    empty: "Целей пока нет.",
    fields: [
      { name: "title", label: "Название", type: "text" },
      { name: "targetAmount", label: "Сколько накопить", type: "amount" },
      { name: "savedAmount", label: "Уже накоплено", type: "amount" },
      { name: "deadline", label: "Срок", type: "date" },
    ],
    title: (g) => g.title,
    owned: true,
    row: (g) => ({
      sub: [g.deadline ? `до ${formatDate(g.deadline)}` : "без срока", g.ownerId === null ? "" : ownerLabel(g)],
      right: `${formatAmount(g.savedAmount)} / ${formatAmount(g.targetAmount)}`,
    }),
    info: (g) => [
      ["Цель", formatAmount(g.targetAmount)],
      ["Накоплено", formatAmount(g.savedAmount)],
      ["Срок", g.deadline ? formatDate(g.deadline) : "без срока"],
      ["Доступ", ownerLabel(g)],
    ],
    patches: [
      {
        verb: "пополнить",
        shared: true,
        input: "Сумма пополнения",
        button: () => "Пополнить",
        body: (g, value) => ({ savedAmount: addCents(g.savedAmount, value) }),
        done: (g, value) => `Цель пополнена на ${formatAmount(value)}`,
      },
      {
        verb: "изменить сумму цели",
        input: "Новая сумма цели",
        button: () => "Изменить сумму",
        check: (g, value) =>
          value < g.savedAmount ? `Сумма цели не может быть меньше накопленного (${formatAmount(g.savedAmount)})` : null,
        body: (g, value) => ({ targetAmount: value }),
        done: (g) => `Сумма цели изменена на ${formatAmount(g.targetAmount)}`,
      },
    ],
  },
};

const config = RESOURCES[resource];
const listUrl = `/app/${resource}${q}`;
const itemUrl = (itemId) => `/app/${resource}/${itemId}${q}`;

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([key, value]) => {
    if (key === "text") {
      node.textContent = value;
    } else if (key === "onclick" || key === "onsubmit" || key === "oninput") {
      node[key] = value;
    } else {
      node.setAttribute(key, value);
    }
  });
  children.forEach((child) => node.append(child));
  return node;
}

function showToast(kind, content, seconds, closable) {
  const box = el("div", { class: `toast ${kind}` }, [
    el("span", { class: "toast-icon", text: kind === "ok" ? "✓" : "!" }),
    el("div", { class: "toast-body" }, content),
  ]);
  if (closable) {
    box.append(el("button", { class: "toast-close", type: "button", "aria-label": "Закрыть", text: "×", onclick: () => box.remove() }));
  }
  const bar = el("div", { class: "toast-bar" });
  bar.style.animationDuration = `${seconds}s`;
  box.append(bar);
  document.getElementById("toasts").append(box);
  return box;
}

function toast(text, kind = "ok") {
  const box = showToast(kind, [text], 4, true);
  setTimeout(() => box.remove(), 4000);
}

function flash(text) {
  sessionStorage.setItem("flash", text);
}

function showFlash() {
  const text = sessionStorage.getItem("flash");
  if (text) {
    sessionStorage.removeItem("flash");
    toast(text);
  }
}

let leaving = false;

function leave(text, url, label, target) {
  if (leaving) {
    return;
  }
  leaving = true;
  root.querySelectorAll("button, input, select").forEach((control) => {
    control.disabled = true;
  });
  root.querySelectorAll(".actions a").forEach((link) => link.classList.add("disabled"));

  let seconds = 10;
  const timer = el("div", { class: "toast-timer" });
  const showTime = () => {
    timer.textContent = `Переход к ${target} через ${seconds} с`;
  };
  showTime();
  showToast("error", [el("div", { text }), timer, el("a", { class: "btn-back", href: url, text: label })], seconds, false);

  const countdown = setInterval(() => {
    seconds -= 1;
    if (seconds === 0) {
      clearInterval(countdown);
      location.href = url;
      return;
    }
    showTime();
  }, 1000);
}

async function api(method, path, body) {
  const options = { method, headers: {} };
  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  const separator = path.includes("?") ? "&" : "?";
  let response;
  try {
    response = await fetch(`/api/v1/${resource}${path}${separator}auth=${auth}`, options);
  } catch {
    return { status: 0, data: { error: "Нет связи с сервером" } };
  }
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { error: "Сервер вернул неожиданный ответ" };
  }
  return { status: response.status, data };
}

function messages(data, fields) {
  if (data && Array.isArray(data.details)) {
    return data.details.map((detail) => {
      const field = fields.find((f) => f.name === detail.field);
      if (!field) {
        return detail.message;
      }
      const text = detail.message.replace(`Поле ${field.name}`, `Поле «${field.label}»`);
      return field.type === "month" ? text.replace("ГГГГ-ММ", "ММ.ГГГГ") : text;
    });
  }
  return [(data && data.error) || "Не удалось выполнить действие"];
}

function handleFailure(result, verb, onConflict) {
  if (result.status === 404) {
    leave(`Невозможно ${verb}: ${config.gone}`, listUrl, "Вернуться к списку", config.listName);
    return;
  }
  if (result.status === 409 && result.data && String(result.data.error).startsWith(CONFLICT_PREFIX)) {
    toast(config.changed, "error");
    onConflict();
    return;
  }
  if (result.status === 401) {
    leave(result.data.error, "/app/login", "Ко входу", "странице входа");
    return;
  }
  messages(result.data, config.fields).forEach((text) => toast(text, "error"));
}

function filterAmount(input) {
  input.oninput = () => {
    let value = input.value.replace(",", ".").replace(/[^\d.]/g, "");
    const dot = value.indexOf(".");
    if (dot !== -1) {
      value = value.slice(0, dot + 1) + value.slice(dot + 1).replace(/\./g, "");
    }
    const [whole, fraction] = value.split(".");
    value = whole.slice(0, 13);
    if (fraction !== undefined) {
      value += `.${fraction.slice(0, 2)}`;
    }
    input.value = value;
  };
}

function filterMonth(input) {
  input.oninput = () => {
    const digits = input.value.replace(/\D/g, "").slice(0, 6);
    input.value = digits.length > 2 ? `${digits.slice(0, 2)}.${digits.slice(2)}` : digits;
  };
}

function monthValue(text) {
  const match = /^(\d{2})\.(\d{4})$/.exec(text);
  return match ? `${match[2]}-${match[1]}` : text;
}

function amountValue(text) {
  return /^\d+(\.\d{1,2})?$/.test(text) ? Number(text) : text;
}

async function renderList() {
  const top = el("div", { class: "page-top between" }, [
    el("h1", { text: document.title.split(" – ")[0] }),
    el("a", { class: "btn", href: `/app/${resource}/new${q}`, text: "Добавить" }),
  ]);
  root.replaceChildren(top, el("p", { class: "muted", text: "Загрузка..." }));

  const result = await api("GET", config.listQuery ? `?${config.listQuery}` : "");
  if (result.status !== 200) {
    root.replaceChildren(top);
    messages(result.data, []).forEach((text) => toast(text, "error"));
    return;
  }
  if (result.data.length === 0) {
    root.replaceChildren(top, el("p", { text: config.empty }));
    return;
  }

  const list = el("div", { class: "list" });
  result.data.forEach((record) => {
    const row = config.row(record);
    list.append(
      el("a", { class: "tx", href: itemUrl(record.id) }, [
        el("div", { class: "tx-main" }, [
          el("div", { class: "tx-title", text: config.title(record) }),
          el("div", { class: "tx-sub" }, row.sub.filter(Boolean).map((text) => el("span", { text }))),
        ]),
        el("div", { class: `tx-amount ${row.rightClass || ""}`, text: row.right }),
        el("span", { class: "chev" }),
      ]),
    );
  });
  root.replaceChildren(top, list);
}

async function renderItem() {
  const result = await api("GET", `/${id}`);
  if (result.status === 404) {
    root.replaceChildren(el("p", { class: "muted", text: "Запись не найдена." }));
    leave("Запись не найдена: возможно, её удалил другой пользователь", listUrl, "Вернуться к списку", config.listName);
    return;
  }
  if (result.status !== 200) {
    root.replaceChildren();
    messages(result.data, []).forEach((text) => toast(text, "error"));
    return;
  }
  drawItem(result.data);
}

function drawItem(record) {
  const editable = canEdit(record);
  const allowed = config.patches.filter((patch) => editable || (patch.shared && record.ownerId === null));
  const patchRows = allowed.map((patch) => {
    const controls = [];
    let input = null;
    if (patch.input) {
      input = el("input", { type: "text", inputmode: "decimal", placeholder: patch.input, autocomplete: "off" });
      filterAmount(input);
      controls.push(input);
    }
    controls.push(
      el("button", {
        class: "btn",
        type: "button",
        text: patch.button(record),
        onclick: () => sendPatch(record, patch, input),
      }),
    );
    return el("div", { class: "inline" }, controls);
  });

  root.replaceChildren(
    el("div", { class: "page-top" }, [el("a", { class: "btn-back", href: listUrl, text: "Назад к списку" })]),
    el("div", { class: "card" }, [
      el("h2", { class: "card-title", text: config.title(record) }),
      el(
        "div",
        { class: "info-rows" },
        config.info(record).map(([key, value]) =>
          el("div", { class: "info-row" }, [el("span", { class: "k", text: key }), el("span", { text: value })]),
        ),
      ),
      ...(patchRows.length > 0 || editable
        ? [
            el("div", { class: "actions" }, [
              el("div", { class: "patches" }, patchRows),
              ...(editable
                ? [
                    el("div", { class: "inline actions-end" }, [
                      el("a", { class: "btn btn-outline", href: `/app/${resource}/${record.id}/edit${q}`, text: "Изменить" }),
                      el("button", { class: "btn btn-danger", type: "button", text: "Удалить", onclick: () => sendDelete(record) }),
                    ]),
                  ]
                : []),
            ]),
          ]
        : []),
    ]),
  );
}

async function sendPatch(record, patch, input) {
  let value;
  if (input) {
    if (!/^\d+(\.\d{1,2})?$/.test(input.value) || Number(input.value) <= 0) {
      toast("Введите сумму больше нуля", "error");
      return;
    }
    value = Number(input.value);
    const problem = patch.check ? patch.check(record, value) : null;
    if (problem) {
      toast(problem, "error");
      return;
    }
  }
  const body = { ...patch.body(record, value), version: record.version };
  const result = await api("PATCH", `/${record.id}`, body);
  if (result.status === 200) {
    toast(patch.done(result.data, value));
    drawItem(result.data);
    return;
  }
  handleFailure(result, patch.verb, renderItem);
}

async function sendDelete(record) {
  const result = await api("DELETE", `/${record.id}`);
  if (result.status === 204) {
    flash(config.deleted);
    location.href = listUrl;
    return;
  }
  handleFailure(result, "удалить", renderItem);
}

const ACCESS_FIELD = { name: "personal", label: "Доступ", type: "select", options: [["false", "Общий"], ["true", "Личный"]] };

function formFields() {
  return page === "create" && config.owned && isMain ? [...config.fields, ACCESS_FIELD] : config.fields;
}

function buildForm(record, fields) {
  const inputs = {};
  const rows = fields.map((field) => {
    const value = record ? record[field.name] : undefined;
    if (field.type === "checkbox") {
      const box = el("input", { type: "checkbox", name: field.name });
      box.checked = Boolean(value);
      inputs[field.name] = box;
      return el("div", { class: "field" }, [el("label", { class: "check" }, [box, field.label])]);
    }
    let control;
    if (field.type === "select") {
      control = el(
        "select",
        { id: field.name },
        field.options.map(([optionValue, text]) => el("option", { value: optionValue, text })),
      );
    } else if (field.type === "amount") {
      control = el("input", { type: "text", inputmode: "decimal", autocomplete: "off", maxlength: "16", id: field.name });
      filterAmount(control);
    } else if (field.type === "month") {
      control = el("input", { type: "text", inputmode: "numeric", autocomplete: "off", maxlength: "7", placeholder: "мм.гггг", id: field.name });
      filterMonth(control);
    } else {
      control = el("input", { type: field.type, id: field.name, maxlength: "50" });
    }
    if (value !== undefined && value !== null) {
      control.value = field.type === "amount" ? formatAmount(value) : field.type === "month" ? formatMonth(value) : value;
    }
    inputs[field.name] = control;
    return el("div", { class: "field" }, [el("label", { for: field.name, text: field.label }), control]);
  });
  return { rows, inputs };
}

function collect(inputs, fields) {
  const body = {};
  fields.forEach((field) => {
    const control = inputs[field.name];
    if (field.type === "checkbox") {
      body[field.name] = control.checked;
      return;
    }
    const value = control.value.trim();
    if (value === "") {
      return;
    }
    body[field.name] = field.type === "amount" ? amountValue(value) : field.type === "month" ? monthValue(value) : value;
  });
  if (page === "create" && config.owned) {
    body.personal = isMain ? body.personal === "true" : true;
  }
  return body;
}

async function renderForm() {
  let record = null;
  if (page === "edit") {
    const result = await api("GET", `/${id}`);
    if (result.status === 404) {
      root.replaceChildren(el("p", { class: "muted", text: "Запись не найдена." }));
      leave("Запись не найдена: возможно, её удалил другой пользователь", listUrl, "Вернуться к списку", config.listName);
      return;
    }
    if (result.status !== 200) {
      root.replaceChildren();
      messages(result.data, []).forEach((text) => toast(text, "error"));
      return;
    }
    record = result.data;
  }

  const fields = formFields();
  const { rows, inputs } = buildForm(record, fields);
  const errors = el("ul", { class: "errors" });
  errors.hidden = true;

  const form = el("form", {}, [
    ...rows,
    el("button", { class: "btn", type: "submit", text: page === "edit" ? "Сохранить" : "Добавить" }),
  ]);

  form.onsubmit = async (event) => {
    event.preventDefault();
    errors.hidden = true;
    const body = collect(inputs, fields);
    const result =
      page === "edit"
        ? await api("PUT", `/${record.id}`, { ...body, version: record.version })
        : await api("POST", "", body);

    if (result.status === 200 || result.status === 201) {
      flash(page === "edit" ? "Изменения сохранены" : config.created);
      location.href = page === "edit" ? itemUrl(result.data.id) : listUrl;
      return;
    }
    if (result.status === 400 || (result.status === 409 && !String(result.data.error).startsWith(CONFLICT_PREFIX))) {
      errors.replaceChildren(...messages(result.data, config.fields).map((text) => el("li", { text })));
      errors.hidden = false;
      return;
    }
    handleFailure(result, "сохранить изменения", renderForm);
  };

  root.replaceChildren(
    el("div", { class: "page-top" }, [
      el("a", { class: "btn-back", href: record ? itemUrl(record.id) : listUrl, text: "Назад" }),
    ]),
    el("div", { class: "card" }, [el("h2", { class: "card-title", text: document.title.split(" – ")[0] }), errors, form]),
  );
}

showFlash();
if (page === "list") {
  renderList();
} else if (page === "item") {
  renderItem();
} else {
  renderForm();
}
