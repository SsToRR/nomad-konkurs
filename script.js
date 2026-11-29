"use strict";

// Все данные хранятся в браузере. Ключи содержат фамилию автора проекта.
const STORAGE_KEYS = {
  operations: "budget_ibrayev",
  limit: "limit_ibrayev",
  theme: "theme_ibrayev",
  nextIncome: "nextincome_ibrayev"
};

const CATEGORIES = {
  income: ["Стипендия", "Подработка", "Помощь семьи", "Другое"],
  expense: ["Еда", "Транспорт", "Связь и интернет", "Учёба", "Развлечения", "Другое"]
};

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
  totalIncome: document.getElementById("total-income"),
  totalExpense: document.getElementById("total-expense"),
  limitBadge: document.getElementById("limit-badge"),
  limitInput: document.getElementById("limit-input"),
  limitPercent: document.getElementById("limit-percent"),
  limitProgress: document.getElementById("limit-progress"),
  limitProgressBar: document.querySelector("#limit-progress .progress__bar"),
  limitSpent: document.getElementById("limit-spent"),
  limitRest: document.getElementById("limit-rest"),
  limitWarning: document.getElementById("limit-warning"),
  limitWarningText: document.getElementById("limit-warning-text"),
  dailyText: document.getElementById("daily-text"),
  dailyHint: document.getElementById("daily-hint"),
  nextIncomeInput: document.getElementById("next-income-input"),
  quickForm: document.getElementById("quick-form"),
  quickInput: document.getElementById("quick-input"),
  quickError: document.getElementById("quick-error"),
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
let limitAmount = 0;
let nextIncomeDate = "";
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

  const savedDate = readStorage(STORAGE_KEYS.nextIncome);
  nextIncomeDate = isValidDate(savedDate) ? savedDate : "";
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

