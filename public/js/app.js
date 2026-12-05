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
    noun: "транзакцию",
    restored: "Транзакция восстановлена",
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
    noun: "бюджет",
    restored: "Бюджет восстановлен",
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
    noun: "цель",
    restored: "Цель восстановлена",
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
        increment: true,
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

const DELETE_CONFLICT_PREFIX = "Запись изменена другим пользователем после";
const WATCH_MS = 30000;
const EDITING_MS = 20000;
const CHANGED_WHILE_VIEWING = "Пока вы смотрели запись, её изменил другой пользователь. Изменения выделены.";

function userName(id) {
  return id === 1 ? "Главный пользователь" : `Пользователь ${id}`;
}

function editorsText(ids, start) {
  const verb = ids.length > 1 ? "изменяют" : "изменяет";
  return `${start} ${verb} ${ids.map(userName).join(", ")}`;
}

function formatStamp(value) {
  const date = new Date(value);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()} в ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function normalize(field, value) {
  if (field.type === "checkbox") {
    return Boolean(value);
  }
  if (value === undefined || value === null || value === "") {
    return "";
  }
  if (field.type === "amount" && /^\d+(\.\d+)?$/.test(String(value))) {
    return Number(value).toFixed(2);
  }
  return String(value);
}

function sameValue(field, a, b) {
  return normalize(field, a) === normalize(field, b);
}

function showValue(field, value) {
  const text = normalize(field, value);
  if (field.type === "checkbox") {
    return text ? "да" : "нет";
  }
  if (text === "") {
    return "–";
  }
  if (field.type === "date") {
    return formatDate(text);
  }
  if (field.type === "month") {
    return /^\d{4}-\d{2}$/.test(text) ? formatMonth(text) : text;
  }
  if (field.type === "select") {
    const option = field.options.find(([value]) => value === text);
    return option ? option[1] : text;
  }
  return text;
}

function changedFields(before, after) {
  return config.fields.filter((field) => !sameValue(field, before[field.name], after[field.name]));
}

function fieldNames(fields) {
  return fields.map((field) => `«${field.label}»`).join(", ");
}

function isConflict(result, prefix = CONFLICT_PREFIX) {
  return result.status === 409 && result.data && String(result.data.error).startsWith(prefix);
}

function recordBody(record) {
  const body = {};
  config.fields.forEach((field) => {
    body[field.name] = record[field.name];
  });
  return body;
}

function confirmDialog(title, text, confirmText) {
  return new Promise((resolve) => {
    const dialog = el("dialog", { class: "dialog" });
    const close = (answer) => {
      dialog.close();
      dialog.remove();
      resolve(answer);
    };
    dialog.append(
      el("h3", { class: "dialog-title", text: title }),
      ...(text ? [el("p", { class: "dialog-text", text })] : []),
      el("div", { class: "dialog-actions" }, [
        el("button", { class: "btn btn-danger", type: "button", text: confirmText, onclick: () => close(true) }),
        el("button", { class: "btn btn-outline", type: "button", text: "Отмена", onclick: () => close(false) }),
      ]),
    );
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      close(false);
    });
    document.body.append(dialog);
    dialog.showModal();
  });
}

