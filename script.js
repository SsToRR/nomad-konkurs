"use strict";

// Все данные хранятся в браузере. Ключи содержат фамилию автора проекта.
const STORAGE_KEYS = {
  operations: "budget_ibrayev",
  limit: "limit_ibrayev",
  categoryLimits: "catlimits_ibrayev",
  theme: "theme_ibrayev",
  cardBalances: "cards_ibrayev",
  goal: "goal_ibrayev"
};

const CATEGORIES = {
  income: ["Стипендия", "Подработка", "Помощь семьи", "Другое"],
  expense: ["Еда", "Транспорт", "Связь и интернет", "Учёба", "Развлечения", "Другое"]
};

// Карты: ключ хранится в операции, название показывается в интерфейсе
const CARDS = { kaspi: "Kaspi", halyk: "Halyk" };

const CATEGORY_COLORS = {
  "Еда": "var(--cat-food)",
  "Транспорт": "var(--cat-transport)",
  "Связь и интернет": "var(--cat-comms)",
  "Учёба": "var(--cat-study)",
  "Развлечения": "var(--cat-fun)",
  "Другое": "var(--cat-other)"
};

const CATEGORY_SYMBOLS = {
  "Стипендия": "i-cat-scholarship",
  "Подработка": "i-cat-work",
  "Помощь семьи": "i-cat-family",
  "Еда": "i-cat-food",
  "Транспорт": "i-cat-transport",
  "Связь и интернет": "i-cat-comms",
  "Учёба": "i-cat-study",
  "Развлечения": "i-cat-fun",
  "Другое": "i-cat-other"
};

const ui = {
  monthFilter: document.getElementById("month-filter"),
  themeToggle: document.getElementById("theme-toggle"),
  summary: document.getElementById("summary"),
  totalBalance: document.getElementById("total-balance"),
  monthBalance: document.getElementById("month-balance"),
  cardKaspi: document.getElementById("card-kaspi"),
  cardHalyk: document.getElementById("card-halyk"),
  totalIncome: document.getElementById("total-income"),
  totalExpense: document.getElementById("total-expense"),
  limitBadge: document.getElementById("limit-badge"),
  kaspiBalance: document.getElementById("kaspi-balance"),
  halykBalance: document.getElementById("halyk-balance"),
  limitInput: document.getElementById("limit-input"),
  limitPercent: document.getElementById("limit-percent"),
  limitProgress: document.getElementById("limit-progress"),
  limitProgressBar: document.querySelector("#limit-progress .progress__bar"),
  limitSpent: document.getElementById("limit-spent"),
  limitRest: document.getElementById("limit-rest"),
  limitWarning: document.getElementById("limit-warning"),
  limitWarningText: document.getElementById("limit-warning-text"),
  catLimitForm: document.getElementById("cat-limit-form"),
  catLimitSelect: document.getElementById("cat-limit-select"),
  catLimitInput: document.getElementById("cat-limit-input"),
  catLimitSubmit: document.getElementById("cat-limit-submit"),
  catLimitError: document.getElementById("cat-limit-error"),
  catLimitList: document.getElementById("cat-limit-list"),
  catLimitEmpty: document.getElementById("cat-limit-empty"),
  formCard: document.getElementById("form-card"),
  formTitle: document.getElementById("form-title"),
  editBadge: document.getElementById("edit-badge"),
  opForm: document.getElementById("op-form"),
  typeIncome: document.getElementById("type-income"),
  typeExpense: document.getElementById("type-expense"),
  amountField: document.getElementById("amount-field"),
  amountInput: document.getElementById("amount-input"),
  amountError: document.getElementById("amount-error"),
  categorySelect: document.getElementById("category-select"),
  dateInput: document.getElementById("date-input"),
  noteInput: document.getElementById("note-input"),
  submitBtn: document.getElementById("submit-btn"),
  cancelBtn: document.getElementById("cancel-btn"),
  chartBlock: document.getElementById("chart-block"),
  chart: document.getElementById("chart"),
  chartTotal: document.getElementById("chart-total"),
  legend: document.getElementById("legend"),
  chartEmpty: document.getElementById("chart-empty"),
  opsCount: document.getElementById("ops-count"),
  opsList: document.getElementById("ops-list"),
  opsEmpty: document.getElementById("ops-empty"),
  opsEmptyTitle: document.getElementById("ops-empty-title"),
  opsEmptyText: document.getElementById("ops-empty-text"),
  demoDataBtn: document.getElementById("demo-data-btn"),
  exportBtn: document.getElementById("export-btn"),
  importBtn: document.getElementById("import-btn"),
  importFile: document.getElementById("import-file"),
  dataMessage: document.getElementById("data-message"),
  assistantPanel: document.getElementById("assistant-panel"),
  assistantLauncher: document.getElementById("assistant-launcher"),
  assistantClose: document.getElementById("assistant-close"),
  assistantMessages: document.getElementById("assistant-messages"),
  assistantForm: document.getElementById("assistant-form"),
  assistantInput: document.getElementById("assistant-input"),
  assistantSend: document.getElementById("assistant-send"),
  assistantSuggestion: document.getElementById("assistant-suggestion"),
  assistantStatus: document.getElementById("assistant-status")
};

let operations = [];
let cardStartBalances = { kaspi: 0, halyk: 0 }; // деньги на картах до всех операций
let limitAmount = 0;
let categoryLimits = {}; // например { "Еда": 15000, "Развлечения": 5000 }
let editingId = null;
let assistantHistory = [];
let assistantBusy = false;

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function removeStorage(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function formatDateInput(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function todayLocal() {
  return formatDateInput(new Date());
}

function currentMonth() {
  return todayLocal().slice(0, 7);
}

function parseLocalDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1000 || month < 1 || month > 12 || day < 1 || day > 31) return null;

  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return date;
}

function isValidDate(value) {
  return parseLocalDate(value) !== null;
}

function dateInMonthOffset(offset, day) {
  const now = new Date();
  return formatDateInput(new Date(now.getFullYear(), now.getMonth() + offset, day));
}

function normalizeOperations(items) {
  if (!Array.isArray(items)) throw new Error("Файл должен содержать список операций.");

  const usedIds = new Set();
  let nextId = 1;

  return items.map((item) => {
    if (!item || typeof item !== "object") throw new Error("В списке есть некорректная операция.");

    const type = item.type;
    const amount = Number(item.amount);
    const category = String(item.category || "");
    const date = String(item.date || "");

    if (type !== "income" && type !== "expense") throw new Error("У операции неизвестный тип.");
    if (!Number.isFinite(amount) || amount <= 0) throw new Error("Сумма каждой операции должна быть больше нуля.");
    if (!CATEGORIES[type].includes(category)) throw new Error("В файле есть неизвестная категория.");
    if (!isValidDate(date)) throw new Error("В файле есть некорректная дата.");

    let id = Number(item.id);
    if (!Number.isSafeInteger(id) || id < 1 || usedIds.has(id)) {
      while (usedIds.has(nextId)) nextId += 1;
      id = nextId;
    }
    usedIds.add(id);
    nextId = Math.max(nextId, id + 1);

    return {
      id,
      type,
      amount,
      category,
      date,
      card: CARDS[item.card] ? item.card : "kaspi", // у старых операций карты нет — считаем Kaspi
      note: typeof item.note === "string" ? item.note.slice(0, 100) : ""
    };
  });
}

function loadOperations() {
  const saved = readStorage(STORAGE_KEYS.operations);
  if (!saved) return [];

  try {
    return normalizeOperations(JSON.parse(saved));
  } catch {
    return [];
  }
}

function saveOperations() {
  const saved = writeStorage(STORAGE_KEYS.operations, JSON.stringify(operations));
  if (!saved) setDataMessage("Не удалось сохранить данные в этом браузере.");
  return saved;
}

function loadPreferences() {
  const savedLimit = Number(readStorage(STORAGE_KEYS.limit));
  limitAmount = Number.isFinite(savedLimit) && savedLimit > 0 ? savedLimit : 0;

  categoryLimits = loadCategoryLimits();
}

// Оставляем только известные категории расходов с суммой больше нуля
function loadCategoryLimits() {
  const result = {};
  try {
    const saved = JSON.parse(readStorage(STORAGE_KEYS.categoryLimits) || "{}");
    CATEGORIES.expense.forEach((category) => {
      const amount = Number(saved[category]);
      if (Number.isFinite(amount) && amount > 0) result[category] = amount;
    });
  } catch {
    return {};
  }
  return result;
}

function saveCategoryLimits() {
  const saved = writeStorage(STORAGE_KEYS.categoryLimits, JSON.stringify(categoryLimits));
  if (!saved) setDataMessage("Не удалось сохранить лимиты категорий в этом браузере.");
  return saved;
}

function getSavedTheme() {
  const savedTheme = readStorage(STORAGE_KEYS.theme);
  return savedTheme === "light" || savedTheme === "dark"
    ? savedTheme
    : document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function setTheme(theme, save = false) {
  const nextTheme = theme === "light" ? "light" : "dark";
  const isDark = nextTheme === "dark";
  document.documentElement.dataset.theme = nextTheme;
  ui.themeToggle.setAttribute("aria-pressed", String(isDark));
  ui.themeToggle.setAttribute("aria-label", isDark ? "Включить светлую тему" : "Включить тёмную тему");
  if (save && !writeStorage(STORAGE_KEYS.theme, nextTheme)) {
    setDataMessage("Тема включена, но браузер не сохранил выбор.");
  }
}

function setDataMessage(message) {
  ui.dataMessage.textContent = message;
}

// Начальные суммы на картах (до всех операций): { kaspi: 15000, halyk: 5000 }
function loadCardBalances() {
  let saved = {};
  try {
    saved = JSON.parse(readStorage(STORAGE_KEYS.cardBalances) || "{}") || {};
  } catch {
    saved = {};
  }
  Object.keys(CARDS).forEach((card) => {
    const amount = Number(saved[card]);
    cardStartBalances[card] = Number.isFinite(amount) ? amount : 0;
  });
}

function saveCardBalances() {
  const saved = writeStorage(STORAGE_KEYS.cardBalances, JSON.stringify(cardStartBalances));
  if (!saved) setDataMessage("Не удалось сохранить балансы карт в этом браузере.");
  return saved;
}

// Текущий баланс карты = начальная сумма + доходы − расходы по этой карте (за всё время)
function calcCardBalances() {
  const balances = { ...cardStartBalances };
  operations.forEach((item) => {
    balances[item.card] += item.type === "income" ? item.amount : -item.amount;
  });
  return balances;
}

// Пользователь вводит, сколько сейчас на карте. Начальную сумму подбираем так,
// чтобы вместе с операциями получилось ровно введённое число.
function setCardBalance(card, input) {
  const value = Number(input.value);
  if (input.value === "" || !Number.isFinite(value)) return;
  const current = calcCardBalances()[card];
  cardStartBalances[card] += value - current;
  saveCardBalances();
  renderAll();
}

function formatMoney(value) {
  const amount = Number(value);
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const sign = safeAmount < 0 ? "−" : "";
  return `${sign}${Math.abs(safeAmount).toLocaleString("ru-RU")} ₸`;
}

function formatOperationAmount(operation) {
  const sign = operation.type === "income" ? "+" : "−";
  return `${sign}${Math.abs(operation.amount).toLocaleString("ru-RU")} ₸`;
}

function formatDate(dateValue) {
  const date = parseLocalDate(dateValue);
  return date ? date.toLocaleDateString("ru-RU", { day: "numeric", month: "short" }) : dateValue;
}

function getSelectedType() {
  return ui.typeIncome.checked ? "income" : "expense";
}

function updateCategoryOptions(selectedCategory = "") {
  const categories = CATEGORIES[getSelectedType()];
  ui.categorySelect.replaceChildren();

  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    ui.categorySelect.append(option);
  });

  if (categories.includes(selectedCategory)) ui.categorySelect.value = selectedCategory;
}

