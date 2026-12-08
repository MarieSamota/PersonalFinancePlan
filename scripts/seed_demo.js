require("dotenv").config({ quiet: true });
const bcrypt = require("bcrypt");
const db = require("../models");

const USERS = [
  { email: "alina2026@gmail.com", role: "Семейный бюджет и общие планы (2025–2026)" },
  { email: "dmitry1994@yandex.by", role: "Напарник Алины по семье и авто" },
  { email: "elena.k98@mail.by", role: "Только мониторинг и аналитика за 2025–2026 (без целей)" },
  { email: "artem.zhuk7@gmail.com", role: "Студент в общежитии: строгие бюджеты и команда" },
  { email: "ivan.petrov9@tut.by", role: "Студент: погашение долга и общие расходы" },
  { email: "kate.romash2@gmail.com", role: "Фрилансер: квартальные бюджеты и редкие крупные доходы" },
  { email: "maxim.orlov5@yandex.by", role: "Активные цели с тегами и завершёнными планами 2025 года" },
  { email: "olga.novik24@mail.ru", role: "Только регулярные платежи и ежемесячный баланс (без бюджетов и целей)" },
  { email: "pavel.moroz3@inbox.ru", role: "Руководитель команды «Офис Минск»: общие командные бюджеты" },
  { email: "natalia.bel8@gmail.com", role: "Новичок: старт учёта в декабре 2026 и первая цель" },
  { email: "masha2026@gmail.com", role: "Живёт в общаге с Дашей (общажный бюджет) и встречается с Ромой (семейный бюджет)" },
  { email: "dasha2026@yandex.by", role: "Соседка Маши по общаге: общий общажный бюджет с Машей и личные финансы" },
  { email: "roma2026@mail.by", role: "Парень Маши: общий семейный бюджет с Машей и совместные планы" },
];

function pad(n) {
  return String(n).padStart(2, "0");
}