async function renderList() {
  const top = el("div", { class: "page-top between" }, [
    el("h1", { text: document.title.split(" – ")[0] }),
    el("a", { class: "btn", href: `/app/${resource}/new${q}`, text: "Добавить" }),
  ]);
  root.replaceChildren(top, el("p", { class: "muted", text: "Загрузка..." }));

  const [result, versions] = await Promise.all([
    api("GET", config.listQuery ? `?${config.listQuery}` : ""),
    api("GET", "/versions"),
  ]);
  if (result.status !== 200) {
    root.replaceChildren(top);
    messages(result.data, []).forEach((text) => toast(text, "error"));
    return;
  }
  if (result.data.length === 0) {
    root.replaceChildren(top, el("p", { text: config.empty }));
    return;
  }

  const withVersions = new Set(versions.status === 200 ? versions.data.map((v) => v.recordId) : []);
  const list = el("div", { class: "list" });
  result.data.forEach((record) => {
    const row = config.row(record);
    const sub = row.sub.filter(Boolean).map((text) => el("span", { text }));
    if (withVersions.has(record.id)) {
      sub.push(el("span", { class: "mark-version", text: "Есть другая версия" }));
    }
    list.append(
      el("a", { class: "tx", href: itemUrl(record.id) }, [
        el("div", { class: "tx-main" }, [
          el("div", { class: "tx-title", text: config.title(record) }),
          el("div", { class: "tx-sub" }, sub),
        ]),
        el("div", { class: `tx-amount ${row.rightClass || ""}`, text: row.right }),
        el("span", { class: "chev" }),
      ]),
    );
  });
  root.replaceChildren(top, list);
}

const item = {
  shown: null,
  highlightFrom: null,
  notice: null,
  editors: [],
  versions: [],
  reviewing: null,
  typed: {},
  deleted: false,
  timer: null,
  checking: false,
};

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
  item.shown = result.data;
  await loadExtras();
  drawItem();
  item.timer = setInterval(() => checkItem(false), WATCH_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      checkItem(true);
    }
  });
}

async function loadExtras() {
  const [status, versions] = await Promise.all([
    api("GET", `/${item.shown.id}/editors`),
    api("GET", `/${item.shown.id}/versions`),
  ]);
  item.editors = status.status === 200 ? status.data.editors : [];
  item.versions = versions.status === 200 ? versions.data : [];
}

async function checkItem(withVersions) {
  if (item.checking || item.deleted) {
    return;
  }
  item.checking = true;
  try {
    const status = await api("GET", `/${item.shown.id}/editors`);
    if (status.status === 404) {
      showDeleted();
      return;
    }
    if (status.status !== 200) {
      return;
    }
    if (status.data.version !== item.shown.version) {
      await refreshShown("Запись изменил другой пользователь. Изменения выделены.");
      return;
    }
    let redraw = String(status.data.editors) !== String(item.editors);
    item.editors = status.data.editors;
    if (withVersions) {
      const versions = await api("GET", `/${item.shown.id}/versions`);
      if (versions.status === 200 && JSON.stringify(versions.data) !== JSON.stringify(item.versions)) {
        item.versions = versions.data;
        redraw = true;
      }
    }
    if (redraw) {
      drawItem();
    }
  } finally {
    item.checking = false;
  }
}

async function refreshShown(text) {
  const result = await api("GET", `/${item.shown.id}`);
  if (result.status === 404) {
    showDeleted();
    return;
  }
  if (result.status !== 200) {
    messages(result.data, []).forEach((message) => toast(message, "error"));
    return;
  }
  item.highlightFrom = item.highlightFrom || item.shown;
  item.shown = result.data;
  item.notice = { kind: "warn", text };
  await loadExtras();
  drawItem();
}

function infoRows(record, previous) {
  const before = previous ? new Map(config.info(previous)) : null;
  return config.info(record).map(([key, value]) => {
    const was = before ? before.get(key) : undefined;
    const changed = was !== undefined && was !== value;
    return el("div", { class: changed ? "info-row changed" : "info-row" }, [
      el("span", { class: "k", text: key }),
      el("span", {}, changed ? [el("s", { class: "was", text: was }), value] : [value]),
    ]);
  });
}