function setAmountError(message) {
  ui.amountError.textContent = message;
  ui.amountInput.setAttribute("aria-invalid", String(Boolean(message)));
  ui.amountField.classList.toggle("field--error", Boolean(message));
}

function validateAmount(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) {
    setAmountError("Введите сумму больше нуля.");
    return null;
  }
  setAmountError("");
  return amount;
}

function getNextId() {
  return operations.reduce((maxId, item) => Math.max(maxId, item.id), 0) + 1;
}

function getFilteredOperations() {
  const month = ui.monthFilter.value || currentMonth();
  return operations.filter((item) => item.date.slice(0, 7) === month);
}

function calcTotals(list) {
  return list.reduce((totals, item) => {
    if (item.type === "income") totals.income += item.amount;
    else totals.expense += item.amount;
    totals.balance = totals.income - totals.expense;
    return totals;
  }, { income: 0, expense: 0, balance: 0 });
}

function calcCategoryTotals(list) {
  const totals = new Map();
  list.filter((item) => item.type === "expense").forEach((item) => {
    totals.set(item.category, (totals.get(item.category) || 0) + item.amount);
  });
  return Array.from(totals, ([category, amount]) => ({ category, amount }))
    .sort((left, right) => right.amount - left.amount);
}

function getSelectedCard() {
  return ui.cardHalyk.checked ? "halyk" : "kaspi";
}

function renderTotals() {
  const totals = calcTotals(getFilteredOperations());
  const cards = calcCardBalances();

  // Поле, в котором пользователь сейчас печатает, не перезаписываем
  if (document.activeElement !== ui.kaspiBalance) ui.kaspiBalance.value = String(cards.kaspi);
  if (document.activeElement !== ui.halykBalance) ui.halykBalance.value = String(cards.halyk);

  // Суммы плавно «досчитываются» до нового значения
  animateMoney(ui.totalBalance, cards.kaspi + cards.halyk);
  animateMoney(ui.monthBalance, totals.balance, (value) => `${value > 0 ? "+" : ""}${formatMoney(value)}`);
  animateMoney(ui.totalIncome, totals.income);
  animateMoney(ui.totalExpense, totals.expense);
}

function createIconButton(action, label, symbol, extraClass = "") {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `icon-btn ${extraClass}`.trim();
  button.dataset.action = action;
  button.setAttribute("aria-label", label);
  button.title = label;

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.classList.add("icon");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", `#${symbol}`);
  svg.append(use);
  button.append(svg);
  return button;
}

function createCategoryIcon(category) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.classList.add("icon", "category-icon");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.style.color = CATEGORY_COLORS[category] || "var(--income)";

  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", `#${CATEGORY_SYMBOLS[category] || "i-cat-other"}`);
  svg.append(use);
  return svg;
}

function renderList() {
  const monthList = getFilteredOperations().sort((left, right) => right.date.localeCompare(left.date) || right.id - left.id);
  // Поиск и тип влияют только на список, итоги и диаграмма считают весь месяц
  const list = filterOpsBySearch(monthList);
  ui.opsList.replaceChildren();
  ui.opsCount.textContent = isOpsFilterActive()
    ? `Найдено: ${list.length} из ${monthList.length}`
    : `Операций: ${monthList.length}`;
  ui.opsEmpty.hidden = monthList.length > 0;
  opsNothing.hidden = monthList.length === 0 || list.length > 0;
  ui.opsEmptyTitle.textContent = operations.length ? "За выбранный месяц операций нет" : "Операций пока нет";
  ui.opsEmptyText.textContent = operations.length
    ? "Выберите другой месяц или добавьте новую операцию."
    : "Добавьте первую операцию через форму. Можно загрузить пример.";
  ui.demoDataBtn.hidden = operations.length > 0;

  list.forEach((operation) => {
    const row = document.createElement("li");
    row.className = "op";

    const icon = document.createElement("span");
    icon.className = `op__icon op__icon--${operation.type}`;
    icon.setAttribute("aria-hidden", "true");
    // Доход — стрелка вверх, расход — стрелка вниз (как в главной карточке)
    const arrow = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    arrow.classList.add("icon");
    const arrowUse = document.createElementNS("http://www.w3.org/2000/svg", "use");
    arrowUse.setAttribute("href", operation.type === "income" ? "#i-up" : "#i-down");
    arrow.append(arrowUse);
    icon.append(arrow);

    const details = document.createElement("div");
    details.className = "op__details";

    const date = document.createElement("span");
    date.className = "op__date";
    date.textContent = `${formatDate(operation.date)} · ${CARDS[operation.card]}`;

    const category = document.createElement("span");
    category.className = "op__cat";
    const categoryName = document.createElement("span");
    categoryName.textContent = operation.category;
    category.append(createCategoryIcon(operation.category), categoryName);

    const note = document.createElement("span");
    note.className = "op__comment";
    note.textContent = operation.note || "Без комментария";

    details.append(date, category, note);

    const amount = document.createElement("span");
    amount.className = `op__amount op__amount--${operation.type}`;
    amount.textContent = formatOperationAmount(operation);

    const actions = document.createElement("div");
    actions.className = "op__actions";
    const editButton = createIconButton("edit", `Изменить: ${operation.category}`, "i-edit");
    const deleteButton = createIconButton("delete", `Удалить: ${operation.category}`, "i-trash", "icon-btn--danger");
    editButton.dataset.id = String(operation.id);
    deleteButton.dataset.id = String(operation.id);
    actions.append(editButton, deleteButton);

    row.append(icon, details, amount, actions);
    ui.opsList.append(row);
  });
}

function renderCategories() {
  const categories = calcCategoryTotals(getFilteredOperations());
  const totalExpenses = categories.reduce((sum, item) => sum + item.amount, 0);
  const hasExpenses = totalExpenses > 0;

  ui.chartBlock.hidden = !hasExpenses;
  ui.chartEmpty.hidden = hasExpenses;
  ui.chartTotal.textContent = formatMoney(totalExpenses);
  ui.legend.replaceChildren();

  if (!hasExpenses) {
    ui.chart.style.removeProperty("--chart");
    return;
  }

  let end = 0;
  const segments = categories.map((item) => {
    const start = end;
    end += (item.amount / totalExpenses) * 100;
    const color = CATEGORY_COLORS[item.category] || "var(--cat-other)";
    return `${color} ${start}% ${end}%`;
  });
  ui.chart.style.setProperty("--chart", `conic-gradient(${segments.join(", ")})`);
  ui.chart.setAttribute("aria-label", `Расходы за месяц: ${formatMoney(totalExpenses)}`);

  categories.forEach((item) => {
    const share = (item.amount / totalExpenses) * 100;
    const color = CATEGORY_COLORS[item.category] || "var(--cat-other)";
    const row = document.createElement("li");
    row.className = "legend__item";

    const marker = document.createElement("span");
    marker.className = "marker";
    marker.style.backgroundColor = color;
    marker.style.color = color;
    marker.setAttribute("aria-hidden", "true");

    const label = document.createElement("span");
    label.className = "legend__category";

    const categoryName = document.createElement("span");
    categoryName.className = "legend__name";
    categoryName.append(createCategoryIcon(item.category), document.createTextNode(item.category));

    const percentage = document.createElement("span");
    percentage.className = "legend__pct";
    percentage.textContent = `${share.toLocaleString("ru-RU", { maximumFractionDigits: 1 })}%`;
    label.append(categoryName, percentage);

    const amount = document.createElement("span");
    amount.className = "legend__amount";
    amount.textContent = formatMoney(item.amount);

    row.append(marker, label, amount);
    ui.legend.append(row);
  });
}

function renderLimit() {
  const totals = calcTotals(getFilteredOperations());
  const spent = totals.expense;
  const remaining = limitAmount - spent;
  const percent = limitAmount > 0 ? (spent / limitAmount) * 100 : 0;
  const progress = Math.min(100, Math.max(0, percent));
  const exceeded = limitAmount > 0 && spent > limitAmount;

  if (document.activeElement !== ui.limitInput) {
    ui.limitInput.value = limitAmount > 0 ? String(limitAmount) : "";
  }

  ui.limitSpent.textContent = formatMoney(spent);
  ui.limitRest.textContent = limitAmount > 0 ? formatMoney(remaining) : "—";
  ui.limitPercent.textContent = limitAmount > 0 ? `${Math.round(percent)}%` : "Без лимита";
  ui.limitProgressBar.style.setProperty("--value", String(progress));
  ui.limitProgress.setAttribute("aria-valuenow", String(Math.round(progress)));
  ui.limitProgress.classList.toggle("progress--over", exceeded);
  ui.summary.classList.toggle("summary--over", exceeded);
  ui.limitBadge.hidden = !exceeded;
  ui.limitWarning.hidden = !exceeded;
  if (exceeded) ui.limitWarningText.textContent = `Лимит превышен на ${formatMoney(spent - limitAmount)}.`;
}

