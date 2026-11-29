"use strict";

// ===== Данные =====
// Все операции пользователя. При первом запуске список пуст.
let operations = [];

// ===== Элементы страницы =====
// Находим элементы один раз при загрузке и дальше пользуемся этими ссылками.
const ui = {
  // Шапка
  monthFilter: document.getElementById("month-filter"),
  themeToggle: document.getElementById("theme-toggle"),

  // Итоги
  summary: document.getElementById("summary"),
  limitBadge: document.getElementById("limit-badge"),
  totalBalance: document.getElementById("total-balance"),
  totalIncome: document.getElementById("total-income"),
  totalExpense: document.getElementById("total-expense"),

  // Лимит
  limitInput: document.getElementById("limit-input"),
  limitPercent: document.getElementById("limit-percent"),
  limitProgress: document.getElementById("limit-progress"),
  limitSpent: document.getElementById("limit-spent"),
  limitRest: document.getElementById("limit-rest"),
  limitWarning: document.getElementById("limit-warning"),
  limitWarningText: document.getElementById("limit-warning-text"),

  // Сколько можно тратить в день
  dailyText: document.getElementById("daily-text"),
  dailyHint: document.getElementById("daily-hint"),
  nextIncomeInput: document.getElementById("next-income-input"),

  // Быстрый ввод
  quickForm: document.getElementById("quick-form"),
  quickInput: document.getElementById("quick-input"),
  quickError: document.getElementById("quick-error"),

  // Форма операции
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

  // Категории и диаграмма
  chartBlock: document.getElementById("chart-block"),
  chart: document.getElementById("chart"),
  chartTotal: document.getElementById("chart-total"),
  legend: document.getElementById("legend"),
  chartEmpty: document.getElementById("chart-empty"),

  // Список операций
  opsCount: document.getElementById("ops-count"),
  opsList: document.getElementById("ops-list"),
  opsEmpty: document.getElementById("ops-empty"),

  // Экспорт и импорт
  exportBtn: document.getElementById("export-btn"),
  importBtn: document.getElementById("import-btn"),
  importFile: document.getElementById("import-file")
};

// ===== Тема оформления =====
const THEME_STORAGE_KEY = "nomad-konkurs-theme";

function setTheme(theme, save = false) {
  const nextTheme = theme === "dark" ? "dark" : "light";
  const isDark = nextTheme === "dark";

  document.documentElement.dataset.theme = nextTheme;

  if (ui.themeToggle) {
    ui.themeToggle.setAttribute("aria-pressed", String(isDark));
    ui.themeToggle.setAttribute(
      "aria-label",
      isDark ? "Включить светлую тему" : "Включить тёмную тему"
    );
  }

  if (save) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Тема останется включённой до закрытия вкладки, если хранилище недоступно.
    }
  }
}

function getSavedTheme() {
  try {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    if (savedTheme === "dark" || savedTheme === "light") return savedTheme;
  } catch {
    // Используем тему из HTML, если браузер не разрешает localStorage.
  }

  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

if (ui.themeToggle) {
  ui.themeToggle.addEventListener("click", () => {
    const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    setTheme(nextTheme, true);
  });
}

setTheme(getSavedTheme());

// Сразу показываем текущий месяц в фильтре.
if (ui.monthFilter && !ui.monthFilter.value) {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  ui.monthFilter.value = `${now.getFullYear()}-${month}`;
}

// ===== Навигация и плавающая кнопка =====
// Кнопка «+» прокручивает к форме и ставит курсор в быстрый ввод.
const fab = document.getElementById("fab");
if (fab) {
  fab.addEventListener("click", () => {
    ui.formCard.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => ui.quickInput.focus({ preventScroll: true }), 350);
  });
}

// Подсвечиваем пункт меню того раздела, который сейчас на экране:
// активен последний раздел, чей верх уже поднялся выше трети экрана.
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
  updateActiveNav();
}

// Проверяем, что каждый элемент нашёлся: опечатка в id сразу видна в консоли
function checkElements() {
  for (const name in ui) {
    if (ui[name] === null) {
      console.error("Не найден элемент на странице: " + name);
    }
  }
}

// ===== Отрисовка =====
// Счётчик операций и пустое состояние списка
function renderList() {
  ui.opsCount.textContent = "Операций: " + operations.length;
  ui.opsEmpty.hidden = operations.length > 0;
}

// Единая точка перерисовки: вызывается после любого изменения данных
function renderAll() {
  renderList();
}

// ===== Запуск =====
checkElements();
renderAll();