function drawItem() {
  const record = item.shown;
  const editable = canEdit(record);
  const allowed = config.patches.filter((patch) => editable || (patch.shared && record.ownerId === null));
  const patchRows = allowed.map((patch) => {
    const controls = [];
    let input = null;
    if (patch.input) {
      input = el("input", { type: "text", inputmode: "decimal", placeholder: patch.input, autocomplete: "off" });
      filterAmount(input);
      input.value = item.typed[patch.verb] || "";
      input.addEventListener("input", () => {
        item.typed[patch.verb] = input.value;
      });
      controls.push(input);
    }
    controls.push(
      el("button", {
        class: "btn",
        type: "button",
        text: patch.button(record),
        onclick: () => sendPatch(patch, input),
      }),
    );
    return el("div", { class: "inline" }, controls);
  });

  const notices = [];
  if (item.notice) {
    notices.push(el("div", { class: `notice ${item.notice.kind}`, text: item.notice.text }));
  }
  if (item.editors.length > 0) {
    notices.push(el("div", { class: "notice info", text: editorsText(item.editors, "Сейчас эту запись") }));
  }

  root.replaceChildren(
    el("div", { class: "page-top" }, [el("a", { class: "btn-back", href: listUrl, text: "Назад к списку" })]),
    el("div", { class: "card" }, [
      el("h2", { class: "card-title", text: config.title(record) }),
      ...notices,
      el("div", { class: "info-rows" }, infoRows(record, item.highlightFrom)),
      ...item.versions.map(versionBlock),
      ...(patchRows.length > 0 || editable
        ? [
            el("div", { class: "actions" }, [
              el("div", { class: "patches" }, patchRows),
              ...(editable
                ? [
                    el("div", { class: "inline actions-end" }, [
                      el("button", { class: "btn btn-outline", type: "button", text: "Изменить", onclick: openEdit }),
                      el("button", { class: "btn btn-danger", type: "button", text: "Удалить", onclick: askDelete }),
                    ]),
                  ]
                : []),
            ]),
          ]
        : []),
    ]),
  );
}

function versionBlock(version) {
  const record = item.shown;
  const differs = changedFields(record, version.data);
  const mayApply = canEdit(record);
  const mayReject = mayApply || version.authorId === userId;
  const who = version.authorId === userId ? "Вы сохранили" : `${userName(version.authorId)} сохранил`;
  const text = `${who} другую версию этой записи ${formatStamp(version.createdAt)}. ${
    differs.length > 0 ? `Отличаются поля: ${fieldNames(differs)}.` : "Она совпадает с текущей записью."
  }`;

  const buttons = [];
  if (mayApply && differs.length > 0 && item.reviewing !== version.id) {
    buttons.push(
      el("button", {
        class: "btn",
        type: "button",
        text: "Рассмотреть",
        onclick: () => {
          item.reviewing = version.id;
          drawItem();
        },
      }),
    );
  }
  if (mayReject) {
    buttons.push(
      el("button", {
        class: "btn btn-outline",
        type: "button",
        text: differs.length > 0 ? "Отклонить" : "Убрать",
        onclick: () => rejectVersion(version),
      }),
    );
  }

  const parts = [el("div", { text })];
  if (item.reviewing === version.id && mayApply) {
    parts.push(compareBlock(version, differs));
  } else if (buttons.length > 0) {
    parts.push(el("div", { class: "inline" }, buttons));
  }
  return el("div", { class: "version-box" }, parts);
}

function choiceRows(fields, mine, theirs, mineLabel, theirsLabel, name) {
  return fields.map((field) =>
    el("div", { class: "choice" }, [
      el("div", { class: "choice-label", text: field.label }),
      el("label", { class: "check" }, [
        el("input", { type: "radio", name: `${name}-${field.name}`, value: "theirs" }),
        `${theirsLabel}: ${showValue(field, theirs[field.name])}`,
      ]),
      el("label", { class: "check" }, [
        el("input", { type: "radio", name: `${name}-${field.name}`, value: "mine", checked: "" }),
        `${mineLabel}: ${showValue(field, mine[field.name])}`,
      ]),
    ]),
  );
}

function readChoices(box, fields, name) {
  const choices = {};
  fields.forEach((field) => {
    const picked = box.querySelector(`input[name="${name}-${field.name}"]:checked`);
    choices[field.name] = picked ? picked.value : "mine";
  });
  return choices;
}