function renderCategoryLimits() {
  const spentByCategory = new Map(
    calcCategoryTotals(getFilteredOperations()).map((item) => [item.category, item.amount])
  );
  const limited = CATEGORIES.expense.filter((category) => categoryLimits[category] > 0);

  ui.catLimitList.replaceChildren();
  ui.catLimitEmpty.hidden = limited.length > 0;
  ui.catLimitSubmit.textContent = categoryLimits[ui.catLimitSelect.value] ? "Изменить" : "Задать";

  limited.forEach((category) => {
    const limit = categoryLimits[category];
    const spent = spentByCategory.get(category) || 0;
    const progressValue = Math.min(100, (spent / limit) * 100);
    const exceeded = spent > limit;

    const row = document.createElement("li");
    row.className = exceeded ? "cat-limit cat-limit--over" : "cat-limit";

    const head = document.createElement("div");
    head.className = "cat-limit__head";

    const name = document.createElement("span");
    name.className = "cat-limit__name";
    const nameText = document.createElement("span");
    nameText.className = "cat-limit__label";
    nameText.textContent = category;
    name.append(createCategoryIcon(category), nameText);

    const amount = document.createElement("span");
    amount.className = "cat-limit__amount";
    amount.textContent = `${formatMoney(spent)} из ${formatMoney(limit)}`;

    const deleteButton = createIconButton("delete-limit", `Убрать лимит: ${category}`, "i-close");
    deleteButton.dataset.category = category;
    head.append(name, amount, deleteButton);

    const progress = document.createElement("div");
    progress.className = exceeded ? "progress progress--over" : "progress";
    progress.setAttribute("role", "progressbar");
    progress.setAttribute("aria-label", `Использовано лимита: ${category}`);
    progress.setAttribute("aria-valuemin", "0");
    progress.setAttribute("aria-valuemax", "100");
    progress.setAttribute("aria-valuenow", String(Math.round(progressValue)));
    const bar = document.createElement("span");
    bar.className = "progress__bar";
    bar.style.setProperty("--value", String(progressValue));
    progress.append(bar);

    const status = document.createElement("p");
    status.className = "cat-limit__status";
    status.textContent = exceeded
      ? `Превышен на ${formatMoney(spent - limit)}`
      : `Осталось ${formatMoney(limit - spent)}`;

    row.append(head, progress, status);
    ui.catLimitList.append(row);
  });
}

function renderAll() {
  renderTotals();
  renderList();
  renderCategories();
  renderLimit();
  renderCategoryLimits();
  renderInsights();
  renderDailyChart();
  renderGoal();
}

function clearForm() {
  editingId = null;
  ui.opForm.reset();
  ui.typeExpense.checked = true;
  updateCategoryOptions();
  ui.dateInput.value = todayLocal();
  ui.formTitle.textContent = "Новая операция";
  ui.submitBtn.textContent = "Добавить";
  ui.cancelBtn.hidden = true;
  ui.editBadge.hidden = true;
  ui.formCard.classList.remove("card--editing");
  setAmountError("");
}

function addOperation(data) {
  operations.push({ id: getNextId(), ...data });
  const saved = saveOperations();
  clearForm();
  renderAll();
  if (saved) setDataMessage("Операция добавлена.");
}

function updateOperation(id, data) {
  const index = operations.findIndex((item) => item.id === id);
  if (index < 0) return;

  operations[index] = { ...operations[index], ...data, id };
  const saved = saveOperations();
  clearForm();
  renderAll();
  if (saved) setDataMessage("Операция обновлена.");
}

function deleteOperation(id) {
  const index = operations.findIndex((item) => item.id === id);
  if (index < 0) return;

  // Запоминаем операцию и её место, чтобы можно было отменить удаление
  const [removed] = operations.splice(index, 1);
  if (editingId === id) clearForm();
  const saved = saveOperations();
  renderAll();
  if (saved) {
    setDataMessage("Операция удалена.");
    showUndoToast(removed, index);
  }
}

function beginEdit(id) {
  const operation = operations.find((item) => item.id === id);
  if (!operation) return;

  editingId = id;
  ui.typeIncome.checked = operation.type === "income";
  ui.typeExpense.checked = operation.type === "expense";
  updateCategoryOptions(operation.category);
  ui.cardKaspi.checked = operation.card === "kaspi";
  ui.cardHalyk.checked = operation.card === "halyk";
  ui.amountInput.value = String(operation.amount);
  ui.dateInput.value = operation.date;
  ui.noteInput.value = operation.note;
  ui.formTitle.textContent = "Изменить операцию";
  ui.submitBtn.textContent = "Сохранить";
  ui.cancelBtn.hidden = false;
  ui.editBadge.hidden = false;
  ui.formCard.classList.add("card--editing");
  setAmountError("");
  ui.formCard.scrollIntoView({ behavior: "smooth", block: "center" });
  ui.amountInput.focus({ preventScroll: true });
}

function submitOperation(event) {
  event.preventDefault();
  const amount = validateAmount(ui.amountInput.value);
  if (amount === null) {
    ui.amountInput.focus();
    return;
  }

  const type = getSelectedType();
  const category = CATEGORIES[type].includes(ui.categorySelect.value)
    ? ui.categorySelect.value
    : CATEGORIES[type][0];
  const data = {
    type,
    amount,
    category,
    date: isValidDate(ui.dateInput.value) ? ui.dateInput.value : todayLocal(),
    card: getSelectedCard(),
    note: ui.noteInput.value.trim().slice(0, 100)
  };

  if (editingId === null) addOperation(data);
  else updateOperation(editingId, data);
}

function saveLimit(announce = false) {
  const value = Number(ui.limitInput.value);
  limitAmount = Number.isFinite(value) && value > 0 ? value : 0;
  const saved = limitAmount > 0
    ? writeStorage(STORAGE_KEYS.limit, String(limitAmount))
    : removeStorage(STORAGE_KEYS.limit);
  renderAll();
  if (announce && !saved) setDataMessage("Не удалось сохранить лимит в этом браузере.");
  else if (announce) setDataMessage(limitAmount > 0 ? "Лимит сохранён." : "Лимит очищен.");
}

function fillCategoryLimitOptions() {
  CATEGORIES.expense.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    ui.catLimitSelect.append(option);
  });
}

// При выборе категории подставляем её текущий лимит, чтобы его было легко изменить
function showSelectedCategoryLimit() {
  const limit = categoryLimits[ui.catLimitSelect.value];
  ui.catLimitInput.value = limit ? String(limit) : "";
  ui.catLimitError.textContent = "";
  ui.catLimitInput.removeAttribute("aria-invalid");
  ui.catLimitSubmit.textContent = limit ? "Изменить" : "Задать";
}

function submitCategoryLimit(event) {
  event.preventDefault();
  const category = ui.catLimitSelect.value;
  const amount = Number(ui.catLimitInput.value);
  if (!CATEGORIES.expense.includes(category)) return;
  if (!ui.catLimitInput.value || !Number.isFinite(amount) || amount <= 0) {
    ui.catLimitError.textContent = "Введите сумму лимита больше нуля.";
    ui.catLimitInput.setAttribute("aria-invalid", "true");
    ui.catLimitInput.focus();
    return;
  }

  categoryLimits[category] = amount;
  const saved = saveCategoryLimits();
  ui.catLimitInput.value = "";
  renderAll();
  if (saved) setDataMessage(`Лимит для категории «${category}» сохранён.`);
}

function deleteCategoryLimit(category) {
  if (!categoryLimits[category]) return;
  delete categoryLimits[category];
  const saved = saveCategoryLimits();
  if (ui.catLimitSelect.value === category) ui.catLimitInput.value = "";
  renderAll();
  if (saved) setDataMessage(`Лимит для категории «${category}» убран.`);
}

function getDemoDate(day, monthOffset = 0) {
  const now = new Date();
  const safeDay = monthOffset === 0 ? Math.min(day, now.getDate()) : day;
  return dateInMonthOffset(monthOffset, safeDay);
}

function addDemoData() {
  if (operations.length) return;

  // Стипендия приходит на Kaspi, подработка — на Halyk; расходы идут с обеих карт
  const samples = [
    { type: "expense", amount: 3100, category: "Еда", date: getDemoDate(18, -1), card: "kaspi", note: "Продукты" },
    { type: "expense", amount: 9000, category: "Учёба", date: getDemoDate(22, -1), card: "halyk", note: "Курс английского" },
    { type: "income", amount: 45000, category: "Стипендия", date: getDemoDate(5), card: "kaspi", note: "Месячная стипендия" },
    { type: "income", amount: 18000, category: "Подработка", date: getDemoDate(18), card: "halyk", note: "Смена в выходной" },
    { type: "income", amount: 10000, category: "Помощь семьи", date: getDemoDate(10), card: "kaspi", note: "Перевод от родителей" },
    { type: "expense", amount: 4200, category: "Еда", date: getDemoDate(6), card: "kaspi", note: "Обед и продукты" },
    { type: "expense", amount: 1500, category: "Транспорт", date: getDemoDate(9), card: "kaspi", note: "Проезд на месяц" },
    { type: "expense", amount: 5800, category: "Учёба", date: getDemoDate(11), card: "halyk", note: "Учебные материалы" },
    { type: "expense", amount: 2400, category: "Связь и интернет", date: getDemoDate(13), card: "kaspi", note: "Мобильная связь" },
    { type: "expense", amount: 3600, category: "Развлечения", date: getDemoDate(21), card: "halyk", note: "Кино с друзьями" },
    { type: "expense", amount: 2800, category: "Еда", date: getDemoDate(25), card: "kaspi", note: "Ужин в кафе" },
    { type: "expense", amount: 1200, category: "Другое", date: getDemoDate(27), card: "halyk", note: "Канцелярия" }
  ];

  operations = normalizeOperations(samples.map((item, index) => ({ id: index + 1, ...item })));
  cardStartBalances = { kaspi: 8000, halyk: 12000 };
  saveCardBalances();
  if (limitAmount === 0) {
    limitAmount = 50000;
    writeStorage(STORAGE_KEYS.limit, String(limitAmount));
  }
  if (Object.keys(categoryLimits).length === 0) {
    categoryLimits = { "Еда": 6000, "Развлечения": 5000 };
    saveCategoryLimits();
  }

  const saved = saveOperations();
  renderAll();
  if (saved) setDataMessage("Загружен пример операций. Его можно изменить или удалить.");
}