function monthRange(startY, startM, endY, endM) {
  const out = [];
  let y = startY;
  let m = startM;
  while (y < endY || (y === endY && m <= endM)) {
    out.push(`${y}-${pad(m)}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return out;
}

async function seedMashaDashaRoma(usersByEmail) {
  const uMasha = usersByEmail["masha2026@gmail.com"];
  const uDasha = usersByEmail["dasha2026@yandex.by"];
  const uRoma = usersByEmail["roma2026@mail.by"];

  const teamMashaDashaDorm = await db.Team.create({ title: "Общага (Маша и Даша)", inviteCode: "MDR261", ownerId: uMasha.id });
  await db.TeamMember.bulkCreate([
    { teamId: teamMashaDashaDorm.id, userId: uMasha.id, role: "owner" },
    { teamId: teamMashaDashaDorm.id, userId: uDasha.id, role: "member" },
  ]);

  const teamMashaRomaCouple = await db.Team.create({ title: "Маша и Рома (семейный)", inviteCode: "MRM260", ownerId: uRoma.id });
  await db.TeamMember.bulkCreate([
    { teamId: teamMashaRomaCouple.id, userId: uRoma.id, role: "owner" },
    { teamId: teamMashaRomaCouple.id, userId: uMasha.id, role: "member" },
  ]);

  const txRows = [];
  const addTx = (user, amount, type, category, date, description = "", isRecurring = false, teamId = null) => {
    txRows.push({ userId: user.id, amount, type, category, date, description, isRecurring, teamId });
  };

  for (const ym of monthRange(2025, 9, 2026, 11)) {
    addTx(uMasha, 260, "income", "Стипендия", `${ym}-20`, "Академическая стипендия", true);
    addTx(uMasha, 740, "income", "Стажировка", `${ym}-10`, "Частичная занятость");
    addTx(uMasha, 42, "expense", "Транспорт", `${ym}-02`, "Студенческий проездной", true);
    addTx(uMasha, 92, "expense", "Кафе", `${ym}-14`, "Кофе с подругами");
    addTx(uMasha, 85, "expense", "Быт", `${ym}-16`, "Хозтовары в комнату", false, teamMashaDashaDorm.id);
    addTx(uMasha, 135, "expense", "Совместные покупки", `${ym}-21`, "Продукты на выходные с Ромой", false, teamMashaRomaCouple.id);

    addTx(uDasha, 240, "income", "Стипендия", `${ym}-20`, "Стипендия", true);
    addTx(uDasha, 420, "income", "Подработка", `${ym}-12`, "Репетиторство и дизайн");
    addTx(uDasha, 210, "expense", "Продукты", `${ym}-11`, "Питание");
    addTx(uDasha, 74, "expense", "Продукты в общагу", `${ym}-17`, "Крупы, чай и вода на кухню", false, teamMashaDashaDorm.id);

    addTx(uRoma, 2550, "income", "Зарплата", `${ym}-06`, "Разработка", true);
    addTx(uRoma, 185, "expense", "Авто и топливо", `${ym}-11`, "Бензин и мойка");
    addTx(uRoma, 110, "expense", "Спорт", `${ym}-14`, "Тренажёрный зал", true);
    addTx(uRoma, 165, "expense", "Свидания и досуг", `${ym}-18`, "Кино и ужины с Машей", false, teamMashaRomaCouple.id);
    addTx(uRoma, 195, "expense", "Совместные покупки", `${ym}-23`, "Продукты и подарки", false, teamMashaRomaCouple.id);
  }

  addTx(uMasha, 280, "income", "Стипендия", "2026-12-01", "Стипендия за декабрь", true);
  addTx(uMasha, 810, "income", "Стажировка", "2026-12-05", "Аванс за стажировку");
  addTx(uMasha, 42, "expense", "Транспорт", "2026-12-02", "Проездной", true);
  addTx(uMasha, 134.5, "expense", "Кафе", "2026-12-04", "Кофейни и десерты");
  addTx(uMasha, 76, "expense", "Быт", "2026-12-06", "Фильтры для воды и стирка", false, teamMashaDashaDorm.id);
  addTx(uMasha, 118.4, "expense", "Совместные покупки", "2026-12-07", "Ужин и продукты с Ромой", false, teamMashaRomaCouple.id);

  addTx(uDasha, 250, "income", "Стипендия", "2026-12-02", "Декабрьская стипендия", true);
  addTx(uDasha, 640, "income", "Подработка", "2026-12-04", "Оплата за проект");
  addTx(uDasha, 164, "expense", "Продукты", "2026-12-05", "Магазин у дома");
  addTx(uDasha, 92, "expense", "Продукты в общагу", "2026-12-07", "Общие продукты в блок", false, teamMashaDashaDorm.id);
  addTx(uDasha, 58, "expense", "Одежда", "2026-12-08", "Шарф и перчатки");

  addTx(uRoma, 2700, "income", "Зарплата", "2026-12-05", "Оклад за ноябрь", true);
  addTx(uRoma, 148, "expense", "Авто и топливо", "2026-12-03", "Заправка А-95");
  addTx(uRoma, 110, "expense", "Спорт", "2026-12-04", "Абонемент", true);
  addTx(uRoma, 184, "expense", "Свидания и досуг", "2026-12-06", "Театр и ужин с Машей", false, teamMashaRomaCouple.id);
  addTx(uRoma, 142, "expense", "Совместные покупки", "2026-12-08", "Продукты для выходных", false, teamMashaRomaCouple.id);

  await db.Transaction.bulkCreate(txRows);

  await db.Budget.bulkCreate([
    { userId: uMasha.id, teamId: null, category: "Транспорт", limitAmount: 50, startMonth: "2026-01", periodMonths: 1, isRecurring: true },
    { userId: uMasha.id, teamId: null, category: "Кафе", limitAmount: 110, startMonth: "2026-01", periodMonths: 1, isRecurring: true },
    { userId: null, teamId: teamMashaDashaDorm.id, category: "Быт", limitAmount: 160, startMonth: "2026-01", periodMonths: 1, isRecurring: true },
    { userId: null, teamId: teamMashaDashaDorm.id, category: "Продукты в общагу", limitAmount: 260, startMonth: "2026-01", periodMonths: 1, isRecurring: true },

    { userId: uDasha.id, teamId: null, category: "Продукты", limitAmount: 260, startMonth: "2026-01", periodMonths: 1, isRecurring: true },
    { userId: uDasha.id, teamId: null, category: "Одежда", limitAmount: 180, startMonth: "2026-10", periodMonths: 3, isRecurring: true },

    { userId: uRoma.id, teamId: null, category: "Авто и топливо", limitAmount: 240, startMonth: "2026-01", periodMonths: 1, isRecurring: true },
    { userId: uRoma.id, teamId: null, category: "Спорт", limitAmount: 140, startMonth: "2026-01", periodMonths: 1, isRecurring: true },
    { userId: null, teamId: teamMashaRomaCouple.id, category: "Совместные покупки", limitAmount: 450, startMonth: "2026-01", periodMonths: 1, isRecurring: true },
    { userId: null, teamId: teamMashaRomaCouple.id, category: "Свидания и досуг", limitAmount: 280, startMonth: "2026-01", periodMonths: 1, isRecurring: true },
  ]);

  const gMashaPersonal = await db.Goal.create({
    userId: uMasha.id,
    title: "Планшет для учёбы",
    targetAmount: 1200,
    deadline: "2027-02-20",
    tags: ["учёба", "техника"],
    kind: "save",
    color: "lilac",
  });
  await db.GoalMember.create({ goalId: gMashaPersonal.id, userId: uMasha.id });
  await db.GoalContribution.bulkCreate([
    { goalId: gMashaPersonal.id, userId: uMasha.id, amount: 350, date: "2026-10-15", note: "Со стажировки" },
    { goalId: gMashaPersonal.id, userId: uMasha.id, amount: 280, date: "2026-12-05", note: "Отложила в декабре" },
  ]);

  const gDormMashaDasha = await db.Goal.create({
    userId: uMasha.id,
    title: "Кофеварка и тостер в комнату",
    targetAmount: 290,
    deadline: "2026-12-28",
    tags: ["общага", "кухня"],
    kind: "save",
    inviteCode: "KVT261",
    color: "moss",
  });
  await db.GoalMember.bulkCreate([
    { goalId: gDormMashaDasha.id, userId: uMasha.id },
    { goalId: gDormMashaDasha.id, userId: uDasha.id },
  ]);
  await db.GoalContribution.bulkCreate([
    { goalId: gDormMashaDasha.id, userId: uMasha.id, amount: 95, date: "2026-11-28", note: "Доля Маши" },
    { goalId: gDormMashaDasha.id, userId: uDasha.id, amount: 95, date: "2026-12-03", note: "Доля Даши" },
  ]);
  await db.GoalItem.bulkCreate([
    { goalId: gDormMashaDasha.id, title: "Тостер на 2 ломтика", plannedAmount: 90, boughtAmount: 84, boughtAt: new Date("2026-11-30T18:10:00Z"), addedById: uDasha.id, boughtById: uDasha.id },
    { goalId: gDormMashaDasha.id, title: "Капельная кофеварка", plannedAmount: 175, boughtAmount: null, addedById: uMasha.id, boughtById: null },
  ]);
  await db.GoalMessage.bulkCreate([
    { goalId: gDormMashaDasha.id, userId: uDasha.id, type: "message", text: "Маша, тостер забрала с пункта выдачи!" },
    { goalId: gDormMashaDasha.id, userId: uMasha.id, type: "message", text: "Класс! Кофеварку закажем на выходных." },
  ]);

  const gCoupleMashaRoma = await db.Goal.create({
    userId: uRoma.id,
    title: "Выходные в Гродно",
    targetAmount: 950,
    deadline: "2027-03-08",
    tags: ["мы", "поездка"],
    kind: "save",
    inviteCode: "GRD260",
    color: "sand",
  });
  await db.GoalMember.bulkCreate([
    { goalId: gCoupleMashaRoma.id, userId: uRoma.id },
    { goalId: gCoupleMashaRoma.id, userId: uMasha.id },
  ]);
  await db.GoalContribution.bulkCreate([
    { goalId: gCoupleMashaRoma.id, userId: uRoma.id, amount: 320, date: "2026-11-18", note: "На жильё" },
    { goalId: gCoupleMashaRoma.id, userId: uMasha.id, amount: 180, date: "2026-12-04", note: "На дорогу и кафе" },
  ]);
  await db.GoalItem.bulkCreate([
    { goalId: gCoupleMashaRoma.id, title: "Бронь квартиры в центре", plannedAmount: 290, boughtAmount: 280, boughtAt: new Date("2026-12-05T16:10:00Z"), addedById: uRoma.id, boughtById: uRoma.id },
    { goalId: gCoupleMashaRoma.id, title: "Билеты на поезд", plannedAmount: 110, boughtAmount: null, addedById: uMasha.id, boughtById: null },
  ]);
  await db.GoalMessage.bulkCreate([
    { goalId: gCoupleMashaRoma.id, userId: uRoma.id, type: "message", text: "Квартиру у Старого замка забронировал!" },
    { goalId: gCoupleMashaRoma.id, userId: uMasha.id, type: "message", text: "Ура! Осталось взять билеты туда-обратно." },
  ]);

  const gDashaPersonal = await db.Goal.create({
    userId: uDasha.id,
    title: "Курсы графического дизайна",
    targetAmount: 850,
    deadline: "2027-04-01",
    tags: ["учёба"],
    kind: "save",
    color: "fog",
  });
  await db.GoalMember.create({ goalId: gDashaPersonal.id, userId: uDasha.id });
  await db.GoalContribution.create({
    goalId: gDashaPersonal.id,
    userId: uDasha.id,
    amount: 400,
    date: "2026-12-04",
    note: "С подработки",
  });

  const gRomaPersonal = await db.Goal.create({
    userId: uRoma.id,
    title: "Монитор 27\" 4K для работы",
    targetAmount: 1450,
    deadline: "2027-01-31",
    tags: ["работа", "техника"],
    kind: "save",
    color: "clay",
  });
  await db.GoalMember.create({ goalId: gRomaPersonal.id, userId: uRoma.id });
  await db.GoalContribution.bulkCreate([
    { goalId: gRomaPersonal.id, userId: uRoma.id, amount: 500, date: "2026-10-15", note: "Из зарплаты" },
    { goalId: gRomaPersonal.id, userId: uRoma.id, amount: 450, date: "2026-12-02", note: "Декабрьский взнос" },
  ]);
}

async function main() {
  await db.sequelize.transaction(async (t) => {
    await db.GoalMessage.destroy({ where: {}, transaction: t });
    await db.GoalItem.destroy({ where: {}, transaction: t });
    await db.GoalContribution.destroy({ where: {}, transaction: t });
    await db.GoalMember.destroy({ where: {}, transaction: t });
    await db.Goal.destroy({ where: {}, transaction: t });
    await db.Transaction.destroy({ where: {}, transaction: t });
    await db.Budget.destroy({ where: {}, transaction: t });
    await db.TeamMember.destroy({ where: {}, transaction: t });
    await db.Team.destroy({ where: {}, transaction: t });
    await db.User.destroy({ where: {}, transaction: t });
  });

  const usersByEmail = {};
  for (const spec of USERS) {
    const password = spec.email.split("@")[0];
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await db.User.create({
      email: spec.email,
      passwordHash,
      isVerified: true,
      failedLoginAttempts: 0,
      lockedUntil: null,
    });
    usersByEmail[spec.email] = user;
  }

  const uAlina = usersByEmail["alina2026@gmail.com"];
  const uDmitry = usersByEmail["dmitry1994@yandex.by"];
  const uElena = usersByEmail["elena.k98@mail.by"];
  const uArtem = usersByEmail["artem.zhuk7@gmail.com"];
  const uIvan = usersByEmail["ivan.petrov9@tut.by"];
  const uKate = usersByEmail["kate.romash2@gmail.com"];
  const uMaxim = usersByEmail["maxim.orlov5@yandex.by"];
  const uOlga = usersByEmail["olga.novik24@mail.ru"];
  const uPavel = usersByEmail["pavel.moroz3@inbox.ru"];
  const uNatalia = usersByEmail["natalia.bel8@gmail.com"];

  const txRows = [];
  const addTx = (user, amount, type, category, date, description = "", isRecurring = false, teamId = null) => {
    txRows.push({ userId: user.id, amount, type, category, date, description, isRecurring, teamId });
  };

  const teamFamily = await db.Team.create({ title: "Семья", inviteCode: "FAM261", ownerId: uAlina.id });
  await db.TeamMember.bulkCreate([
    { teamId: teamFamily.id, userId: uAlina.id, role: "owner" },
    { teamId: teamFamily.id, userId: uDmitry.id, role: "member" },
  ]);

  const teamDorm = await db.Team.create({ title: "Общага №4", inviteCode: "DRM404", ownerId: uArtem.id });
  await db.TeamMember.bulkCreate([
    { teamId: teamDorm.id, userId: uArtem.id, role: "owner" },
    { teamId: teamDorm.id, userId: uIvan.id, role: "member" },
    { teamId: teamDorm.id, userId: uKate.id, role: "member" },
  ]);

  const teamOffice = await db.Team.create({ title: "Офис Минск", inviteCode: "OFC777", ownerId: uPavel.id });
  await db.TeamMember.bulkCreate([
    { teamId: teamOffice.id, userId: uPavel.id, role: "owner" },
    { teamId: teamOffice.id, userId: uNatalia.id, role: "member" },
  ]);

  for (const ym of monthRange(2025, 3, 2026, 11)) {
    addTx(uAlina, 2150, "income", "Зарплата", `${ym}-05`, "Аванс и оклад", true);
    addTx(uAlina, 420, "expense", "Продукты", `${ym}-08`, "Соседи / Евроопт");
    addTx(uAlina, 185.4, "expense", "Коммунальные", `${ym}-15`, "ЖКУ и интернет", true, teamFamily.id);
    addTx(uAlina, 95, "expense", "Кафе", `${ym}-19`, "Кофейня с друзьями");
    addTx(uAlina, 58, "expense", "Транспорт", `${ym}-03`, "Проездной", true);
    addTx(uDmitry, 2400, "income", "Зарплата", `${ym}-06`, "Основная работа", true);
    addTx(uDmitry, 190, "expense", "Авто и топливо", `${ym}-12`, "Заправка А-95");
    addTx(uDmitry, 310, "expense", "Продукты", `${ym}-21`, "Закупка на неделю", false, teamFamily.id);
  }
  addTx(uAlina, 2250, "income", "Зарплата", "2026-12-05", "Зарплата за ноябрь", true);
  addTx(uAlina, 350, "income", "Подработка", "2026-12-07", "Верстка презентации");
  addTx(uAlina, 142.8, "expense", "Продукты", "2026-12-02", "Евроопт продукты");
  addTx(uAlina, 58, "expense", "Транспорт", "2026-12-01", "Проездной на декабрь", true);
  addTx(uAlina, 34.5, "expense", "Кафе", "2026-12-06", "Завтрак в выходной");
  addTx(uAlina, 192, "expense", "Коммунальные", "2026-12-08", "Оплата квартиры", true, teamFamily.id);

  addTx(uDmitry, 2500, "income", "Зарплата", "2026-12-06", "Оклад", true);
  addTx(uDmitry, 128.5, "expense", "Авто и топливо", "2026-12-04", "Бензин 45л");
  addTx(uDmitry, 246.2, "expense", "Продукты", "2026-12-07", "Супермаркет на неделю", false, teamFamily.id);

  for (const ym of monthRange(2025, 1, 2026, 11)) {
    const idx = Number(ym.slice(5));
    addTx(uElena, 1850 + (idx % 3) * 120, "income", "Зарплата", `${ym}-04`, "Основной доход", true);
    addTx(uElena, 380 + idx * 9, "expense", "Продукты", `${ym}-09`, "Продукты на дом");
    addTx(uElena, 110 + (idx % 4) * 35, "expense", "Здоровье", `${ym}-14`, "Аптека и анализы");
    addTx(uElena, 72, "expense", "Такси", `${ym}-18`, "Поездки по городу");
    addTx(uElena, 34, "expense", "Подписки", `${ym}-22`, "Музыка и облако", true);
    if (idx % 2 === 0) addTx(uElena, 210, "expense", "Одежда", `${ym}-24`, "Сезонные покупки");
  }
  addTx(uElena, 2040, "income", "Зарплата", "2026-12-04", "Зарплата за ноябрь", true);
  addTx(uElena, 214.6, "expense", "Продукты", "2026-12-03", "Грин доставка");
  addTx(uElena, 68.4, "expense", "Здоровье", "2026-12-05", "Витамины");
  addTx(uElena, 34, "expense", "Подписки", "2026-12-07", "Облако и музыка", true);
  addTx(uElena, 42.5, "expense", "Такси", "2026-12-08", "Дорога в центр");

  for (const ym of monthRange(2025, 9, 2026, 11)) {
    addTx(uArtem, 260, "income", "Стипендия", `${ym}-20`, "Академическая стипендия", true);
    addTx(uArtem, 650, "income", "Стажировка", `${ym}-10`, "Частичная занятость");
    addTx(uArtem, 240, "expense", "Продукты", `${ym}-11`, "Питание");
    addTx(uArtem, 65, "expense", "Быт", `${ym}-16`, "Хозтовары в комнату", false, teamDorm.id);
    addTx(uArtem, 42, "expense", "Транспорт", `${ym}-02`, "Студенческий проездной", true);
    addTx(uArtem, 85, "expense", "Кофе и снеки", `${ym}-23`, "Столовая и кофейня");
  }
  addTx(uArtem, 280, "income", "Стипендия", "2026-12-01", "Стипендия за декабрь", true);
  addTx(uArtem, 720, "income", "Стажировка", "2026-12-05", "Аванс за стажировку");
  addTx(uArtem, 185, "expense", "Продукты", "2026-12-04", "Закупка в общежитие");
  addTx(uArtem, 148, "expense", "Кофе и снеки", "2026-12-06", "Перекусы и доставка");
  addTx(uArtem, 42, "expense", "Транспорт", "2026-12-02", "Проездной", true);
  addTx(uArtem, 78, "expense", "Быт", "2026-12-07", "Фильтры и моющие средства", false, teamDorm.id);

  for (const ym of monthRange(2025, 10, 2026, 11)) {
    addTx(uIvan, 780, "income", "Подработка", `${ym}-08`, "Репетиторство");
    addTx(uIvan, 220, "expense", "Продукты", `${ym}-12`, "Еда");
    addTx(uIvan, 55, "expense", "Быт", `${ym}-17`, "Мелочи для комнаты", false, teamDorm.id);
  }
  addTx(uIvan, 840, "income", "Подработка", "2026-12-06", "Занятия со школьниками");
  addTx(uIvan, 112, "expense", "Продукты", "2026-12-05", "Супермаркет");
  addTx(uIvan, 64, "expense", "Быт", "2026-12-08", "Порошок и бумага", false, teamDorm.id);

  for (const ym of ["2025-04", "2025-07", "2025-10", "2026-01", "2026-04", "2026-07", "2026-10"]) {
    addTx(uKate, 3200, "income", "Дизайн-проект", `${ym}-14`, "Редизайн интерфейса");
    addTx(uKate, 480, "expense", "Техника и софт", `${ym}-18`, "Лицензии и подписки");
    addTx(uKate, 520, "expense", "Продукты", `${ym}-20`, "Доставка продуктов");
  }
  addTx(uKate, 2850, "income", "Дизайн-проект", "2026-12-03", "Оплата за брендбук");
  addTx(uKate, 165, "expense", "Техника и софт", "2026-12-05", "Подписка Figma + шрифты", true);
  addTx(uKate, 238, "expense", "Продукты", "2026-12-07", "Продукты и кофе");

  for (const ym of monthRange(2025, 5, 2026, 11)) {
    addTx(uMaxim, 2700, "income", "Зарплата", `${ym}-05`, "Разработка ПО", true);
    addTx(uMaxim, 450, "expense", "Продукты", `${ym}-09`, "Еда");
    addTx(uMaxim, 190, "expense", "Спорт", `${ym}-14`, "Абонемент в зал", true);
  }
  addTx(uMaxim, 2900, "income", "Зарплата", "2026-12-05", "Зарплата", true);
  addTx(uMaxim, 190, "expense", "Спорт", "2026-12-02", "Фитнес клуб", true);
  addTx(uMaxim, 215, "expense", "Продукты", "2026-12-06", "Рынок и магазин");

  for (const ym of monthRange(2025, 6, 2026, 11)) {
    addTx(uOlga, 1620, "income", "Зарплата", `${ym}-10`, "Бухгалтерия", true);
    addTx(uOlga, 130, "expense", "Коммунальные", `${ym}-15`, "ЖКУ", true);
    addTx(uOlga, 28, "expense", "Связь", `${ym}-18`, "Мобильная связь и ТВ", true);
    addTx(uOlga, 340, "expense", "Продукты", `${ym}-20`, "Ежемесячные покупки");
  }
  addTx(uOlga, 1680, "income", "Зарплата", "2026-12-04", "Зарплата", true);
  addTx(uOlga, 132, "expense", "Коммунальные", "2026-12-05", "Коммунальные платежи", true);
  addTx(uOlga, 28, "expense", "Связь", "2026-12-06", "Связь A1", true);
  addTx(uOlga, 175, "expense", "Продукты", "2026-12-07", "Покупки домой");

  for (const ym of monthRange(2025, 8, 2026, 11)) {
    addTx(uPavel, 3800, "income", "Выручка", `${ym}-05`, "Операционный доход", true);
    addTx(uPavel, 320, "expense", "Кофе и кухня", `${ym}-12`, "Кофе в офис", false, teamOffice.id);
    addTx(uPavel, 410, "expense", "Канцелярия и быт", `${ym}-18`, "Расходники", false, teamOffice.id);
    addTx(uPavel, 290, "expense", "Личные траты", `${ym}-22`, "Ужины");
  }
  addTx(uPavel, 4100, "income", "Выручка", "2026-12-03", "Декабрьский бюджет", true);
  addTx(uPavel, 265, "expense", "Кофе и кухня", "2026-12-04", "Зерновой кофе и молоко", false, teamOffice.id);
  addTx(uPavel, 195, "expense", "Канцелярия и быт", "2026-12-07", "Бумага и маркеры", false, teamOffice.id);
  addTx(uPavel, 145, "expense", "Личные траты", "2026-12-08", "Обед с партнёром");

  addTx(uNatalia, 1550, "income", "Зарплата", "2026-12-05", "Первая зарплата");
  addTx(uNatalia, 84, "expense", "Продукты", "2026-12-06", "Покупки на выходные");
  addTx(uNatalia, 72, "expense", "Кофе и кухня", "2026-12-07", "Чай и печенье на кухню", false, teamOffice.id);
  addTx(uNatalia, 38, "expense", "Транспорт", "2026-12-08", "Метро и автобус");

  await db.Transaction.bulkCreate(txRows);

  await db.Budget.bulkCreate([
    { userId: uAlina.id, teamId: null, category: "Продукты", limitAmount: 600, startMonth: "2026-01", periodMonths: 1, isRecurring: true },
    { userId: uAlina.id, teamId: null, category: "Кафе", limitAmount: 160, startMonth: "2026-01", periodMonths: 1, isRecurring: true },
    { userId: uAlina.id, teamId: null, category: "Транспорт", limitAmount: 70, startMonth: "2026-01", periodMonths: 1, isRecurring: true },
    { userId: null, teamId: teamFamily.id, category: "Коммунальные", limitAmount: 240, startMonth: "2026-01", periodMonths: 1, isRecurring: true },
    { userId: null, teamId: teamFamily.id, category: "Продукты", limitAmount: 450, startMonth: "2026-01", periodMonths: 1, isRecurring: true },
    { userId: uDmitry.id, teamId: null, category: "Авто и топливо", limitAmount: 250, startMonth: "2026-01", periodMonths: 1, isRecurring: true },

    { userId: uElena.id, teamId: null, category: "Продукты", limitAmount: 550, startMonth: "2025-11", periodMonths: 1, isRecurring: true },
    { userId: uElena.id, teamId: null, category: "Здоровье", limitAmount: 180, startMonth: "2026-01", periodMonths: 1, isRecurring: true },
    { userId: uElena.id, teamId: null, category: "Такси", limitAmount: 100, startMonth: "2026-01", periodMonths: 1, isRecurring: true },

    { userId: uArtem.id, teamId: null, category: "Продукты", limitAmount: 260, startMonth: "2026-01", periodMonths: 1, isRecurring: true },
    { userId: uArtem.id, teamId: null, category: "Кофе и снеки", limitAmount: 100, startMonth: "2026-01", periodMonths: 1, isRecurring: true },
    { userId: uArtem.id, teamId: null, category: "Транспорт", limitAmount: 50, startMonth: "2026-01", periodMonths: 1, isRecurring: true },
    { userId: uArtem.id, teamId: null, category: "Подарки", limitAmount: 120, startMonth: "2027-01", periodMonths: 1, isRecurring: false },
    { userId: null, teamId: teamDorm.id, category: "Быт", limitAmount: 200, startMonth: "2026-01", periodMonths: 1, isRecurring: true },

    { userId: uKate.id, teamId: null, category: "Техника и софт", limitAmount: 600, startMonth: "2026-10", periodMonths: 3, isRecurring: true },
    { userId: uKate.id, teamId: null, category: "Продукты", limitAmount: 1500, startMonth: "2026-10", periodMonths: 3, isRecurring: true },
    { userId: uKate.id, teamId: null, category: "Обучение", limitAmount: 400, startMonth: "2025-09", periodMonths: 3, isRecurring: false },

    { userId: uMaxim.id, teamId: null, category: "Спорт", limitAmount: 200, startMonth: "2026-01", periodMonths: 1, isRecurring: true },
    { userId: uMaxim.id, teamId: null, category: "Продукты", limitAmount: 500, startMonth: "2026-01", periodMonths: 1, isRecurring: true },

    { userId: null, teamId: teamOffice.id, category: "Кофе и кухня", limitAmount: 500, startMonth: "2026-01", periodMonths: 1, isRecurring: true },
    { userId: null, teamId: teamOffice.id, category: "Канцелярия и быт", limitAmount: 350, startMonth: "2026-01", periodMonths: 1, isRecurring: true },
    { userId: null, teamId: teamOffice.id, category: "Оборудование", limitAmount: 1200, startMonth: "2026-10", periodMonths: 3, isRecurring: true },
  ]);

  const gAlinaPersonal = await db.Goal.create({
    userId: uAlina.id,
    title: "Резервный фонд семьи",
    targetAmount: 5000,
    deadline: "2027-06-01",
    tags: ["подушка", "семья"],
    kind: "save",
    color: "sage",
  });
  await db.GoalMember.create({ goalId: gAlinaPersonal.id, userId: uAlina.id });
  await db.GoalContribution.bulkCreate([
    { goalId: gAlinaPersonal.id, userId: uAlina.id, amount: 800, date: "2025-11-10", note: "С премии" },
    { goalId: gAlinaPersonal.id, userId: uAlina.id, amount: 1100, date: "2026-04-12", note: "Весенний вклад" },
    { goalId: gAlinaPersonal.id, userId: uAlina.id, amount: 950, date: "2026-11-15", note: "Пополнение перед зимой" },
  ]);

  const gFamilyShared = await db.Goal.create({
    userId: uAlina.id,
    title: "Отпуск в Карпатах",
    targetAmount: 2400,
    deadline: "2027-02-15",
    tags: ["отпуск", "горы"],
    kind: "save",
    inviteCode: "KRP260",
    color: "sand",
  });
  await db.GoalMember.bulkCreate([
    { goalId: gFamilyShared.id, userId: uAlina.id },
    { goalId: gFamilyShared.id, userId: uDmitry.id },
  ]);
  await db.GoalContribution.bulkCreate([
    { goalId: gFamilyShared.id, userId: uAlina.id, amount: 450, date: "2026-10-18", note: "Отложила с зарплаты" },
    { goalId: gFamilyShared.id, userId: uDmitry.id, amount: 600, date: "2026-11-05", note: "На билеты и отель" },
    { goalId: gFamilyShared.id, userId: uAlina.id, amount: 300, date: "2026-12-03", note: "Декабрьский взнос" },
  ]);
  await db.GoalItem.bulkCreate([
    { goalId: gFamilyShared.id, title: "Бронь домика (предоплата)", plannedAmount: 380, boughtAmount: 380, boughtAt: new Date("2026-11-12T14:20:00Z"), addedById: uAlina.id, boughtById: uDmitry.id },
    { goalId: gFamilyShared.id, title: "Термобельё 2 комплекта", plannedAmount: 210, boughtAmount: 195, boughtAt: new Date("2026-11-28T17:40:00Z"), addedById: uAlina.id, boughtById: uAlina.id },
    { goalId: gFamilyShared.id, title: "Ски-пассы на 4 дня", plannedAmount: 420, boughtAmount: null, addedById: uDmitry.id, boughtById: null },
    { goalId: gFamilyShared.id, title: "Страховка в поездку", plannedAmount: 65, boughtAmount: null, addedById: uAlina.id, boughtById: null },
  ]);
  await db.GoalMessage.bulkCreate([
    { goalId: gFamilyShared.id, userId: uAlina.id, type: "message", text: "Домик подтвердили на февраль, можно брать билеты!" },
    { goalId: gFamilyShared.id, userId: uDmitry.id, type: "event", text: "Куплено «Бронь домика (предоплата)» за 380,00" },
    { goalId: gFamilyShared.id, userId: uAlina.id, type: "message", text: "Термобельё взяла со скидкой, осталось собрать на ски-пассы." },
  ]);

  const gDmitryTires = await db.Goal.create({
    userId: uDmitry.id,
    title: "Комплект зимней резины",
    targetAmount: 1100,
    deadline: "2026-12-25",
    tags: ["авто"],
    kind: "save",
    color: "fog",
  });
  await db.GoalMember.create({ goalId: gDmitryTires.id, userId: uDmitry.id });
  await db.GoalContribution.bulkCreate([
    { goalId: gDmitryTires.id, userId: uDmitry.id, amount: 500, date: "2026-10-20", note: "Первый взнос" },
    { goalId: gDmitryTires.id, userId: uDmitry.id, amount: 420, date: "2026-11-22", note: "Ещё половина" },
  ]);

  const gDormShared = await db.Goal.create({
    userId: uArtem.id,
    title: "Новый роутер и чайник",
    targetAmount: 260,
    deadline: "2026-12-20",
    tags: ["общага", "техника"],
    kind: "save",
    inviteCode: "WRT404",
    color: "moss",
  });
  await db.GoalMember.bulkCreate([
    { goalId: gDormShared.id, userId: uArtem.id },
    { goalId: gDormShared.id, userId: uIvan.id },
    { goalId: gDormShared.id, userId: uKate.id },
  ]);
  await db.GoalContribution.bulkCreate([
    { goalId: gDormShared.id, userId: uArtem.id, amount: 65, date: "2026-11-28", note: "Доля Артёма" },
    { goalId: gDormShared.id, userId: uIvan.id, amount: 65, date: "2026-12-01", note: "Доля Ивана" },
    { goalId: gDormShared.id, userId: uKate.id, amount: 65, date: "2026-12-04", note: "Закинула" },
  ]);
  await db.GoalItem.bulkCreate([
    { goalId: gDormShared.id, title: "Чайник Xiaomi 1.5л", plannedAmount: 85, boughtAmount: 79, boughtAt: new Date("2026-11-30T19:15:00Z"), addedById: uArtem.id, boughtById: uArtem.id },
    { goalId: gDormShared.id, title: "Роутер Wi-Fi 6", plannedAmount: 160, boughtAmount: null, addedById: uIvan.id, boughtById: null },
  ]);
  await db.GoalMessage.bulkCreate([
    { goalId: gDormShared.id, userId: uArtem.id, type: "message", text: "Чайник уже на кухне, роутер закажем в пятницу." },
    { goalId: gDormShared.id, userId: uIvan.id, type: "message", text: "Отлично, у меня как раз скидка в пункте выдачи есть!" },
  ]);

  const gIvanDebt = await db.Goal.create({
    userId: uIvan.id,
    title: "Вернуть долг за ноутбук",
    targetAmount: 1600,
    deadline: "2027-04-01",
    tags: ["долг", "учёба"],
    kind: "debt",
    color: "rose",
  });
  await db.GoalMember.create({ goalId: gIvanDebt.id, userId: uIvan.id });
  await db.GoalContribution.bulkCreate([
    { goalId: gIvanDebt.id, userId: uIvan.id, amount: 300, date: "2026-09-10", note: "Первый возврат" },
    { goalId: gIvanDebt.id, userId: uIvan.id, amount: 350, date: "2026-11-09", note: "С репетиторства" },
    { goalId: gIvanDebt.id, userId: uIvan.id, amount: 250, date: "2026-12-06", note: "Декабрьский платёж" },
  ]);

  const gKate = await db.Goal.create({
    userId: uKate.id,
    title: "Монитор 27\" 4K для работы",
    targetAmount: 1450,
    deadline: "2027-01-31",
    tags: ["работа", "техника"],
    kind: "save",
    color: "lilac",
  });
  await db.GoalMember.create({ goalId: gKate.id, userId: uKate.id });
  await db.GoalContribution.bulkCreate([
    { goalId: gKate.id, userId: uKate.id, amount: 500, date: "2026-10-15", note: "Из гонорара" },
    { goalId: gKate.id, userId: uKate.id, amount: 450, date: "2026-12-04", note: "После сдачи проекта" },
  ]);

  const maximGoals = [
    { title: "Поездка в Стамбул", targetAmount: 2200, deadline: "2025-10-15", tags: ["путешествия"], kind: "save", color: "sage", amounts: [[1200, "2025-06-15"], [1050, "2025-09-12"]] },
    { title: "Беговые кроссовки", targetAmount: 380, deadline: "2025-08-01", tags: ["здоровье"], kind: "save", color: "stone", amounts: [[380, "2025-07-18"]] },
    { title: "Горный велосипед", targetAmount: 1900, deadline: "2027-05-01", tags: ["здоровье", "хобби"], kind: "save", color: "fog", amounts: [[600, "2026-08-08"], [480, "2026-11-11"]] },
    { title: "Камера для поездок", targetAmount: 2600, deadline: "2027-09-01", tags: ["путешествия", "техника"], kind: "save", color: "clay", amounts: [[700, "2026-10-05"], [350, "2026-12-03"]] },
    { title: "Рассрочка за телефон", targetAmount: 900, deadline: "2027-03-01", tags: ["техника"], kind: "debt", color: "rose", amounts: [[300, "2026-10-10"], [300, "2026-11-10"]] },
  ];
  for (const g of maximGoals) {
    const created = await db.Goal.create({
      userId: uMaxim.id,
      title: g.title,
      targetAmount: g.targetAmount,
      deadline: g.deadline,
      tags: g.tags,
      kind: g.kind,
      color: g.color,
    });
    await db.GoalMember.create({ goalId: created.id, userId: uMaxim.id });
    await db.GoalContribution.bulkCreate(
      g.amounts.map(([amt, dt]) => ({ goalId: created.id, userId: uMaxim.id, amount: amt, date: dt, note: "Взнос" })),
    );
  }

  const gNatalia = await db.Goal.create({
    userId: uNatalia.id,
    title: "Финансовая подушка",
    targetAmount: 3000,
    deadline: "2027-12-01",
    tags: ["подушка"],
    kind: "save",
    color: "moss",
  });
  await db.GoalMember.create({ goalId: gNatalia.id, userId: uNatalia.id });
  await db.GoalContribution.create({
    goalId: gNatalia.id,
    userId: uNatalia.id,
    amount: 350,
    date: "2026-12-06",
    note: "Первый шаг",
  });

  await seedMashaDashaRoma(usersByEmail);

  const allUsers = await db.User.findAll({ order: [["id", "ASC"]], raw: true });
  for (const u of allUsers) {
    const tx = await db.Transaction.count({ where: { userId: u.id } });
    const budgets = await db.Budget.count({ where: { userId: u.id } });
    const gm = await db.GoalMember.count({ where: { userId: u.id } });
    const tm = await db.TeamMember.count({ where: { userId: u.id } });
    console.log({ id: u.id, email: u.email, password: u.email.split("@")[0], tx, budgets, goals: gm, teams: tm });
  }
  await db.sequelize.close();
}

if (require.main === module) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}

module.exports = { seedMashaDashaRoma };