function compareBlock(version, differs) {
  const box = el("div", { class: "compare" }, [
    el("div", { class: "muted", text: "Выберите, какое значение оставить в каждом поле:" }),
    ...choiceRows(differs, version.data, item.shown, "В версии", "Сейчас", `v${version.id}`),
  ]);
  box.append(
    el("div", { class: "inline" }, [
      el("button", {
        class: "btn",
        type: "button",
        text: "Применить выбранное",
        onclick: () => applyVersion(version, readChoices(box, differs, `v${version.id}`)),
      }),
      el("button", {
        class: "btn btn-outline",
        type: "button",
        text: "Отмена",
        onclick: () => {
          item.reviewing = null;
          drawItem();
        },
      }),
    ]),
  );
  return box;
}

async function applyVersion(version, choices) {
  const body = recordBody(item.shown);
  Object.entries(choices).forEach(([name, choice]) => {
    if (choice === "mine") {
      body[name] = version.data[name];
    }
  });
  const result = await api("PUT", `/${item.shown.id}`, { ...body, version: item.shown.version });
  if (result.status === 200) {
    await api("DELETE", `/${item.shown.id}/versions/${version.id}`);
    item.shown = result.data;
    item.highlightFrom = null;
    item.notice = null;
    item.reviewing = null;
    await loadExtras();
    toast("Версия применена");
    drawItem();
    return;
  }
  if (result.status === 404) {
    showDeleted();
    return;
  }
  if (isConflict(result)) {
    await refreshShown("Пока вы сравнивали, запись изменил другой пользователь. Изменения выделены – рассмотрите версию ещё раз.");
    return;
  }
  messages(result.data, config.fields).forEach((text) => toast(text, "error"));
}

async function rejectVersion(version) {
  const result = await api("DELETE", `/${item.shown.id}/versions/${version.id}`);
  if (result.status !== 204 && result.status !== 404) {
    messages(result.data, []).forEach((text) => toast(text, "error"));
    return;
  }
  item.versions = item.versions.filter((v) => v.id !== version.id);
  item.reviewing = null;
  toast("Версия отклонена");
  drawItem();
}

async function openEdit() {
  const status = await api("GET", `/${item.shown.id}/editors`);
  if (status.status === 404) {
    showDeleted();
    return;
  }
  if (status.status === 200 && status.data.version !== item.shown.version) {
    await refreshShown(`${CHANGED_WHILE_VIEWING} Проверьте их и нажмите «Изменить» ещё раз.`);
    return;
  }
  location.href = `/app/${resource}/${item.shown.id}/edit${q}`;
}

async function askDelete() {
  const status = await api("GET", `/${item.shown.id}/editors`);
  if (status.status === 404) {
    showDeleted();
    return;
  }
  if (status.status === 200 && status.data.version !== item.shown.version) {
    await refreshShown(`${CHANGED_WHILE_VIEWING} Если запись всё равно не нужна, нажмите «Удалить» ещё раз.`);
    return;
  }
  const editors = status.status === 200 ? status.data.editors : [];
  const warning =
    editors.length > 0
      ? `${editorsText(editors, "Сейчас эту запись")}. ${editors.length > 1 ? "Их" : "Его"} изменения не попадут в эту запись, но их можно будет сохранить как новую запись.`
      : "";
  const yes = await confirmDialog(`Удалить ${config.noun} «${config.title(item.shown)}»?`, warning, "Удалить");
  if (yes) {
    sendDelete();
  }
}

async function sendDelete() {
  const result = await api("DELETE", `/${item.shown.id}?version=${item.shown.version}`);
  if (result.status === 204) {
    flash(config.deleted);
    location.href = listUrl;
    return;
  }
  if (result.status === 404) {
    showDeleted();
    return;
  }
  if (isConflict(result, DELETE_CONFLICT_PREFIX)) {
    await refreshShown(`${CHANGED_WHILE_VIEWING} Если запись всё равно не нужна, нажмите «Удалить» ещё раз.`);
    return;
  }
  handleFailure(result, "удалить", renderItem);
}