function previousMonthKey(month) {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(year, monthNumber - 2, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function buildAssistantSummary() {
  const month = ui.monthFilter.value || currentMonth();
  const monthOperations = getFilteredOperations();
  const totals = calcTotals(monthOperations);
  const categories = calcCategoryTotals(monthOperations);
  const previousMonth = previousMonthKey(month);
  const previousOperations = operations.filter((item) => item.date.slice(0, 7) === previousMonth);
  const previousCategories = calcCategoryTotals(previousOperations);
  const previousTotals = calcTotals(previousOperations);
  const forecast = calcMonthForecast(month);
  const changes = calcCategoryChanges(month);

  return {
    month,
    income: totals.income,
    expense: totals.expense,
    balance: totals.balance,
    monthly_limit: limitAmount > 0 ? limitAmount : null,
    categories: categories.map((item) => ({
      category: item.category,
      amount: item.amount,
      share: totals.expense > 0 ? Number(((item.amount / totals.expense) * 100).toFixed(1)) : 0
    })),
    previous_month: {
      month: previousMonth,
      expense: previousTotals.expense,
      categories: previousCategories.map((item) => ({ category: item.category, amount: item.amount }))
    },
    // Прогноз и сравнение — те же расчёты, что в карточке «Совет»
    forecast: {
      status: forecast.status,
      spent: forecast.spent,
      forecast: forecast.forecast,
      daily_average: forecast.dailyAverage,
      days_passed: forecast.daysPassed,
      days_in_month: forecast.daysInMonth,
      limit_day: forecast.limitDay
    },
    category_changes: changes.rows.map((row) => ({
      category: row.category,
      amount: row.amount,
      previous_amount: row.previousAmount,
      change_percent: row.change
    })),
    expense_change_percent: changes.change
  };
}

function appendAssistantMessage(role, message, tips = []) {
  const bubble = document.createElement("div");
  bubble.className = `assistant-message assistant-message--${role}`;

  const text = document.createElement("p");
  text.textContent = message;
  bubble.append(text);

  if (tips.length) {
    const list = document.createElement("ul");
    list.className = "assistant-tips";
    tips.slice(0, 2).forEach((tip) => {
      const item = document.createElement("li");
      item.textContent = tip;
      list.append(item);
    });
    bubble.append(list);
  }

  ui.assistantMessages.append(bubble);
  ui.assistantMessages.scrollTop = ui.assistantMessages.scrollHeight;
}

function setAssistantOpen(open) {
  ui.assistantPanel.hidden = !open;
  ui.assistantLauncher.setAttribute("aria-expanded", String(open));
  if (open) ui.assistantInput.focus();
  else ui.assistantLauncher.focus();
}

async function askAssistant(question) {
  if (assistantBusy) return;
  const summary = buildAssistantSummary();
  if (summary.categories.length === 0) {
    appendAssistantMessage("bot", "В выбранном месяце пока нет расходов. Добавьте операции или выберите другой месяц — тогда я смогу их разобрать.");
    return;
  }

  if (window.location.protocol === "file:") {
    appendAssistantMessage("bot", "Чтобы подключить ИИ, запустите проект командой python3 server.py и откройте адрес, который покажет сервер.");
    return;
  }

  assistantBusy = true;
  ui.assistantSend.disabled = true;
  ui.assistantForm.setAttribute("aria-busy", "true");
  ui.assistantStatus.textContent = "Смотрю расходы выбранного месяца…";
  const history = assistantHistory.slice(-6);

  try {
    const response = await fetch("/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, summary, history })
    });
    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error("Сервер вернул непонятный ответ. Попробуйте ещё раз.");
    }
    if (!response.ok) {
      throw new Error(typeof result.error === "string" ? result.error : "Не удалось получить ответ. Попробуйте позже.");
    }

    if (typeof result.reply !== "string" || !result.reply.trim()
      || !Array.isArray(result.tips) || !result.tips.every((tip) => typeof tip === "string")) {
      throw new Error("Помощник вернул ответ, который не удалось прочитать. Попробуйте ещё раз.");
    }

    const tips = result.tips.slice(0, 2);
    appendAssistantMessage("bot", result.reply.trim(), tips);
    assistantHistory.push({ role: "user", content: question });
    assistantHistory.push({ role: "assistant", content: [result.reply.trim(), ...tips].join(" ") });
    assistantHistory = assistantHistory.slice(-6);
    ui.assistantStatus.textContent = "";
  } catch (error) {
    const isNetworkError = error instanceof TypeError;
    appendAssistantMessage(
      "bot",
      isNetworkError
        ? "Не удалось связаться с сервером. Проверьте, запущен ли python3 server.py, и подключение к интернету."
        : error instanceof Error ? error.message : "Не удалось связаться с помощником. Проверьте подключение и попробуйте снова."
    );
    ui.assistantStatus.textContent = "Ответ не получен.";
  } finally {
    assistantBusy = false;
    ui.assistantSend.disabled = false;
    ui.assistantForm.removeAttribute("aria-busy");
  }
}

function submitAssistantQuestion(event) {
  event.preventDefault();
  const question = ui.assistantInput.value.trim();
  if (!question || assistantBusy) return;

  ui.assistantInput.value = "";
  appendAssistantMessage("user", question);
  askAssistant(question);
}

function exportOperations() {
  const file = new Blob([JSON.stringify(operations, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = `budget-ibrayev-${currentMonth()}.json`;
  link.click();
  URL.revokeObjectURL(url);
  setDataMessage("Файл с операциями скачан.");
}

async function importOperations(file) {
  try {
    const parsed = JSON.parse(await file.text());
    operations = normalizeOperations(parsed);
    const saved = saveOperations();
    clearForm();
    renderAll();
    if (saved) setDataMessage(`Импортировано операций: ${operations.length}.`);
  } catch (error) {
    setDataMessage(error instanceof Error ? `Не удалось импортировать: ${error.message}` : "Не удалось прочитать файл.");
  } finally {
    ui.importFile.value = "";
  }
}

function checkElements() {
  for (const [name, element] of Object.entries(ui)) {
    if (!element) console.error(`Не найден элемент страницы: ${name}`);
  }
}

ui.themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(nextTheme, true);
});

ui.typeIncome.addEventListener("change", () => updateCategoryOptions());
ui.typeExpense.addEventListener("change", () => updateCategoryOptions());
ui.opForm.addEventListener("submit", submitOperation);
ui.amountInput.addEventListener("input", () => {
  if (ui.amountError.textContent) setAmountError("");
});
ui.cancelBtn.addEventListener("click", clearForm);
ui.limitInput.addEventListener("input", () => saveLimit());
ui.kaspiBalance.addEventListener("input", () => setCardBalance("kaspi", ui.kaspiBalance));
ui.halykBalance.addEventListener("input", () => setCardBalance("halyk", ui.halykBalance));
// Когда пользователь ушёл из поля, показываем точный текущий баланс
ui.kaspiBalance.addEventListener("blur", renderTotals);
ui.halykBalance.addEventListener("blur", renderTotals);
ui.limitInput.addEventListener("change", () => saveLimit(true));
ui.catLimitForm.addEventListener("submit", submitCategoryLimit);
ui.catLimitSelect.addEventListener("change", showSelectedCategoryLimit);
ui.catLimitInput.addEventListener("input", () => {
  ui.catLimitError.textContent = "";
  ui.catLimitInput.removeAttribute("aria-invalid");
});
ui.catLimitList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action='delete-limit']");
  if (button) deleteCategoryLimit(button.dataset.category);
});
ui.demoDataBtn.addEventListener("click", addDemoData);
ui.exportBtn.addEventListener("click", exportOperations);
ui.importBtn.addEventListener("click", () => ui.importFile.click());
ui.importFile.addEventListener("change", () => {
  const file = ui.importFile.files[0];
  if (file) importOperations(file);
});

ui.opsList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const id = Number(button.dataset.id);
  if (!Number.isSafeInteger(id)) return;
  if (button.dataset.action === "edit") beginEdit(id);
  if (button.dataset.action === "delete") deleteOperation(id);
});

const fab = document.getElementById("fab");
fab.addEventListener("click", () => {
  ui.formCard.scrollIntoView({ behavior: "smooth", block: "start" });
  setTimeout(() => ui.amountInput.focus({ preventScroll: true }), 350);
});

ui.assistantLauncher.addEventListener("click", () => setAssistantOpen(true));
ui.assistantClose.addEventListener("click", () => setAssistantOpen(false));
ui.assistantSuggestion.addEventListener("click", () => {
  ui.assistantInput.value = "На какую категорию у меня уходит больше всего денег? Где я могу сократить расходы?";
  ui.assistantInput.focus();
});
ui.assistantForm.addEventListener("submit", submitAssistantQuestion);
ui.assistantInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    ui.assistantForm.requestSubmit();
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !ui.assistantPanel.hidden) setAssistantOpen(false);
});

const navLinks = Array.from(document.querySelectorAll(".nav__link"));
const navTargets = navLinks
  .map((link) => ({ link, section: document.querySelector(link.getAttribute("href")) }))
  .filter((item) => item.section);

function updateActiveNav() {
  const line = window.innerHeight * 0.33;
  let active = navTargets[0];
  let bestTop = -Infinity;
  navTargets.forEach((item) => {
    const top = Math.round(item.section.getBoundingClientRect().top);
    if (top <= line && top > bestTop) {
      bestTop = top;
      active = item;
    }
  });
  navTargets.forEach((item) => item.link.classList.toggle("is-active", item === active));
}

if (navTargets.length) {
  window.addEventListener("scroll", updateActiveNav, { passive: true });
  window.addEventListener("resize", updateActiveNav);
}

// ---------- Красивые выпадающие списки и календарь ----------
// Настоящие <select> и <input type="date"> остаются в форме, но скрыты.
// Код приложения по-прежнему читает и задаёт их value, а красивая кнопка
// рядом только показывает значение и меняет его.

const MONTH_NAMES = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
  "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
const WEEKDAY_NAMES = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

// Вызывает onChange, когда код меняет element.value (событие при этом не приходит)
function watchValue(element, onChange) {
  const native = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), "value");
  Object.defineProperty(element, "value", {
    configurable: true,
    get() { return native.get.call(this); },
    set(newValue) {
      native.set.call(this, newValue);
      onChange();
    }
  });
}

