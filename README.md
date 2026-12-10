# Student Budget

![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![No dependencies](https://img.shields.io/badge/dependencies-0-success)

A budgeting app for students. It tracks income and expenses across two bank cards (Kaspi and Halyk), enforces monthly and per-category limits, and shows where the money goes. A built-in AI assistant (Groq) answers questions about your spending. The interface is in Russian.

## Features

- **Two cards:** each operation belongs to Kaspi or Halyk. You can enter the current card balance and the app back-calculates the starting amount.
- **Limits:** one monthly limit plus per-category limits, with progress bars and overspend warnings.
- **Insights:** an end-of-month forecast at the current pace, the day the limit runs out, and change per category vs. last month.
- **Charts without libraries:** a category donut (CSS `conic-gradient`) and a daily spending bar chart.
- **Savings goal,** undo after delete, search and filters, dark theme, and month picker.
- **Import/export:** CSV export that's safe for Excel (keeps Cyrillic, escapes formulas) and JSON import/export with validation.
- **AI assistant:** the server sends Groq only aggregates (totals, categories, forecast) and never operation comments. The API key stays on the server.
- **Safe rendering:** output uses `textContent` and `createElement`, never `innerHTML` with user data.

## Run

Most features work by opening `index.html` directly. Data is stored in `localStorage`.

For the AI assistant (Python 3.7+, no packages needed):

```bash
echo "GROQ_API_KEY=your-key" > .env
python3 server.py          # http://127.0.0.1:8767
```

Click **«Загрузить демо-операции»** ("Load demo operations") on the empty list to see sample data.

---

## На русском

## Бюджет студента

Приложение для учёта доходов и расходов студента. Показывает, сколько денег на картах Kaspi и Halyk, следит за общим лимитом и лимитами по категориям, а также помогает понять, куда уходят деньги в выбранном месяце.

### Запуск

Основные функции бюджета можно открыть двойным щелчком по `index.html`. Для ИИ-помощника нужен локальный сервер и Python 3.7+:

1. Убедитесь, что в `.env` задан `GROQ_API_KEY`. Не добавляйте этот файл в Git.
2. В папке проекта выполните `python3 server.py`.
3. Откройте `http://127.0.0.1:8767`.

Сторонние Python-пакеты не нужны. Сервер доступен только на этом компьютере, а операции по-прежнему сохраняются в `localStorage` браузера.

Чтобы посмотреть пример, нажмите **«Загрузить демо-операции»** в пустом списке. Пример добавляется только по нажатию: при первом запуске список пустой.

### Требования

| Код | Где реализовано |
|---|---|
| Б1 | `index.html`: форма; `script.js`: `submitOperation`, `todayLocal` |
| Б2 | `script.js`: `CATEGORIES`, `updateCategoryOptions` |
| Б3 | `script.js`: `validateAmount`; сообщение выводится под полем суммы |
| Б4 | `script.js`: `renderList`; безопасный вывод через `textContent` и `createElement` |
| Б5 | `script.js`: `calcTotals`, `renderTotals`; после добавления, изменения и удаления вызывается `renderAll` |
| Б6 | `script.js`: `deleteOperation`; кнопка удаления в строке операции |
| Б7 | `script.js`: `formatMoney`, `formatOperationAmount` |
| Б8 | `script.js`: `loadOperations`, `saveOperations`; ключ `budget_ibrayev` |
| О1 | `script.js`: `calcCategoryTotals`, `renderCategories` |
| О2 | `script.js`: `renderCategories`; CSS `conic-gradient` и легенда |
| О3 | `script.js`: `getFilteredOperations`, `setupMonthSwitch`; при запуске выбран текущий месяц |
| О4 | `script.js`: `beginEdit`, `updateOperation` |
| О5 | `script.js`: `renderLimit`, `saveLimit`; ключ `limit_ibrayev` |
| О6 | `index.html` и `script.js`: пустые состояния списка и диаграммы |
| Д6 | `script.js`: `setTheme`; ключ `theme_ibrayev` |

### Ключи `localStorage`

| Ключ | Что хранит |
|---|---|
| `budget_ibrayev` | массив операций (JSON) |
| `limit_ibrayev` | общий лимит расходов на месяц |
| `catlimits_ibrayev` | лимиты по категориям, например `{ "Еда": 15000 }` |
| `cards_ibrayev` | начальные суммы на картах `{ "kaspi": 8000, "halyk": 12000 }` |
| `theme_ibrayev` | выбранная тема (`light` / `dark`) |
| `goal_ibrayev` | копилка `{ "name": "Ноутбук", "target": 300000, "saved": 45000 }` |

### Дополнительные функции

#### Карты Kaspi и Halyk
- Каждая операция привязана к карте: в форме есть переключатель Kaspi / Halyk. Доход прибавляется к выбранной карте, расход списывается с неё.
- Баланс карты = начальная сумма + доходы − расходы по этой карте за всё время. Крупная цифра «Общий счёт» — это сумма балансов двух карт.
- Под общим счётом показан «Баланс за месяц»: доходы минус расходы за выбранный месяц (требование О3).
- Сумму на карте можно ввести вручную («сейчас на Kaspi 30 000 ₸»). Приложение подберёт начальную сумму так, чтобы с учётом операций получилось ровно это число.
- Функции: `calcCardBalances`, `setCardBalance`, `getSelectedCard`, `loadCardBalances`, `saveCardBalances`.

#### Лимиты по категориям
- Кроме общего лимита на месяц можно задать лимит для отдельной категории расходов, например 15 000 ₸ на еду или 5 000 ₸ на развлечения.
- Для каждой категории с лимитом видно, сколько потрачено, полоску прогресса и остаток. При превышении строка становится красной и показывает сумму перерасхода.
- Лимит можно изменить, выбрав категорию ещё раз, или убрать крестиком.
- Функции: `renderCategoryLimits`, `submitCategoryLimit`, `deleteCategoryLimit`.

#### Выбор месяца
- В шапке стрелки ‹ › листают месяцы, а кнопка с названием месяца открывает сетку из 12 месяцев с переключением года и кнопкой «Текущий месяц».
- Стандартное поле `type="month"` заменено, потому что в Chrome его календарь почти не виден, а в Firefox его нет совсем. Скрытое поле `month-filter` хранит значение в формате `ГГГГ-ММ`, поэтому фильтрация не изменилась.

#### Совет: прогноз и сравнение с прошлым месяцем
- Карточка «Совет» (пункт в меню слева) показывает главный совет месяца, прогноз расходов до конца месяца при текущем темпе и день, когда закончится лимит.
- Для каждой категории видно, на сколько процентов изменились расходы по сравнению с прошлым месяцем (это же требование Д4).
- Эти данные получает и ИИ-помощник, чтобы давать советы с опорой на прогноз и сравнение.
- Функции: `calcMonthForecast`, `calcCategoryChanges`, `renderInsights`, `buildAssistantSummary`.

#### Траты по дням
- Столбчатая диаграмма расходов по дням выбранного месяца (это же Д2), без библиотек. Самый затратный день выделен красным, сегодняшний обведён. Если задан лимит, пунктиром показана норма в день.
- Функции: `calcDailyExpenses`, `renderDailyChart`.

#### Копилка
- Можно задать цель (название и сумму), откладывать и снимать деньги. Видно прогресс и сколько осталось. Копилка не создаёт операций.
- Функции: `loadGoal`, `saveGoal`, `submitGoalForm`, `changeGoalSaved`, `renderGoal`.

#### Удобство
- Отмена удаления: после удаления 5 секунд можно нажать «Отменить» (`showUndoToast`, `undoDelete`).
- Анимация итогов: баланс, доходы и расходы плавно «докручиваются» до нового значения (`animateMoney`).
- Поиск по категории и комментарию и фильтр «Все / Доходы / Расходы» в списке операций. Фильтр влияет только на список, итоги и диаграммы считаются за весь месяц.
- Экспорт в CSV для Excel (это же Д1): кириллица не искажается, разделитель «;», защита от формул в ячейках (`exportOperationsCsv`, `toCsvCell`).

#### Остальное
- Выбранное допзадание: **Д6 — тёмная тема с сохранением выбора**.
- Собственные выпадающие списки и календарь (`enhanceSelect`, `enhanceDateInput`) одинаково выглядят во всех браузерах. Настоящие `<select>` и `<input type="date">` остаются в форме, приложение читает их значения.
- Импорт и экспорт операций в JSON. Импорт заменяет список операций и проверяет его формат.
- Демонстрационные данные: начальные суммы на картах, операции текущего и прошлого месяца на обеих картах, общий лимит и лимиты на еду и развлечения. Лимит на еду специально превышен, чтобы было видно предупреждение.
- ИИ-помощник Groq отвечает на вопросы по расходам и предлагает идеи экономии. В Groq передаются итоги и суммы по категориям за выбранный и прошлый месяцы, прогноз и изменения по категориям, вопрос и до шести последних сообщений чата. Комментарии к операциям не отправляются.

### Ограничения

- Данные доступны только в том браузере, где их внесли. Синхронизации между устройствами нет.
- Карт ровно две: Kaspi и Halyk. Перевода между картами нет: его можно записать как расход с одной карты и доход на другую.
- Операции, сохранённые до появления карт, считаются операциями по Kaspi.
- Балансы карт и общий счёт считаются за всё время и не зависят от выбранного месяца. От месяца зависят доходы, расходы, «Баланс за месяц», диаграмма и лимиты.
- Общий лимит и лимиты категорий одинаковы для всех месяцев; потраченное и остаток пересчитываются для выбранного месяца.
- Красное выделение блока итогов включается только при превышении общего лимита. Превышение лимита категории видно в карточке «Лимиты».
- ИИ-помощник пока не получает лимиты категорий и балансы карт.
- Помощник требует интернет и ключ Groq в `.env`. Ключ загружается только сервером и не попадает в браузер. При запуске через двойной клик чат недоступен.
- Экспорт JSON сохраняет только операции, без лимитов и начальных сумм на картах.

### Скриншоты

Скриншоты для компьютера и телефона 360 px в обеих темах пока не приложены. Их нужно добавить перед сдачей.