async function sendPatch(patch, input) {
  let value;
  if (input) {
    if (!/^\d+(\.\d{1,2})?$/.test(input.value) || Number(input.value) <= 0) {
      toast("Введите сумму больше нуля", "error");
      return;
    }
    value = Number(input.value);
  }
  let record = item.shown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const problem = patch.check ? patch.check(record, value) : null;
    if (problem) {
      toast(problem, "error");
      return;
    }
    const changes = patch.body(record, value);
    const result = await api("PATCH", `/${record.id}`, { ...changes, version: record.version });
    if (result.status === 200) {
      delete item.typed[patch.verb];
      if (attempt > 0) {
        item.highlightFrom = item.highlightFrom || item.shown;
        item.notice = { kind: "warn", text: "Запись успела изменить другой пользователь – действие выполнено с учётом его изменений, они выделены." };
      }
      item.shown = result.data;
      toast(patch.done(result.data, value));
      drawItem();
      return;
    }
    if (result.status === 404) {
      showDeleted();
      return;
    }
    if (!isConflict(result)) {
      handleFailure(result, patch.verb, renderItem);
      return;
    }
    const fresh = await api("GET", `/${record.id}`);
    if (fresh.status === 404) {
      showDeleted();
      return;
    }
    if (fresh.status !== 200) {
      messages(fresh.data, []).forEach((text) => toast(text, "error"));
      return;
    }
    const touched = Object.keys(changes).some((key) => String(fresh.data[key]) !== String(record[key]));
    if (touched && !patch.increment) {
      item.highlightFrom = item.highlightFrom || item.shown;
      item.shown = fresh.data;
      item.notice = { kind: "warn", text: `${CHANGED_WHILE_VIEWING} Проверьте их и повторите действие.` };
      await loadExtras();
      drawItem();
      return;
    }
    record = fresh.data;
  }
  toast("Запись слишком часто меняется, попробуйте ещё раз", "error");
}

function mayRestore(record) {
  if (!config.owned) {
    return true;
  }
  return record.ownerId === null ? isMain : record.ownerId === userId;
}

function restoreBody(record) {
  const body = recordBody(record);
  Object.keys(body).forEach((key) => {
    if (body[key] === null) {
      delete body[key];
    }
  });
  if (config.owned) {
    body.personal = record.ownerId !== null;
  }
  return body;
}

function showDeleted() {
  item.deleted = true;
  clearInterval(item.timer);
  const record = item.shown;
  const buttons = [];
  if (mayRestore(record)) {
    buttons.push(
      el("button", {
        class: "btn",
        type: "button",
        text: "Восстановить",
        onclick: async () => {
          const result = await api("POST", "", restoreBody(record));
          if (result.status === 201) {
            flash(config.restored);
            location.href = itemUrl(result.data.id);
            return;
          }
          messages(result.data, config.fields).forEach((text) => toast(text, "error"));
        },
      }),
    );
  }
  buttons.push(el("a", { class: "btn btn-outline", href: listUrl, text: "Назад к списку" }));

  root.replaceChildren(
    el("div", { class: "page-top" }, [el("a", { class: "btn-back", href: listUrl, text: "Назад к списку" })]),
    el("div", { class: "card" }, [
      el("h2", { class: "card-title", text: config.title(record) }),
      el("div", {
        class: "notice warn",
        text: `${capitalize(config.gone)}. Ниже показаны данные записи${mayRestore(record) ? " – её можно восстановить как новую" : ""}.`,
      }),
      el("div", { class: "info-rows faded" }, infoRows(record, null)),
      el("div", { class: "actions" }, [el("div", { class: "inline" }, buttons)]),
    ]),
  );
}

const ACCESS_FIELD = { name: "personal", label: "Доступ", type: "select", options: [["false", "Общий"], ["true", "Личный"]] };

function formFields() {
  return page === "create" && config.owned && isMain ? [...config.fields, ACCESS_FIELD] : config.fields;
}