// Подпись <label for="..."> теперь указывает на красивую кнопку
function moveLabel(nativeId, button) {
  button.id = `${nativeId}-button`;
  const label = document.querySelector(`label[for="${nativeId}"]`);
  if (label) label.htmlFor = button.id;
}

// Скрываем настоящее поле от мыши, клавиатуры и экранного диктора
function hideNative(element) {
  element.classList.add("visually-hidden");
  element.tabIndex = -1;
  element.setAttribute("aria-hidden", "true");
}

// Сообщаем остальному коду, что значение изменилось
function notifyChange(element) {
  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
}

// Если снизу не хватает места, открываем окно вверх
function placePopup(holder, popup) {
  const rect = holder.getBoundingClientRect();
  const spaceBelow = window.innerHeight - rect.bottom;
  holder.classList.toggle("is-up", spaceBelow < popup.offsetHeight + 16 && rect.top > spaceBelow);
}

let openPopupClose = null;

function closeOpenPopup() {
  if (openPopupClose) openPopupClose();
}

document.addEventListener("click", (event) => {
  if (openPopupClose && !event.target.closest(".dropdown, .datepicker")) closeOpenPopup();
});

function enhanceSelect(select) {
  const holder = select.closest(".select-wrap");
  holder.classList.add("dropdown");

  const button = document.createElement("button");
  button.type = "button";
  button.className = "input dropdown__button";
  button.setAttribute("aria-haspopup", "listbox");
  button.setAttribute("aria-expanded", "false");

  const list = document.createElement("ul");
  list.className = "dropdown__list";
  list.id = `${select.id}-list`;
  list.tabIndex = -1;
  list.setAttribute("role", "listbox");
  button.setAttribute("aria-controls", list.id);

  moveLabel(select.id, button);
  hideNative(select);
  holder.append(button, list);

  let activeIndex = 0;

  function render() {
    list.replaceChildren();
    Array.from(select.options).forEach((option, index) => {
      const item = document.createElement("li");
      item.className = "dropdown__option";
      item.id = `${select.id}-option-${index}`;
      item.dataset.index = String(index);
      item.textContent = option.textContent;
      item.setAttribute("role", "option");
      item.setAttribute("aria-selected", String(index === select.selectedIndex));
      item.style.setProperty("--d", index);
      list.append(item);
    });
    const selected = select.options[select.selectedIndex];
    button.textContent = selected ? selected.textContent : "";
  }

  function setActive(index) {
    const items = list.children;
    if (!items.length) return;
    activeIndex = (index + items.length) % items.length;
    Array.from(items).forEach((item, i) => item.classList.toggle("is-active", i === activeIndex));
    list.setAttribute("aria-activedescendant", items[activeIndex].id);
    items[activeIndex].scrollIntoView({ block: "nearest" });
  }

  function close(returnFocus = false) {
    holder.classList.remove("is-open");
    button.setAttribute("aria-expanded", "false");
    if (openPopupClose === close) openPopupClose = null;
    if (returnFocus) button.focus();
  }

  function open() {
    closeOpenPopup();
    render();
    holder.classList.add("is-open");
    button.setAttribute("aria-expanded", "true");
    placePopup(holder, list);
    openPopupClose = close;
    setActive(Math.max(select.selectedIndex, 0));
    list.focus();
  }

  function choose(index) {
    const changed = select.selectedIndex !== index;
    select.selectedIndex = index;
    render();
    close(true);
    if (changed) notifyChange(select);
  }

  button.addEventListener("click", () => {
    if (holder.classList.contains("is-open")) close();
    else open();
  });
  button.addEventListener("keydown", (event) => {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
      event.preventDefault();
      open();
    }
  });
  list.addEventListener("click", (event) => {
    const item = event.target.closest(".dropdown__option");
    if (item) choose(Number(item.dataset.index));
  });
  list.addEventListener("mousemove", (event) => {
    const item = event.target.closest(".dropdown__option");
    if (item && Number(item.dataset.index) !== activeIndex) setActive(Number(item.dataset.index));
  });
  list.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown") setActive(activeIndex + 1);
    else if (event.key === "ArrowUp") setActive(activeIndex - 1);
    else if (event.key === "Home") setActive(0);
    else if (event.key === "End") setActive(list.children.length - 1);
    else if (event.key === "Enter" || event.key === " ") choose(activeIndex);
    else if (event.key === "Escape") { event.stopPropagation(); close(true); }
    else if (event.key === "Tab") close();
    else return;
    event.preventDefault();
  });

  // Список категорий меняется при смене типа операции — перерисовываем
  new MutationObserver(render).observe(select, { childList: true });
  watchValue(select, render);
  if (select.form) select.form.addEventListener("reset", () => setTimeout(render));
  render();
}

function enhanceDateInput(input) {
  const holder = document.createElement("div");
  holder.className = "datepicker";
  input.before(holder);

  const button = document.createElement("button");
  button.type = "button";
  button.className = "input datepicker__button";
  button.setAttribute("aria-haspopup", "dialog");
  button.setAttribute("aria-expanded", "false");
  button.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-calendar"/></svg>';
  const buttonText = document.createElement("span");
  button.append(buttonText);

  const popup = document.createElement("div");
  popup.className = "datepicker__popup";
  popup.setAttribute("role", "dialog");
  popup.setAttribute("aria-label", "Выбор даты");
  popup.innerHTML = `
    <div class="datepicker__head">
      <button class="datepicker__nav" type="button" data-step="-1" aria-label="Предыдущий месяц">‹</button>
      <p class="datepicker__title" aria-live="polite"></p>
      <button class="datepicker__nav" type="button" data-step="1" aria-label="Следующий месяц">›</button>
    </div>
    <div class="datepicker__weekdays" aria-hidden="true">${WEEKDAY_NAMES.map((day) => `<span>${day}</span>`).join("")}</div>
    <div class="datepicker__days"></div>
    <div class="datepicker__foot">
      <button class="datepicker__link" type="button" data-action="today">Сегодня</button>
      <button class="datepicker__link" type="button" data-action="clear">Очистить</button>
    </div>`;

  moveLabel(input.id, button);
  hideNative(input);
  holder.append(input, button, popup);

  const title = popup.querySelector(".datepicker__title");
  const daysGrid = popup.querySelector(".datepicker__days");
  let viewYear = 0;
  let viewMonth = 0;

  function showValue() {
    const date = parseLocalDate(input.value);
    // Короткая запись: «29 нояб.», год показываем только если он не текущий
    const options = { day: "numeric", month: "short" };
    if (date && date.getFullYear() !== new Date().getFullYear()) options.year = "numeric";
    buttonText.textContent = date ? date.toLocaleDateString("ru-RU", options) : "Выберите дату";
    button.classList.toggle("is-empty", !date);
  }

  function renderDays(direction = 0) {
    title.textContent = `${MONTH_NAMES[viewMonth]} ${viewYear}`;
    daysGrid.replaceChildren();

    // Неделя начинается с понедельника: getDay() 0 = воскресенье
    const firstWeekday = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const today = todayLocal();

    for (let i = 0; i < firstWeekday; i += 1) daysGrid.append(document.createElement("span"));

    for (let day = 1; day <= daysInMonth; day += 1) {
      const value = formatDateInput(new Date(viewYear, viewMonth, day));
      const dayButton = document.createElement("button");
      dayButton.type = "button";
      dayButton.className = "datepicker__day";
      dayButton.textContent = String(day);
      dayButton.dataset.value = value;
      dayButton.classList.toggle("is-today", value === today);
      dayButton.classList.toggle("is-selected", value === input.value);
      if (value === input.value) dayButton.setAttribute("aria-pressed", "true");
      daysGrid.append(dayButton);
    }

    // Анимация перелистывания месяца
    daysGrid.classList.remove("slide-left", "slide-right");
    if (direction) {
      void daysGrid.offsetWidth;
      daysGrid.classList.add(direction > 0 ? "slide-left" : "slide-right");
    }
  }

  function close(returnFocus = false) {
    holder.classList.remove("is-open");
    button.setAttribute("aria-expanded", "false");
    if (openPopupClose === close) openPopupClose = null;
    if (returnFocus) button.focus();
  }

  function open() {
    closeOpenPopup();
    const date = parseLocalDate(input.value) || new Date();
    viewYear = date.getFullYear();
    viewMonth = date.getMonth();
    renderDays();
    holder.classList.add("is-open");
    button.setAttribute("aria-expanded", "true");
    placePopup(holder, popup);
    openPopupClose = close;
    const focusTarget = daysGrid.querySelector(".is-selected") || daysGrid.querySelector(".is-today") || daysGrid.querySelector("button");
    if (focusTarget) focusTarget.focus();
  }

  function pick(value) {
    input.value = value;
    close(true);
    notifyChange(input);
  }

  function showMonth(date, step) {
    viewYear = date.getFullYear();
    viewMonth = date.getMonth();
    renderDays(step);
  }

  button.addEventListener("click", () => {
    if (holder.classList.contains("is-open")) close();
    else open();
  });
  popup.addEventListener("click", (event) => {
    const nav = event.target.closest(".datepicker__nav");
    const day = event.target.closest(".datepicker__day");
    const action = event.target.closest("[data-action]");
    if (nav) {
      const step = Number(nav.dataset.step);
      showMonth(new Date(viewYear, viewMonth + step, 1), step);
    } else if (day) {
      pick(day.dataset.value);
    } else if (action) {
      pick(action.dataset.action === "today" ? todayLocal() : "");
    }
  });
  popup.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      close(true);
      return;
    }
    // Стрелки двигают фокус по дням
    const day = event.target.closest(".datepicker__day");
    const shifts = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (!day || !(event.key in shifts)) return;
    event.preventDefault();
    const date = parseLocalDate(day.dataset.value);
    date.setDate(date.getDate() + shifts[event.key]);
    if (date.getMonth() !== viewMonth) showMonth(date, shifts[event.key] > 0 ? 1 : -1);
    const target = daysGrid.querySelector(`[data-value="${formatDateInput(date)}"]`);
    if (target) target.focus();
  });
  popup.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !holder.contains(event.relatedTarget)) close();
  });

  watchValue(input, showValue);
  if (input.form) input.form.addEventListener("reset", () => setTimeout(showValue));
  showValue();
}