function renderTotals() {
  const totals = calcTotals(getFilteredOperations());
  ui.totalBalance.textContent = formatMoney(totals.balance);
  ui.totalIncome.textContent = formatMoney(totals.income);
  ui.totalExpense.textContent = formatMoney(totals.expense);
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
  const list = getFilteredOperations().sort((left, right) => right.date.localeCompare(left.date) || right.id - left.id);
  ui.opsList.replaceChildren();
  ui.opsCount.textContent = `Операций: ${list.length}`;
  ui.opsEmpty.hidden = list.length > 0;
  ui.opsEmptyTitle.textContent = operations.length ? "За выбранный месяц операций нет" : "Операций пока нет";
  ui.opsEmptyText.textContent = operations.length
    ? "Выберите другой месяц или добавьте новую операцию."
    : "Добавьте первую операцию через форму или быстрый ввод. Можно загрузить пример.";
  ui.demoDataBtn.hidden = operations.length > 0;

  list.forEach((operation) => {
    const row = document.createElement("li");
    row.className = "op";

    const icon = document.createElement("span");
    icon.className = `op__icon op__icon--${operation.type}`;
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = operation.type === "income" ? "+" : "−";

    const details = document.createElement("div");
    details.className = "op__details";

    const date = document.createElement("span");
    date.className = "op__date";
    date.textContent = formatDate(operation.date);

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

function renderDailyBudget() {
  if (document.activeElement !== ui.nextIncomeInput) ui.nextIncomeInput.value = nextIncomeDate;

  if (limitAmount <= 0) {
    ui.dailyText.textContent = "Укажите лимит, чтобы рассчитать дневной бюджет.";
    ui.dailyHint.textContent = "Расчёт использует остаток лимита за выбранный месяц.";
    return;
  }

  const targetDate = parseLocalDate(nextIncomeDate);
  if (!targetDate) {
    ui.dailyText.textContent = "Укажите дату следующего поступления";
    ui.dailyHint.textContent = "Расчёт использует остаток лимита за выбранный месяц.";
    return;
  }

  const today = parseLocalDate(todayLocal());
  const targetUtc = Date.UTC(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const daysLeft = Math.ceil((targetUtc - todayUtc) / 86400000);
  if (daysLeft <= 0) {
    ui.dailyText.textContent = "Укажите будущую дату поступления.";
    ui.dailyHint.textContent = "Дата должна быть позже сегодняшней.";
    return;
  }

  const expenses = calcTotals(getFilteredOperations()).expense;
  const remaining = Math.max(0, limitAmount - expenses);
  const perDay = remaining / daysLeft;
  ui.dailyText.textContent = `${formatMoney(perDay)} в день`;
  ui.dailyHint.textContent = `${formatMoney(remaining)} на ${daysLeft} дн. до поступления`;
}

function renderAll() {
  renderTotals();
  renderList();
  renderCategories();
  renderLimit();
  renderDailyBudget();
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
  const nextOperations = operations.filter((item) => item.id !== id);
  if (nextOperations.length === operations.length) return;

  operations = nextOperations;
  if (editingId === id) clearForm();
  const saved = saveOperations();
  renderAll();
  if (saved) setDataMessage("Операция удалена.");
}

function beginEdit(id) {
  const operation = operations.find((item) => item.id === id);
  if (!operation) return;

  editingId = id;
  ui.typeIncome.checked = operation.type === "income";
  ui.typeExpense.checked = operation.type === "expense";
  updateCategoryOptions(operation.category);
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
    note: ui.noteInput.value.trim().slice(0, 100)
  };

  if (editingId === null) addOperation(data);
  else updateOperation(editingId, data);
}

function getQuickCategory(text) {
  const value = text.toLocaleLowerCase("ru-RU");
  const incomeCategories = [
    { pattern: /стипенд/, category: "Стипендия" },
    { pattern: /подработ|зарплат|аванс/, category: "Подработка" },
    { pattern: /помощ|родител|семь/, category: "Помощь семьи" }
  ];
  const income = incomeCategories.find((item) => item.pattern.test(value));
  if (income) return { type: "income", category: income.category };

  const expenseCategories = [
    { pattern: /еда|обед|ужин|завтрак|продукт|кафе|кофе|пицц/, category: "Еда" },
    { pattern: /такси|проезд|автобус|метро|транспорт/, category: "Транспорт" },
    { pattern: /связь|интернет|телефон|мобильн/, category: "Связь и интернет" },
    { pattern: /учеб|учёб|учебник|книг|курс/, category: "Учёба" },
    { pattern: /кино|развлеч|концерт|игр|театр/, category: "Развлечения" }
  ];
  const expense = expenseCategories.find((item) => item.pattern.test(value));
  return { type: "expense", category: expense ? expense.category : "Другое" };
}

function parseQuickEntry(value) {
  const text = value.trim();
  const amountMatch = /\d+(?:[ \u00a0]\d{3})*(?:[.,]\d+)?/.exec(text);
  if (!amountMatch) return { error: "Напишите название операции и сумму, например: обед 1800." };
  if (/[-−]\s*$/.test(text.slice(0, amountMatch.index))) {
    return { error: "Сумма должна быть положительным числом." };
  }

  const amount = Number(amountMatch[0].replace(/[ \u00a0]/g, "").replace(",", "."));
  if (!Number.isFinite(amount) || amount <= 0) return { error: "Сумма должна быть больше нуля." };

  let date = todayLocal();
  const dateWord = /(?:^|[\s,])(вчера|сегодня)(?=$|[\s,])/i.exec(text);
  if (dateWord && dateWord[1].toLocaleLowerCase("ru-RU") === "вчера") {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    date = formatDateInput(yesterday);
  }

  const description = `${text.slice(0, amountMatch.index)} ${text.slice(amountMatch.index + amountMatch[0].length)}`
    .replace(/(?:^|[\s,])(вчера|сегодня)(?=$|[\s,])/gi, " ")
    .replace(/[,:;]+/g, " ")
    .trim();
  const { type, category } = getQuickCategory(description);

  return {
    operation: {
      type,
      amount,
      category,
      date,
      note: description.slice(0, 100)
    }
  };
}

function submitQuickEntry(event) {
  event.preventDefault();
  const result = parseQuickEntry(ui.quickInput.value);
  if (result.error) {
    ui.quickError.textContent = result.error;
    ui.quickInput.setAttribute("aria-invalid", "true");
    ui.quickInput.focus();
    return;
  }

  ui.quickError.textContent = "";
  ui.quickInput.removeAttribute("aria-invalid");
  ui.quickInput.value = "";
  addOperation(result.operation);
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

function saveNextIncomeDate() {
  nextIncomeDate = isValidDate(ui.nextIncomeInput.value) ? ui.nextIncomeInput.value : "";
  const saved = nextIncomeDate
    ? writeStorage(STORAGE_KEYS.nextIncome, nextIncomeDate)
    : removeStorage(STORAGE_KEYS.nextIncome);
  renderAll();
  if (!saved) setDataMessage("Не удалось сохранить дату поступления.");
  else setDataMessage("Дата следующего поступления сохранена.");
}

function getDemoDate(day, monthOffset = 0) {
  const now = new Date();
  const safeDay = monthOffset === 0 ? Math.min(day, now.getDate()) : day;
  return dateInMonthOffset(monthOffset, safeDay);
}

function addDemoData() {
  if (operations.length) return;

  const samples = [
    { type: "income", amount: 45000, category: "Стипендия", date: getDemoDate(5), note: "Месячная стипендия" },
    { type: "income", amount: 18000, category: "Подработка", date: getDemoDate(18), note: "Смена в выходной" },
    { type: "expense", amount: 4200, category: "Еда", date: getDemoDate(6), note: "Обед и продукты" },
    { type: "expense", amount: 1500, category: "Транспорт", date: getDemoDate(9), note: "Проезд" },
    { type: "expense", amount: 5800, category: "Учёба", date: getDemoDate(11), note: "Учебные материалы" },
    { type: "expense", amount: 2400, category: "Связь и интернет", date: getDemoDate(13), note: "Мобильная связь" },
    { type: "expense", amount: 3600, category: "Развлечения", date: getDemoDate(21), note: "Кино с друзьями" },
    { type: "expense", amount: 2800, category: "Еда", date: getDemoDate(25), note: "Ужин" },
    { type: "expense", amount: 3100, category: "Еда", date: getDemoDate(18, -1), note: "Покупки в прошлом месяце" }
  ];

  operations = normalizeOperations(samples.map((item, index) => ({ id: index + 1, ...item })));
  if (limitAmount === 0) {
    limitAmount = 50000;
    writeStorage(STORAGE_KEYS.limit, String(limitAmount));
  }
  if (!nextIncomeDate) {
    nextIncomeDate = dateInMonthOffset(1, 5);
    writeStorage(STORAGE_KEYS.nextIncome, nextIncomeDate);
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
    }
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

ui.monthFilter.addEventListener("input", renderAll);
ui.typeIncome.addEventListener("change", () => updateCategoryOptions());
ui.typeExpense.addEventListener("change", () => updateCategoryOptions());
ui.opForm.addEventListener("submit", submitOperation);
ui.quickForm.addEventListener("submit", submitQuickEntry);
ui.amountInput.addEventListener("input", () => {
  if (ui.amountError.textContent) setAmountError("");
});
ui.quickInput.addEventListener("input", () => {
  ui.quickError.textContent = "";
  ui.quickInput.removeAttribute("aria-invalid");
});
ui.cancelBtn.addEventListener("click", clearForm);
ui.limitInput.addEventListener("input", () => saveLimit());
ui.limitInput.addEventListener("change", () => saveLimit(true));
ui.nextIncomeInput.addEventListener("change", saveNextIncomeDate);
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
  setTimeout(() => ui.quickInput.focus({ preventScroll: true }), 350);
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

operations = loadOperations();
loadPreferences();
setTheme(getSavedTheme());
ui.monthFilter.value = currentMonth();
ui.nextIncomeInput.value = nextIncomeDate;
updateCategoryOptions();
ui.dateInput.value = todayLocal();
checkElements();
renderAll();
updateActiveNav();