function setInputValue(field, control, value) {
  if (field.type === "checkbox") {
    control.checked = Boolean(value);
    return;
  }
  if (value === undefined || value === null) {
    control.value = "";
    return;
  }
  if (field.type === "amount") {
    control.value = formatAmount(value);
  } else if (field.type === "month") {
    control.value = formatMonth(value);
  } else {
    control.value = value;
  }
}

function readInput(field, control) {
  if (field.type === "checkbox") {
    return control.checked;
  }
  const value = control.value.trim();
  if (value === "") {
    return undefined;
  }
  if (field.type === "amount") {
    return amountValue(value);
  }
  if (field.type === "month") {
    return monthValue(value);
  }
  return value;
}

function buildForm(record, fields) {
  const inputs = {};
  const rowOf = {};
  const rows = fields.map((field) => {
    const value = record ? record[field.name] : undefined;
    let row;
    if (field.type === "checkbox") {
      const box = el("input", { type: "checkbox", name: field.name });
      inputs[field.name] = box;
      row = el("div", { class: "field" }, [el("label", { class: "check" }, [box, field.label])]);
    } else {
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
      inputs[field.name] = control;
      row = el("div", { class: "field" }, [el("label", { for: field.name, text: field.label }), control]);
    }
    if (value !== undefined && value !== null) {
      setInputValue(field, inputs[field.name], value);
    }
    rowOf[field.name] = row;
    return row;
  });
  return { rows, inputs, rowOf };
}

function collect(inputs, fields) {
  const body = {};
  fields.forEach((field) => {
    const value = readInput(field, inputs[field.name]);
    if (value !== undefined) {
      body[field.name] = value;
    }
  });
  if (page === "create" && config.owned) {
    body.personal = isMain ? body.personal === "true" : true;
  }
  return body;
}

function showErrors(errors, data) {
  errors.replaceChildren(...messages(data, config.fields).map((text) => el("li", { text })));
  errors.hidden = false;
}

async function renderForm() {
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
    renderEditForm(result.data);
    return;
  }

  const fields = formFields();
  const { rows, inputs } = buildForm(null, fields);
  const errors = el("ul", { class: "errors" });
  errors.hidden = true;
  const form = el("form", {}, [...rows, el("button", { class: "btn", type: "submit", text: "Добавить" })]);

  form.onsubmit = async (event) => {
    event.preventDefault();
    errors.hidden = true;
    const result = await api("POST", "", collect(inputs, fields));
    if (result.status === 201) {
      flash(config.created);
      location.href = listUrl;
      return;
    }
    if (result.status === 400 || result.status === 409) {
      showErrors(errors, result.data);
      return;
    }
    handleFailure(result, "сохранить", renderForm);
  };

  root.replaceChildren(
    el("div", { class: "page-top" }, [el("a", { class: "btn-back", href: listUrl, text: "Назад" })]),
    el("div", { class: "card" }, [el("h2", { class: "card-title", text: document.title.split(" – ")[0] }), errors, form]),
  );
}