// ---------- Переключатель месяца в шапке ----------
const MONTH_SHORT = ["Янв", "Фев", "Мар", "Апр", "Май", "Июн", "Июл", "Авг", "Сен", "Окт", "Ноя", "Дек"];

function setupMonthSwitch() {
  const holder = document.getElementById("month-switch");
  const button = document.getElementById("month-button");
  const label = document.getElementById("month-label");
  const yearTitle = document.getElementById("month-year");
  const grid = document.getElementById("month-grid");
  let viewYear = new Date().getFullYear();

  // "2026-11" → { year: 2026, month: 10 } (месяц с нуля, как в Date)
  function readValue() {
    const [year, month] = (ui.monthFilter.value || currentMonth()).split("-").map(Number);
    return { year, month: month - 1 };
  }

  function showLabel() {
    const { year, month } = readValue();
    label.textContent = `${MONTH_NAMES[month]} ${year}`;
  }

  // Меняем месяц и перерисовываем всё приложение
  function setMonth(year, month) {
    const date = new Date(year, month, 1);
    ui.monthFilter.value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    showLabel();
    renderAll();
  }

  function renderGrid() {
    const selected = readValue();
    const today = new Date();
    yearTitle.textContent = String(viewYear);
    grid.replaceChildren();

    MONTH_SHORT.forEach((name, month) => {
      const monthButton = document.createElement("button");
      monthButton.type = "button";
      monthButton.className = "month-pill__month";
      monthButton.textContent = name;
      monthButton.dataset.month = String(month);
      monthButton.setAttribute("aria-label", `${MONTH_NAMES[month]} ${viewYear}`);
      const isSelected = selected.year === viewYear && selected.month === month;
      monthButton.classList.toggle("is-selected", isSelected);
      monthButton.classList.toggle("is-today", today.getFullYear() === viewYear && today.getMonth() === month);
      if (isSelected) monthButton.setAttribute("aria-pressed", "true");
      grid.append(monthButton);
    });
  }

  function close(returnFocus = false) {
    holder.classList.remove("is-open");
    button.setAttribute("aria-expanded", "false");
    if (openPopupClose === close) openPopupClose = null;
    if (returnFocus) button.focus();
  }

  function open() {
    closeOpenPopup();
    viewYear = readValue().year;
    renderGrid();
    holder.classList.add("is-open");
    button.setAttribute("aria-expanded", "true");
    openPopupClose = close;
    const focusTarget = grid.querySelector(".is-selected") || grid.querySelector("button");
    if (focusTarget) focusTarget.focus();
  }

  button.addEventListener("click", () => {
    if (holder.classList.contains("is-open")) close();
    else open();
  });

  document.getElementById("month-prev").addEventListener("click", () => {
    const { year, month } = readValue();
    setMonth(year, month - 1);
  });
  document.getElementById("month-next").addEventListener("click", () => {
    const { year, month } = readValue();
    setMonth(year, month + 1);
  });

  holder.querySelector(".month-pill__popup").addEventListener("click", (event) => {
    const yearStep = event.target.closest("[data-year-step]");
    const monthButton = event.target.closest(".month-pill__month");
    if (yearStep) {
      viewYear += Number(yearStep.dataset.yearStep);
      renderGrid();
    } else if (monthButton) {
      setMonth(viewYear, Number(monthButton.dataset.month));
      close(true);
    } else if (event.target.closest("#month-today")) {
      const today = new Date();
      setMonth(today.getFullYear(), today.getMonth());
      close(true);
    }
  });

  holder.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && holder.classList.contains("is-open")) close(true);
  });

  showLabel();
}

// ===== [FEATURE:insights] Совет: прогноз до конца месяца и сравнение с прошлым =====
// Названия месяцев для фразы «к октябрю»
const MONTH_NAMES_DATIVE = ["январю", "февралю", "марту", "апрелю", "маю", "июню",
  "июлю", "августу", "сентябрю", "октябрю", "ноябрю", "декабрю"];

const insightsUi = {
  month: document.getElementById("advice-month"),
  main: document.getElementById("advice-main"),
  forecast: document.getElementById("advice-forecast"),
  limit: document.getElementById("advice-limit"),
  total: document.getElementById("advice-total"),
  list: document.getElementById("advice-list")
};

function getMonthOperations(month) {
  return operations.filter((item) => item.date.slice(0, 7) === month);
}

// Прогноз: средняя трата в день × число дней в месяце.
// status: "current" — текущий месяц, "past" — прошедший, "future" — будущий.
function calcMonthForecast(month) {
  const [year, monthNumber] = month.split("-").map(Number);
  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  const nowMonth = currentMonth();
  const status = month === nowMonth ? "current" : month < nowMonth ? "past" : "future";
  const spent = calcTotals(getMonthOperations(month)).expense;
  const daysPassed = status === "current" ? Number(todayLocal().slice(8, 10)) : daysInMonth;
  const perDay = spent / daysPassed;
  const forecast = status === "current" ? Math.round(perDay * daysInMonth) : spent;

  // День, когда закончится лимит при таком темпе (null — не закончится в этом месяце)
  let limitDay = null;
  if (status === "current" && limitAmount > 0 && spent > 0 && spent < limitAmount) {
    const day = Math.ceil(limitAmount / perDay);
    if (day <= daysInMonth) limitDay = day;
  }

  return {
    status,
    spent,
    forecast,
    dailyAverage: Math.round(perDay),
    daysPassed,
    daysInMonth,
    limit: limitAmount,
    limitDay
  };
}

// Изменение в процентах; null — в прошлом месяце трат не было
function calcPercentChange(amount, previousAmount) {
  if (previousAmount === 0) return null;
  return Math.round(((amount - previousAmount) / previousAmount) * 100);
}

// Расходы по категориям: этот месяц против прошлого.
// Сначала категории, где сумма изменилась сильнее всего.
function calcCategoryChanges(month) {
  const previousMonth = previousMonthKey(month);
  const currentList = getMonthOperations(month);
  const previousList = getMonthOperations(previousMonth);
  const current = new Map(calcCategoryTotals(currentList).map((item) => [item.category, item.amount]));
  const previous = new Map(calcCategoryTotals(previousList).map((item) => [item.category, item.amount]));

  const rows = CATEGORIES.expense
    .filter((category) => current.has(category) || previous.has(category))
    .map((category) => {
      const amount = current.get(category) || 0;
      const previousAmount = previous.get(category) || 0;
      return { category, amount, previousAmount, change: calcPercentChange(amount, previousAmount) };
    })
    .sort((left, right) =>
      Math.abs(right.amount - right.previousAmount) - Math.abs(left.amount - left.previousAmount));

  const expense = calcTotals(currentList).expense;
  const previousExpense = calcTotals(previousList).expense;
  return { previousMonth, rows, expense, previousExpense, change: calcPercentChange(expense, previousExpense) };
}

// «24 ноября»
function formatDayOfMonth(month, day) {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(year, monthNumber - 1, day).toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
}

// «+12% ↑», «−30% ↓» или «новая»
function formatChange(change) {
  if (change === null) return "новая";
  if (change > 0) return `+${change}% ↑`;
  if (change < 0) return `−${Math.abs(change)}% ↓`;
  return "0%";
}

function getChangeClass(change) {
  if (change === null) return "advice__change advice__change--new";
  if (change > 0) return "advice__change advice__change--up";
  if (change < 0) return "advice__change advice__change--down";
  return "advice__change";
}

// Главный совет одной фразой: выбираем самое важное
function buildMainAdvice(month, forecast, changes) {
  const grown = changes.rows.find((row) => row.change !== null && row.change >= 20);

  if (forecast.status === "future") return "Этот месяц ещё не начался — можно заранее продумать бюджет.";
  if (forecast.spent === 0) {
    return forecast.status === "current" ? "В этом месяце трат пока нет — отличный старт!" : "В этом месяце расходов не было.";
  }
  if (forecast.status === "current" && forecast.limit > 0 && forecast.spent >= forecast.limit) {
    return "Лимит уже исчерпан — до конца месяца лучше тратить только на самое нужное.";
  }
  if (forecast.limitDay) {
    return `При таком темпе лимит закончится ${formatDayOfMonth(month, forecast.limitDay)} — стоит немного притормозить.`;
  }
  if (grown) return `Траты на «${grown.category}» выросли на ${grown.change}% — с них проще всего начать экономить.`;
  if (forecast.status === "current" && forecast.limit > 0) return "Вы укладываетесь в лимит — так держать!";
  if (changes.change !== null && changes.change < 0) {
    return `Расходы на ${Math.abs(changes.change)}% ниже, чем в прошлом месяце, — хороший результат.`;
  }
  return forecast.status === "current"
    ? `При таком темпе за месяц уйдёт ${formatMoney(forecast.forecast)}.`
    : `За месяц потрачено ${formatMoney(forecast.spent)}.`;
}

function renderForecast(month, forecast) {
  const { status, spent, limit } = forecast;
  let text = "";
  let limitText = "";
  let limitState = ""; // "good", "bad" или пусто

  if (status === "future") {
    text = "Прогноз появится, когда месяц начнётся.";
  } else if (spent === 0) {
    text = status === "current" ? "Расходов пока нет — прогноз появится после первой траты." : "Расходов за этот месяц не было.";
  } else if (status === "current") {
    text = `При таком темпе за месяц уйдёт ${formatMoney(forecast.forecast)} — в среднем ${formatMoney(forecast.dailyAverage)} в день.`;
  } else {
    text = `За месяц потрачено ${formatMoney(spent)} — в среднем ${formatMoney(forecast.dailyAverage)} в день.`;
  }

  if (status !== "future") {
    if (limit === 0) {
      limitText = "Задайте лимит, чтобы видеть, хватит ли денег до конца месяца.";
    } else if (spent >= limit) {
      limitText = spent > limit ? `Лимит превышен на ${formatMoney(spent - limit)}.` : "Лимит потрачен полностью.";
      limitState = "bad";
    } else if (forecast.limitDay) {
      limitText = `Лимит закончится примерно ${formatDayOfMonth(month, forecast.limitDay)}.`;
      limitState = "bad";
    } else if (status === "current") {
      limitText = `Укладываетесь в лимит, останется ~${formatMoney(limit - forecast.forecast)}.`;
      limitState = "good";
    } else {
      limitText = `Уложились в лимит, осталось ${formatMoney(limit - spent)}.`;
      limitState = "good";
    }
  }

  insightsUi.forecast.textContent = text;
  insightsUi.limit.textContent = limitText;
  insightsUi.limit.hidden = limitText === "";
  insightsUi.limit.classList.toggle("advice__text--good", limitState === "good");
  insightsUi.limit.classList.toggle("advice__text--bad", limitState === "bad");
}

function renderComparison(changes) {
  const previousName = MONTH_NAMES_DATIVE[Number(changes.previousMonth.slice(5, 7)) - 1];
  insightsUi.total.replaceChildren();
  insightsUi.list.replaceChildren();

  if (changes.previousExpense === 0) {
    insightsUi.total.textContent = "В прошлом месяце расходов нет — сравнивать пока не с чем.";
    return;
  }

  const value = document.createElement("span");
  value.className = getChangeClass(changes.change);
  value.textContent = formatChange(changes.change);
  insightsUi.total.append("Расходы: ", value, ` к ${previousName}`);

  // Показываем до четырёх самых заметных изменений
  changes.rows.slice(0, 4).forEach((row, index) => {
    const item = document.createElement("li");
    item.className = "advice__row";
    item.style.setProperty("--row", String(index));

    const name = document.createElement("span");
    name.className = "advice__name";
    name.textContent = row.category;

    const change = document.createElement("span");
    change.className = getChangeClass(row.change);
    change.textContent = formatChange(row.change);

    item.append(createCategoryIcon(row.category), name, change);
    insightsUi.list.append(item);
  });
}

function renderInsights() {
  const month = ui.monthFilter.value || currentMonth();
  const forecast = calcMonthForecast(month);
  const changes = calcCategoryChanges(month);

  if (forecast.status === "current") {
    insightsUi.month.textContent = `День ${forecast.daysPassed} из ${forecast.daysInMonth}`;
  } else {
    insightsUi.month.textContent = forecast.status === "past" ? "Итог месяца" : "Впереди";
  }
  insightsUi.main.textContent = buildMainAdvice(month, forecast, changes);
  renderForecast(month, forecast);
  renderComparison(changes);
}
// ===== [/FEATURE:insights] =====

// ===== [FEATURE:undo-anim] Отмена удаления и анимация чисел =====
const UNDO_TIME_MS = 5000;
const MONEY_ANIMATION_MS = 600;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const undoToast = document.getElementById("undo-toast");
const undoToastText = document.getElementById("undo-toast-text");
const undoToastButton = document.getElementById("undo-toast-btn");
const undoToastProgress = document.getElementById("undo-toast-progress");

// Последняя удалённая операция и её место в массиве
let lastDeleted = null;
let undoTimerId = null;

function showUndoToast(operation, index) {
  // Новое удаление заменяет прошлое: прошлое становится окончательным
  clearTimeout(undoTimerId);
  lastDeleted = { operation, index };

  undoToastText.textContent = `Операция удалена · ${operation.category} ${formatOperationAmount(operation)}`;

  // Перезапускаем полоску времени
  undoToastProgress.classList.remove("is-running");
  void undoToastProgress.offsetWidth;
  undoToastProgress.classList.add("is-running");

  undoToast.classList.add("is-visible");
  undoTimerId = setTimeout(hideUndoToast, UNDO_TIME_MS);
}

function hideUndoToast() {
  clearTimeout(undoTimerId);
  lastDeleted = null;
  undoToast.classList.remove("is-visible");
}

function undoDelete() {
  if (!lastDeleted) return;
  const { operation, index } = lastDeleted;

  // Если номер уже занят новой операцией, выдаём новый
  const restored = operations.some((item) => item.id === operation.id)
    ? { ...operation, id: getNextId() }
    : operation;

  operations.splice(Math.min(index, operations.length), 0, restored);
  hideUndoToast();
  const saved = saveOperations();
  renderAll();
  if (saved) setDataMessage("Удаление отменено.");
}

undoToastButton.addEventListener("click", undoDelete);

// Плавно меняет сумму в элементе от прошлого значения к новому
function animateMoney(element, toValue, formatFn = formatMoney) {
  const fromValue = Number(element.dataset.value) || 0;
  element.dataset.value = String(toValue);
  cancelAnimationFrame(Number(element.dataset.frameId));

  if (reducedMotion.matches || fromValue === toValue) {
    element.textContent = formatFn(toValue);
    return;
  }

  const startTime = performance.now();

  function step(now) {
    const progress = Math.min((now - startTime) / MONEY_ANIMATION_MS, 1);
    const eased = 1 - Math.pow(1 - progress, 3); // ease-out
    const value = progress < 1 ? Math.round(fromValue + (toValue - fromValue) * eased) : toValue;
    element.textContent = formatFn(value);
    if (progress < 1) element.dataset.frameId = String(requestAnimationFrame(step));
  }

  element.dataset.frameId = String(requestAnimationFrame(step));
}
// ===== [/FEATURE:undo-anim] =====

// ===== [FEATURE:search] Поиск и фильтр операций =====
const opsSearchInput = document.getElementById("ops-search-input");
const opsSearchClear = document.getElementById("ops-search-clear");
const opsNothing = document.getElementById("ops-nothing");

// Выбранный тип в фильтре: "all", "income" или "expense"
function getOpsTypeFilter() {
  return document.querySelector('input[name="ops-type"]:checked').value;
}

function getOpsSearchText() {
  return opsSearchInput.value.trim().toLocaleLowerCase("ru-RU");
}

// Активен ли поиск или фильтр по типу
function isOpsFilterActive() {
  return getOpsSearchText() !== "" || getOpsTypeFilter() !== "all";
}

// Оставляет операции, подходящие под поиск и тип (только для списка)
function filterOpsBySearch(list) {
  const text = getOpsSearchText();
  const type = getOpsTypeFilter();
  return list.filter((operation) => {
    const typeMatches = type === "all" || operation.type === type;
    const category = operation.category.toLocaleLowerCase("ru-RU");
    const note = (operation.note || "").toLocaleLowerCase("ru-RU");
    const textMatches = text === "" || category.includes(text) || note.includes(text);
    return typeMatches && textMatches;
  });
}

// Сбрасывает поиск и тип, затем перерисовывает список
function resetOpsFilter() {
  opsSearchInput.value = "";
  document.getElementById("ops-type-all").checked = true;
  opsSearchClear.hidden = true;
  renderList();
}

opsSearchInput.addEventListener("input", () => {
  opsSearchClear.hidden = opsSearchInput.value === "";
  renderList();
});

// Кнопка × очищает только текст поиска (тип оставляем)
opsSearchClear.addEventListener("click", () => {
  opsSearchInput.value = "";
  opsSearchClear.hidden = true;
  opsSearchInput.focus();
  renderList();
});

document.querySelectorAll('input[name="ops-type"]').forEach((input) => {
  input.addEventListener("change", renderList);
});

document.getElementById("ops-reset").addEventListener("click", resetOpsFilter);
// ===== [/FEATURE:search] =====

// ===== [FEATURE:days] Траты по дням и экспорт CSV =====
const daysUi = {
  total: document.getElementById("days-total"),
  chart: document.getElementById("days-chart"),
  readout: document.getElementById("days-readout"),
  plot: document.getElementById("days-plot"),
  axis: document.getElementById("days-axis"),
  empty: document.getElementById("days-empty"),
  csvBtn: document.getElementById("export-csv-btn")
};

// Текст подписи над графиком, когда ни один столбик не выбран
let daysDefaultReadout = "";

// Сумма расходов за каждый день месяца: индекс 0 — 1-е число
function calcDailyExpenses(month) {
  const [year, monthNumber] = month.split("-").map(Number);
  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  const sums = new Array(daysInMonth).fill(0);

  getFilteredOperations().forEach((item) => {
    if (item.type !== "expense") return;
    const day = Number(item.date.slice(8, 10));
    sums[day - 1] += item.amount;
  });
  return sums;
}

function renderDailyChart() {
  const month = ui.monthFilter.value || currentMonth();
  const sums = calcDailyExpenses(month);
  const total = sums.reduce((sum, value) => sum + value, 0);

  daysUi.total.textContent = formatMoney(total);
  daysUi.chart.hidden = total === 0;
  daysUi.empty.hidden = total > 0;
  daysUi.plot.replaceChildren();
  daysUi.axis.replaceChildren();
  if (total === 0) return;

  const maxSum = Math.max(...sums);
  const maxDay = sums.indexOf(maxSum) + 1;
  const todayDay = month === currentMonth() ? new Date().getDate() : 0;
  // Норма в день: лимит делим на число дней месяца
  const norm = limitAmount > 0 ? limitAmount / sums.length : 0;
  // Шкала: самый большой день или норма, чтобы линия нормы помещалась
  const scale = Math.max(maxSum, norm);

  sums.forEach((sum, index) => {
    const day = index + 1;
    const tip = `${formatDate(`${month}-${String(day).padStart(2, "0")}`)}: ${formatMoney(sum)}`;

    const column = document.createElement("div");
    column.className = "days__col";
    column.tabIndex = 0;
    column.title = tip;
    column.dataset.tip = tip;
    column.setAttribute("aria-label", tip);

    const bar = document.createElement("span");
    bar.className = "days__bar";
    bar.style.height = `${(sum / scale) * 100}%`;
    bar.style.setProperty("--d", String(index));
    if (sum === 0) bar.classList.add("days__bar--zero");
    if (day === maxDay) bar.classList.add("days__bar--max");
    if (day === todayDay) bar.classList.add("days__bar--today");
    column.append(bar);
    daysUi.plot.append(column);

    // Подписи: 1-е и каждое 5-е число видны всегда, остальные скрываются на узких экранах
    const label = document.createElement("span");
    label.className = "days__label";
    if (day !== 1 && day % 5 !== 0) label.classList.add("days__label--minor");
    if (day === todayDay) label.classList.add("days__label--today");
    label.textContent = String(day);
    daysUi.axis.append(label);
  });

  if (norm > 0) {
    const line = document.createElement("div");
    line.className = "days__norm";
    line.style.bottom = `${(norm / scale) * 100}%`;
    const lineLabel = document.createElement("span");
    lineLabel.className = "days__norm-label";
    lineLabel.textContent = "норма в день";
    line.append(lineLabel);
    daysUi.plot.append(line);
  }

  // Среднее: для текущего месяца делим на прошедшие дни, для прошлых — на все
  const average = Math.round(total / (todayDay || sums.length));
  daysDefaultReadout = `В среднем ${formatMoney(average)} в день · больше всего ${formatDate(`${month}-${String(maxDay).padStart(2, "0")}`)}`;
  daysUi.readout.textContent = daysDefaultReadout;
}