function renderEditForm(base) {
  const fields = config.fields;
  const { rows, inputs, rowOf } = buildForm(base, fields);
  const errors = el("ul", { class: "errors" });
  errors.hidden = true;
  const status = el("div");
  const conflictBox = el("div");
  const footer = el("div", { class: "inline" });
  const form = el("form", {}, [...rows, conflictBox, footer]);
  const state = { latest: base, others: [], gone: false, busy: false, choices: {}, timer: null };

  function drawFooter() {
    footer.replaceChildren(el("button", { class: "btn", type: "submit", text: "Сохранить" }));
  }

  function drawStatus() {
    const parts = [];
    if (state.gone) {
      parts.push(
        el("div", {
          class: "notice warn",
          text: `${capitalize(config.gone)}. Введённые данные не потеряны – их можно сохранить как новую запись.`,
        }),
      );
    }
    if (!state.gone && state.others.length > 0) {
      parts.push(el("div", { class: "notice info", text: editorsText(state.others, "Сейчас эту запись также") }));
    }
    if (!state.gone && state.latest.version !== base.version) {
      parts.push(
        el("div", {
          class: "notice warn",
          text: `Пока вы заполняли форму, другой пользователь изменил поля ${fieldNames(changedFields(base, state.latest))}. Поля, которые вы не трогали, обновлены, остальные изменения объединятся при сохранении.`,
        }),
      );
    }
    status.replaceChildren(...parts);
  }

  function markRow(field, text, kind) {
    const row = rowOf[field.name];
    row.classList.add(kind);
    let note = row.querySelector(".field-note");
    if (!note) {
      note = el("div", { class: "field-note" });
      row.append(note);
    }
    note.textContent = text;
  }

  function applyLatest(fresh) {
    changedFields(state.latest, fresh).forEach((field) => {
      const control = inputs[field.name];
      if (sameValue(field, readInput(field, control), state.latest[field.name])) {
        setInputValue(field, control, fresh[field.name]);
        markRow(field, `Изменено другим пользователем, было: ${showValue(field, state.latest[field.name])}`, "changed");
      } else {
        markRow(field, `Другой пользователь сохранил: ${showValue(field, fresh[field.name])}`, "conflict");
      }
    });
    state.latest = fresh;
  }

  function stopEditing() {
    clearInterval(state.timer);
    fetch(`/api/v1/${resource}/${base.id}/editors?auth=${auth}`, { method: "DELETE", keepalive: true }).catch(() => {});
  }

  function markGone() {
    if (state.gone) {
      return;
    }
    state.gone = true;
    stopEditing();
    conflictBox.replaceChildren();
    footer.replaceChildren(
      el("button", { class: "btn", type: "button", text: "Сохранить как новую запись", onclick: saveAsNew }),
      el("a", { class: "btn btn-outline", href: listUrl, text: "Не сохранять" }),
    );
    drawStatus();
  }

  async function fetchLatest() {
    const fresh = await api("GET", `/${base.id}`);
    if (fresh.status === 404) {
      markGone();
      return false;
    }
    if (fresh.status !== 200) {
      messages(fresh.data, []).forEach((text) => toast(text, "error"));
      return false;
    }
    applyLatest(fresh.data);
    drawStatus();
    return true;
  }

  async function heartbeat() {
    if (state.gone || state.busy) {
      return;
    }
    const result = await api("PUT", `/${base.id}/editors`);
    if (result.status === 404) {
      markGone();
      return;
    }
    if (result.status !== 200) {
      return;
    }
    state.others = result.data.editors;
    if (result.data.version !== state.latest.version) {
      await fetchLatest();
      return;
    }
    drawStatus();
  }

  function merge(choices) {
    const values = {};
    const conflicts = [];
    const theirs = [];
    const mine = {};
    fields.forEach((field) => {
      const my = readInput(field, inputs[field.name]);
      const was = base[field.name];
      const now = state.latest[field.name];
      mine[field.name] = my;
      const iChanged = !sameValue(field, my, was);
      const theyChanged = !sameValue(field, now, was);
      if (theyChanged && iChanged && !sameValue(field, my, now)) {
        if (choices[field.name]) {
          values[field.name] = choices[field.name] === "mine" ? my : now;
          if (choices[field.name] === "theirs") {
            theirs.push(field);
          }
        } else {
          conflicts.push(field);
        }
        return;
      }
      if (theyChanged && !iChanged) {
        values[field.name] = now;
        theirs.push(field);
        return;
      }
      values[field.name] = my;
      if (theyChanged) {
        theirs.push(field);
      }
    });
    Object.keys(values).forEach((key) => {
      if (values[key] === undefined) {
        delete values[key];
      }
    });
    return { values, conflicts, theirs, mine };
  }

  function showConflicts(conflicts, mine) {
    footer.replaceChildren();
    const box = el("div", { class: "compare" }, [
      el("div", {
        class: "notice warn",
        text: "Другой пользователь уже сохранил другие значения в тех же полях. Выберите, какие оставить, или сохраните свой вариант как отдельную версию и решите позже.",
      }),
      ...choiceRows(conflicts, mine, state.latest, "Ваше", "Сохранено другим пользователем", "c"),
    ]);
    box.append(
      el("div", { class: "inline" }, [
        el("button", {
          class: "btn",
          type: "button",
          text: "Сохранить выбранное",
          onclick: () => run(() => save({ ...state.choices, ...readChoices(box, conflicts, "c") })),
        }),
        el("button", { class: "btn btn-outline", type: "button", text: "Решить позже", onclick: () => run(saveForLater) }),
      ]),
    );
    conflictBox.replaceChildren(box);
  }

  async function run(action) {
    if (state.busy) {
      return;
    }
    state.busy = true;
    try {
      await action();
    } finally {
      state.busy = false;
    }
  }

  async function save(choices = {}) {
    errors.hidden = true;
    state.choices = choices;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const plan = merge(choices);
      if (plan.conflicts.length > 0) {
        showConflicts(plan.conflicts, plan.mine);
        return;
      }
      const result = await api("PUT", `/${base.id}`, { ...plan.values, version: state.latest.version });
      if (result.status === 200) {
        stopEditing();
        flash(
          plan.theirs.length > 0
            ? `Изменения сохранены. Учтены изменения другого пользователя: ${fieldNames(plan.theirs)}`
            : "Изменения сохранены",
        );
        location.href = itemUrl(base.id);
        return;
      }
      if (result.status === 404) {
        markGone();
        return;
      }
      if (isConflict(result)) {
        if (!(await fetchLatest())) {
          return;
        }
        continue;
      }
      conflictBox.replaceChildren();
      drawFooter();
      if (result.status === 400 || result.status === 409) {
        showErrors(errors, result.data);
        return;
      }
      handleFailure(result, "сохранить изменения", () => {});
      return;
    }
    toast("Запись слишком часто меняется, попробуйте ещё раз", "error");
  }

  async function saveForLater() {
    const mineChoices = {};
    fields.forEach((field) => {
      mineChoices[field.name] = "mine";
    });
    const plan = merge(mineChoices);
    const result = await api("POST", `/${base.id}/versions`, { ...plan.values, version: base.version });
    if (result.status === 201) {
      stopEditing();
      flash("Ваш вариант сохранён как другая версия – её можно рассмотреть в карточке записи");
      location.href = itemUrl(base.id);
      return;
    }
    if (result.status === 404) {
      markGone();
      return;
    }
    if (result.status === 400) {
      showErrors(errors, result.data);
      return;
    }
    messages(result.data, config.fields).forEach((text) => toast(text, "error"));
  }

  async function saveAsNew() {
    errors.hidden = true;
    const body = collect(inputs, fields);
    if (config.owned) {
      body.personal = base.ownerId !== null;
    }
    const result = await api("POST", "", body);
    if (result.status === 201) {
      flash("Данные сохранены как новая запись");
      location.href = itemUrl(result.data.id);
      return;
    }
    if (result.status === 400 || result.status === 409) {
      showErrors(errors, result.data);
      return;
    }
    messages(result.data, config.fields).forEach((text) => toast(text, "error"));
  }

  form.onsubmit = (event) => {
    event.preventDefault();
    if (!state.gone) {
      run(() => save({}));
    }
  };

  drawFooter();
  root.replaceChildren(
    el("div", { class: "page-top" }, [el("a", { class: "btn-back", href: itemUrl(base.id), text: "Назад" })]),
    el("div", { class: "card" }, [
      el("h2", { class: "card-title", text: document.title.split(" – ")[0] }),
      status,
      errors,
      form,
    ]),
  );

  heartbeat();
  state.timer = setInterval(heartbeat, EDITING_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      heartbeat();
    }
  });
  window.addEventListener("pagehide", stopEditing);
}

showFlash();
if (page === "list") {
  renderList();
} else if (page === "item") {
  renderItem();
} else {
  renderForm();
}