// Показываем сумму дня при наведении или фокусе на столбик
function showDayReadout(event) {
  const column = event.target.closest(".days__col");
  daysUi.readout.textContent = column ? column.dataset.tip : daysDefaultReadout;
}

function resetDayReadout() {
  daysUi.readout.textContent = daysDefaultReadout;
}

// Ячейка CSV: защита от формул Excel и экранирование кавычек, «;» и переносов строк
function toCsvCell(value, isText) {
  let text = String(value);
  if (isText && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[";\r\n]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

function exportOperationsCsv() {
  const rows = ["Дата;Тип;Категория;Карта;Сумма;Комментарий"];
  operations.forEach((item) => {
    const amount = item.type === "expense" ? -item.amount : item.amount;
    rows.push([
      toCsvCell(item.date, true),
      toCsvCell(item.type === "income" ? "Доход" : "Расход", true),
      toCsvCell(item.category, true),
      toCsvCell(CARDS[item.card] || "", true),
      // Русский Excel ждёт десятичную запятую
      toCsvCell(String(amount).replace(".", ","), false),
      toCsvCell(item.note || "", true)
    ].join(";"));
  });

  // BOM в начале, чтобы Excel понял кодировку UTF-8 и не исказил кириллицу
  const file = new Blob(["﻿" + rows.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = `budget-${todayLocal()}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  setDataMessage("CSV сохранён — откройте его в Excel.");
}

daysUi.plot.addEventListener("mouseover", showDayReadout);
daysUi.plot.addEventListener("focusin", showDayReadout);
daysUi.plot.addEventListener("mouseleave", resetDayReadout);
daysUi.plot.addEventListener("focusout", resetDayReadout);
daysUi.csvBtn.addEventListener("click", exportOperationsCsv);
// ===== [/FEATURE:days] =====

// ===== [FEATURE:goal] Копилка =====
const GOAL_MAX_AMOUNT = 100000000;
const GOAL_NAME_MAX_LENGTH = 40;

const goalUi = {
  section: document.getElementById("goal-section"),
  editBtn: document.getElementById("goal-edit-btn"),
  form: document.getElementById("goal-form"),
  intro: document.getElementById("goal-intro"),
  nameField: document.getElementById("goal-name-field"),
  nameInput: document.getElementById("goal-name-input"),
  nameError: document.getElementById("goal-name-error"),
  targetField: document.getElementById("goal-target-field"),
  targetInput: document.getElementById("goal-target-input"),
  targetError: document.getElementById("goal-target-error"),
  submitBtn: document.getElementById("goal-submit"),
  cancelBtn: document.getElementById("goal-cancel"),
  resetBtn: document.getElementById("goal-reset"),
  resetText: document.getElementById("goal-reset-text"),
  view: document.getElementById("goal-view"),
  name: document.getElementById("goal-name"),
  saved: document.getElementById("goal-saved"),
  target: document.getElementById("goal-target"),
  progress: document.getElementById("goal-progress"),
  progressBar: document.querySelector("#goal-progress .progress__bar"),
  percent: document.getElementById("goal-percent"),
  rest: document.getElementById("goal-rest"),
  moneyForm: document.getElementById("goal-money-form"),
  moneyField: document.getElementById("goal-money-field"),
  moneyInput: document.getElementById("goal-money-input"),
  moneyError: document.getElementById("goal-money-error"),
  takeBtn: document.getElementById("goal-take-btn")
};

let goal = null; // { name, target, saved } или null, если цели ещё нет
let goalEditing = false;
let goalResetArmed = false; // первый клик по «Сбросить цель» только просит подтверждение

function loadGoal() {
  try {
    const saved = JSON.parse(readStorage(STORAGE_KEYS.goal) || "null");
    if (saved && typeof saved.name === "string" && Number(saved.target) > 0) {
      goal = {
        name: saved.name.slice(0, GOAL_NAME_MAX_LENGTH),
        target: Number(saved.target),
        saved: Math.max(Number(saved.saved) || 0, 0)
      };
    }
  } catch {
    goal = null; // повреждённые данные: начинаем без цели
  }
}

function saveGoal() {
  if (goal) writeStorage(STORAGE_KEYS.goal, JSON.stringify(goal));
  else removeStorage(STORAGE_KEYS.goal);
}

// Текст ошибки под полем (через textContent) и красная рамка
function setGoalError(field, errorElement, message) {
  errorElement.textContent = message;
  field.classList.toggle("field--error", Boolean(message));
  field.querySelector("input").setAttribute("aria-invalid", String(Boolean(message)));
}

// Сумма — положительное число не больше 100 000 000 ₸. Возвращает текст ошибки или ""
function getGoalAmountError(value) {
  const amount = Number(value);
  if (value === "" || !Number.isFinite(amount) || amount <= 0) return "Введите сумму больше нуля.";
  if (amount > GOAL_MAX_AMOUNT) return `Сумма не больше ${formatMoney(GOAL_MAX_AMOUNT)}.`;
  return "";
}

function clearGoalErrors() {
  setGoalError(goalUi.nameField, goalUi.nameError, "");
  setGoalError(goalUi.targetField, goalUi.targetError, "");
  setGoalError(goalUi.moneyField, goalUi.moneyError, "");
}

// Создание новой цели или сохранение изменённой
function submitGoalForm(event) {
  event.preventDefault();
  const name = goalUi.nameInput.value.trim().slice(0, GOAL_NAME_MAX_LENGTH);
  const targetError = getGoalAmountError(goalUi.targetInput.value);
  setGoalError(goalUi.nameField, goalUi.nameError, name ? "" : "Введите название цели.");
  setGoalError(goalUi.targetField, goalUi.targetError, targetError);
  if (!name || targetError) return;

  goal = { name, target: Number(goalUi.targetInput.value), saved: goal ? goal.saved : 0 };
  goalEditing = false;
  goalResetArmed = false;
  saveGoal();
  renderGoal();
}

// sign = 1 — отложить, sign = -1 — снять
function changeGoalSaved(sign) {
  const value = goalUi.moneyInput.value;
  const amount = Number(value);
  let error = getGoalAmountError(value);
  if (!error && sign < 0 && amount > goal.saved) error = `В копилке только ${formatMoney(goal.saved)}.`;
  if (!error && sign > 0 && goal.saved + amount > GOAL_MAX_AMOUNT) error = `В копилке не больше ${formatMoney(GOAL_MAX_AMOUNT)}.`;
  setGoalError(goalUi.moneyField, goalUi.moneyError, error);
  if (error) return;

  goal.saved += sign * amount;
  goalUi.moneyInput.value = "";
  saveGoal();
  renderGoal();
}

function openGoalEdit() {
  goalEditing = true;
  goalResetArmed = false;
  goalUi.nameInput.value = goal.name;
  goalUi.targetInput.value = String(goal.target);
  clearGoalErrors();
  renderGoal();
  goalUi.nameInput.focus();
}

function closeGoalEdit() {
  goalEditing = false;
  goalResetArmed = false;
  clearGoalErrors();
  renderGoal();
}

// Сброс в два шага: сначала просим подтвердить, потом удаляем цель
function resetGoal() {
  if (!goalResetArmed) {
    goalResetArmed = true;
    renderGoal();
    return;
  }
  goal = null;
  goalEditing = false;
  goalResetArmed = false;
  goalUi.nameInput.value = "";
  goalUi.targetInput.value = "";
  clearGoalErrors();
  saveGoal();
  renderGoal();
}

function renderGoal() {
  const showForm = !goal || goalEditing;
  const done = Boolean(goal) && goal.saved >= goal.target;

  goalUi.form.hidden = !showForm;
  goalUi.view.hidden = showForm;
  goalUi.editBtn.hidden = showForm;
  goalUi.intro.hidden = Boolean(goal);
  goalUi.submitBtn.textContent = goal ? "Сохранить" : "Создать цель";
  goalUi.cancelBtn.hidden = !goal;
  goalUi.resetBtn.hidden = !goal;
  goalUi.resetBtn.classList.toggle("goal__reset--armed", goalResetArmed);
  goalUi.resetText.textContent = goalResetArmed ? "Точно сбросить? Нажмите ещё раз" : "Сбросить цель";
  goalUi.section.classList.toggle("goal--done", done);
  if (!goal) return;

  // floor: 99,6% не должно выглядеть как 100%
  const percent = Math.min(Math.floor((goal.saved / goal.target) * 100), 100);
  goalUi.name.textContent = goal.name;
  goalUi.saved.textContent = formatMoney(goal.saved);
  goalUi.target.textContent = `из ${formatMoney(goal.target)}`;
  goalUi.percent.textContent = `${percent}%`;
  goalUi.progress.setAttribute("aria-valuenow", String(percent));
  goalUi.progressBar.style.setProperty("--value", String(percent));
  goalUi.rest.textContent = done ? "Цель достигнута! 🎉" : `Осталось ${formatMoney(goal.target - goal.saved)}`;
}

goalUi.form.addEventListener("submit", submitGoalForm);
goalUi.moneyForm.addEventListener("submit", (event) => {
  event.preventDefault();
  changeGoalSaved(1);
});
goalUi.takeBtn.addEventListener("click", () => changeGoalSaved(-1));
goalUi.editBtn.addEventListener("click", openGoalEdit);
goalUi.cancelBtn.addEventListener("click", closeGoalEdit);
goalUi.resetBtn.addEventListener("click", resetGoal);

loadGoal(); // renderGoal вызовется из renderAll при запуске
// ===== [/FEATURE:goal] =====

document.querySelectorAll(".select-wrap select").forEach(enhanceSelect);
document.querySelectorAll('input[type="date"]').forEach(enhanceDateInput);

operations = loadOperations();
loadPreferences();
loadCardBalances();
setTheme(getSavedTheme());
ui.monthFilter.value = currentMonth();
setupMonthSwitch();
updateCategoryOptions();
fillCategoryLimitOptions();
ui.dateInput.value = todayLocal();
checkElements();
renderAll();
updateActiveNav();
