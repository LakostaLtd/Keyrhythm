"use strict";

// ---------- Элементы интерфейса ----------
const exerciseText = document.getElementById("exerciseText");
const exerciseSelect = document.getElementById("exerciseSelect");
const textLevel = document.getElementById("textLevel");
const startButton = document.getElementById("startButton");
const resetButton = document.getElementById("resetButton");
const caseSensitive = document.getElementById("caseSensitive");

const decreaseFontSize = document.getElementById("decreaseFontSize");
const increaseFontSize = document.getElementById("increaseFontSize");
const fontSizeValue = document.getElementById("fontSizeValue");

const livePanel = document.getElementById("livePanel");
const liveSpeed = document.getElementById("liveSpeed");
const liveAccuracy = document.getElementById("liveAccuracy");
const liveTime = document.getElementById("liveTime");
const liveErrors = document.getElementById("liveErrors");
const liveRecordBadge = document.getElementById("liveRecordBadge");

const addTextButton = document.getElementById("addTextButton");
const deleteTextButton = document.getElementById("deleteTextButton");
const textFileInput = document.getElementById("textFileInput");
const libraryMessage = document.getElementById("libraryMessage");

const historyButton = document.getElementById("historyButton");
const historyDialog = document.getElementById("historyDialog");
const closeHistoryButton = document.getElementById("closeHistoryButton");
const closeHistoryFooterButton = document.getElementById("closeHistoryFooterButton");
const clearHistoryButton = document.getElementById("clearHistoryButton");
const historyList = document.getElementById("historyList");
const historyEmpty = document.getElementById("historyEmpty");

const chartButton = document.getElementById("chartButton");
const chartDialog = document.getElementById("chartDialog");
const closeChartButton = document.getElementById("closeChartButton");
const closeChartFooterButton = document.getElementById("closeChartFooterButton");
const chartSvg = document.getElementById("chartSvg");
const chartEmpty = document.getElementById("chartEmpty");
const chartTooltip = document.getElementById("chartTooltip");
const chartWrap = document.getElementById("chartWrap");
const chartPeriods = document.querySelectorAll(".chart-period");

const historyFilter = document.getElementById("historyFilter");

// ---------- Константы ----------
const initialMessage = "Выберите упражнение и нажмите «Начать».";
const MIN_FONT_SIZE = 14;
const MAX_FONT_SIZE = 32;
const FONT_STEP = 2;
const DEFAULT_FONT_SIZE = 17;
const MAX_TEXT_LENGTH = 20000;
const STORAGE_KEY = "keyrhythm.customTexts.v1";
const RESULTS_STORAGE_KEY = "keyrhythm.results.v1";
const MAX_HISTORY_ITEMS = 500;
const SVG_NS = "http://www.w3.org/2000/svg";
const KEY_DEBOUNCE_MS = 45;

let fontSize = DEFAULT_FONT_SIZE;

// ---------- Встроенная библиотека ----------
const exercises = {
    morning: {
        title: "Спокойное утро",
        level: "Начальный уровень",
        text: "Каждое утро начинается с новых возможностей. Не нужно торопиться, важно сохранять спокойствие и постепенно двигаться к своей цели. Регулярная практика помогает развивать навыки и добиваться хороших результатов."
    },
    walk: {
        title: "Прогулка",
        level: "Начальный уровень",
        text: "После дождя улицы становятся чистыми и свежими. Ветер тихо шелестит листвой, а в лужах отражается небо. Небольшая прогулка помогает отвлечься от дел и привести мысли в порядок."
    },
    practice: {
        title: "Сила привычки",
        level: "Средний уровень",
        text: "Большие изменения редко происходят за один день. Чаще всего результат складывается из небольших действий, которые мы повторяем регулярно. Полезная привычка постепенно становится естественной частью повседневной жизни."
    },
    city: {
        title: "Жизнь города",
        level: "Средний уровень",
        text: "Город просыпается задолго до полудня. Открываются магазины, на остановках собираются пассажиры, а по дорогам движется нескончаемый поток машин. Среди этого шума каждый человек следует собственному маршруту и решает свои задачи."
    },
    technology: {
        title: "Мир технологий",
        level: "Продвинутый уровень",
        text: "Современные технологии меняют способы работы, общения и получения знаний. Однако удобные инструменты не заменяют самостоятельное мышление, они лишь расширяют возможности человека, который умеет правильно ставить задачи и оценивать результат."
    },
    attention: {
        title: "Внимание к деталям",
        level: "Продвинутый уровень",
        text: "Точность формируется не только благодаря скорости, но и за счёт внимательного отношения к деталям. Если действовать последовательно, замечать повторяющиеся ошибки и спокойно исправлять их, качество работы постепенно повышается."
    }
};

// ---------- Пользовательские тексты ----------
function loadCustomExercises() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (!saved) return [];

        const parsed = JSON.parse(saved);
        if (!Array.isArray(parsed)) return [];

        return parsed.filter(function (item) {
            return item &&
                typeof item.id === "string" &&
                typeof item.title === "string" &&
                typeof item.text === "string" &&
                item.title.trim() &&
                item.text.trim() &&
                item.text.length <= MAX_TEXT_LENGTH;
        }).map(function (item) {
            return {
                id: item.id,
                title: item.title.trim(),
                level: "Собственный текст",
                text: item.text
            };
        });
    } catch (error) {
        console.warn("Не удалось загрузить собственные тексты:", error);
        return [];
    }
}

function persistCustomExercises(items) {
    const serializable = items.map(function (item) {
        return { id: item.id, title: item.title, text: item.text };
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
}

function saveCustomExercises(items) {
    try {
        persistCustomExercises(items);
        return true;
    } catch (error) {
        console.error("Не удалось сохранить библиотеку:", error);
        showLibraryMessage(
            "Не удалось сохранить тексты в браузере. Проверьте настройки хранения данных.",
            true
        );
        return false;
    }
}

let customExercises = loadCustomExercises();
let selectedExercise = exercises[exerciseSelect.value];

// ---------- История результатов ----------
function loadResults() {
    try {
        const saved = localStorage.getItem(RESULTS_STORAGE_KEY);
        if (!saved) return [];

        const parsed = JSON.parse(saved);
        if (!Array.isArray(parsed)) return [];

        return parsed.filter(function (item) {
            return item &&
                typeof item.exerciseId === "string" &&
                typeof item.exerciseTitle === "string" &&
                typeof item.speed === "number" &&
                typeof item.accuracy === "number" &&
                typeof item.duration === "number" &&
                typeof item.errors === "number" &&
                typeof item.date === "string" &&
                !Number.isNaN(Date.parse(item.date));
        });
    } catch (error) {
        console.warn("Не удалось загрузить историю результатов:", error);
        return [];
    }
}

function saveResults(items) {
    try {
        localStorage.setItem(RESULTS_STORAGE_KEY, JSON.stringify(items));
        return true;
    } catch (error) {
        console.error("Не удалось сохранить историю результатов:", error);
        return false;
    }
}

let trainingResults = loadResults();

// ---------- Состояние тренировки ----------
let currentPosition = 0;
let totalErrors = 0;
let characterStates = [];
let trainingActive = false;
let trainingStartTime = null;
let trainingDuration = 0;
let liveTimerId = null;
let currentRunIsRecord = false;
let lastKeyTime = 0;
let lastKeyCode = "";

// ---------- Состояние графика и фильтров ----------
let chartPeriod = "10days";
let historyFilterValue = "all";

// ---------- Утилиты ----------
function getSelectedExercise() {
    return exercises[exerciseSelect.value] ||
        customExercises.find(function (item) { return item.id === exerciseSelect.value; }) ||
        exercises.morning;
}

function getExerciseText() {
    return selectedExercise.text;
}

function showLibraryMessage(message, isError) {
    if (isError === undefined) isError = false;
    libraryMessage.textContent = message;
    libraryMessage.classList.toggle("is-error", isError);
}

function formatDuration(milliseconds) {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
}

function formatDate(isoString) {
    const date = new Date(isoString);
    return date.toLocaleDateString("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        year: "2-digit"
    });
}

// ---------- Список упражнений ----------
function renderExerciseOptions() {
    const oldCustom = document.getElementById("customExercisesGroup");
    if (oldCustom) oldCustom.remove();

    if (customExercises.length === 0) return;

    const group = document.createElement("optgroup");
    group.id = "customExercisesGroup";
    group.label = "Мои тексты (браузер)";

    for (const item of customExercises) {
        const option = document.createElement("option");
        option.value = item.id;
        option.textContent = item.title;
        group.appendChild(option);
    }

    exerciseSelect.appendChild(group);
}

function renderHistoryFilterOptions() {
    const current = historyFilter.value;
    historyFilter.replaceChildren();

    const allOption = document.createElement("option");
    allOption.value = "all";
    allOption.textContent = "Все упражнения";
    historyFilter.appendChild(allOption);

    for (const id of Object.keys(exercises)) {
        const ex = exercises[id];
        const opt = document.createElement("option");
        opt.value = id;
        opt.textContent = ex.title;
        historyFilter.appendChild(opt);
    }

    if (customExercises.length > 0) {
        const group = document.createElement("optgroup");
        group.label = "Мои тексты (браузер)";
        for (const item of customExercises) {
            const opt = document.createElement("option");
            opt.value = item.id;
            opt.textContent = item.title;
            group.appendChild(opt);
        }
        historyFilter.appendChild(group);
    }

    const exists = Array.from(historyFilter.options).some(function (o) {
        return o.value === current;
    });
    historyFilter.value = exists ? current : "all";
    historyFilterValue = historyFilter.value;
}

function updateLibraryControls() {
    const isCustom = customExercises.some(function (item) {
        return item.id === exerciseSelect.value;
    });
    deleteTextButton.hidden = !isCustom;
    deleteTextButton.disabled = trainingActive;
    addTextButton.disabled = trainingActive;
    exerciseSelect.disabled = trainingActive;
}

// ---------- Размер текста ----------
function updateFontSize() {
    exerciseText.style.fontSize = fontSize + "px";
    fontSizeValue.textContent = fontSize + " px";

    decreaseFontSize.disabled = fontSize <= MIN_FONT_SIZE;
    increaseFontSize.disabled = fontSize >= MAX_FONT_SIZE;
}

function changeFontSize(direction) {
    fontSize += direction * FONT_STEP;
    fontSize = Math.max(MIN_FONT_SIZE, Math.min(MAX_FONT_SIZE, fontSize));
    updateFontSize();
    if (trainingActive) exerciseText.focus();
}

decreaseFontSize.addEventListener("click", function () { changeFontSize(-1); });
increaseFontSize.addEventListener("click", function () { changeFontSize(1); });

// ---------- Символы ----------
function normalizeCharacter(character) {
    const base = caseSensitive.checked ? character : character.toLowerCase();
    return base === "ё" ? "е" : base;
}

function renderExercise() {
    const text = getExerciseText();
    exerciseText.replaceChildren();

    for (let i = 0; i < text.length; i++) {
        const span = document.createElement("span");
        span.classList.add("char");
        span.textContent = text[i];

        const state = characterStates[i];
        if (state === "correct") span.classList.add("correct");
        if (state === "error") span.classList.add("error");
        if (state === "corrected") span.classList.add("corrected");
        if (i === currentPosition && trainingActive) span.classList.add("current");

        exerciseText.appendChild(span);
    }

    const currentCharacter = exerciseText.querySelector(".current");
    if (currentCharacter) {
        currentCharacter.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
}

// ---------- Live-метрики ----------
function computeMetrics() {
    const elapsed = trainingStartTime === null
        ? 0
        : (trainingActive ? performance.now() - trainingStartTime : trainingDuration);

    const elapsedMinutes = elapsed / 60000;
    const typed = currentPosition;

    const speed = elapsedMinutes > 0 && typed > 0
        ? Math.round(typed / elapsedMinutes)
        : 0;

    const attempts = typed + totalErrors;
    const accuracy = attempts > 0 ? (typed / attempts) * 100 : 100;

    return {
        speed: speed,
        accuracy: accuracy,
        elapsed: elapsed,
        errors: totalErrors,
        typed: typed,
        total: getExerciseText().length
    };
}

function getBestMetricsForCurrentExercise() {
    const id = exerciseSelect.value;
    const filtered = trainingResults.filter(function (item) {
        return item.exerciseId === id;
    });
    if (filtered.length === 0) return null;

    return filtered.reduce(function (best, item) {
        if (item.speed > best.speed) return item;
        if (item.speed === best.speed && item.accuracy > best.accuracy) return item;
        return best;
    });
}

function updateLiveMetrics() {
    const m = computeMetrics();

    liveSpeed.textContent = m.speed;
    liveAccuracy.textContent = (m.typed + m.errors) > 0
        ? m.accuracy.toFixed(1) + "%"
        : "—";
    liveTime.textContent = formatDuration(m.elapsed);
    liveErrors.textContent = m.errors;

    liveSpeed.classList.remove("is-record");
    liveAccuracy.classList.remove("is-record");
    liveRecordBadge.hidden = true;
    livePanel.classList.remove("is-record");
}

function renderFinalMetrics(m) {
    liveSpeed.textContent = m.speed;
    liveAccuracy.textContent = (m.typed + m.errors) > 0
        ? m.accuracy.toFixed(1) + "%"
        : "—";
    liveTime.textContent = formatDuration(m.elapsed);
    liveErrors.textContent = m.errors;

    const isRecord = currentRunIsRecord;
    liveSpeed.classList.toggle("is-record", isRecord);
    liveAccuracy.classList.toggle("is-record", isRecord);
    liveRecordBadge.hidden = !isRecord;
    livePanel.classList.toggle("is-record", isRecord);
}

function startLiveTimer() {
    stopLiveTimer();
    liveTimerId = setInterval(function () {
        if (!trainingActive || trainingStartTime === null) return;
        updateLiveMetrics();
    }, 200);
}

function stopLiveTimer() {
    if (liveTimerId !== null) {
        clearInterval(liveTimerId);
        liveTimerId = null;
    }
}

// ---------- История: запись и рендер ----------
function recordResult(result) {
    trainingResults = [result].concat(trainingResults).slice(0, MAX_HISTORY_ITEMS);
    saveResults(trainingResults);
}

function renderHistory() {
    historyList.replaceChildren();

    const filtered = historyFilterValue === "all"
        ? trainingResults
        : trainingResults.filter(function (item) {
            return item.exerciseId === historyFilterValue;
        });

    if (filtered.length === 0) {
        historyEmpty.textContent = historyFilterValue === "all"
            ? "Пока нет завершённых тренировок. Начните первую — и она появится здесь."
            : "По этому упражнению ещё нет тренировок.";
        historyEmpty.hidden = false;
        historyList.hidden = true;
        return;
    }

    historyEmpty.hidden = true;
    historyList.hidden = false;

    for (const item of filtered.slice(0, 10)) {
        const li = document.createElement("li");
        li.className = "history-item";

        const title = document.createElement("span");
        title.className = "history-title";
        title.textContent = item.exerciseTitle;

        const speed = document.createElement("span");
        speed.className = "history-metric history-metric--accent";
        speed.textContent = item.speed + " симв./мин";

        const accuracy = document.createElement("span");
        accuracy.className = "history-metric";
        accuracy.textContent = item.accuracy.toFixed(1) + "%";

        const date = document.createElement("span");
        date.className = "history-metric";
        date.textContent = formatDate(item.date);

        li.append(title, speed, accuracy, date);
        historyList.appendChild(li);
    }
}

historyFilter.addEventListener("change", function () {
    historyFilterValue = historyFilter.value;
    renderHistory();
});

function clearHistory() {
    if (trainingResults.length === 0) return;
    if (!window.confirm("Очистить всю историю тренировок?")) return;

    trainingResults = [];
    saveResults(trainingResults);
    renderHistory();
}

// ---------- Смена упражнения ----------
function selectExercise() {
    selectedExercise = getSelectedExercise();
    textLevel.textContent = selectedExercise.level;
    resetTraining({ silent: true });
    renderExercise();
    updateLibraryControls();
    updateLiveMetrics();
}

// ---------- Импорт TXT ----------
async function importTextFiles(files) {
    const imported = [];
    const errors = [];

    for (const file of files) {
        if (!file.name.toLowerCase().endsWith(".txt") && file.type !== "text/plain") {
            errors.push(file.name + ": это не TXT-файл");
            continue;
        }

        if (file.size > 1024 * 1024) {
            errors.push(file.name + ": файл больше 1 МБ");
            continue;
        }

        try {
            let text = (await file.text()).replace(/^\uFEFF/, "");
            text = text.replace(/\r\n?/g, "\n").trim();

            if (!text) {
                errors.push(file.name + ": файл пустой");
                continue;
            }

            if (text.length > MAX_TEXT_LENGTH) {
                errors.push(file.name + ": текст длиннее " + MAX_TEXT_LENGTH + " символов");
                continue;
            }

            const title = file.name.replace(/\.txt$/i, "").trim() || "Мой текст";
            const id = "custom-" + Date.now() + "-" + Math.random().toString(16).slice(2, 8);

            imported.push({ id: id, title: title, level: "Собственный текст", text: text });
        } catch (error) {
            errors.push(file.name + ": не удалось прочитать файл");
        }
    }

    if (imported.length > 0) {
        const updated = customExercises.concat(imported);
        if (saveCustomExercises(updated)) {
            customExercises = updated;
            renderExerciseOptions();
            renderHistoryFilterOptions();
            exerciseSelect.value = imported[0].id;
            selectExercise();

            const addedNote = imported.length > 1
                ? "Добавлено текстов: " + imported.length + ". Выбран первый из них."
                : "Текст добавлен и сохранён в этом браузере.";
            showLibraryMessage(addedNote);
        }
    }

    if (errors.length > 0) {
        showLibraryMessage(errors.join(". "), true);
    }

    textFileInput.value = "";
}

function deleteSelectedCustomExercise() {
    const item = customExercises.find(function (entry) {
        return entry.id === exerciseSelect.value;
    });
    if (!item) return;

    if (!window.confirm("Удалить текст «" + item.title + "» из библиотеки?")) return;

    const updated = customExercises.filter(function (entry) {
        return entry.id !== item.id;
    });
    if (!saveCustomExercises(updated)) return;

    customExercises = updated;
    renderExerciseOptions();
    renderHistoryFilterOptions();
    exerciseSelect.value = "morning";
    selectExercise();
    showLibraryMessage("Текст «" + item.title + "» удалён из библиотеки.");
}

// ---------- Тренировка ----------
function startTraining() {
    if (historyDialog.open) historyDialog.close();
    if (chartDialog.open) chartDialog.close();

    currentPosition = 0;
    totalErrors = 0;
    characterStates = Array(getExerciseText().length).fill("pending");

    trainingStartTime = null;
    trainingDuration = 0;
    trainingActive = true;
    currentRunIsRecord = false;
    lastKeyTime = 0;
    lastKeyCode = "";

    exerciseText.classList.add("is-typing");

    startButton.disabled = true;
    startButton.textContent = "Печать...";

    updateLibraryControls();
    renderExercise();
    updateLiveMetrics();
    startLiveTimer();

    exerciseText.focus();
}

function handleKeyPress(event) {
    if (!trainingActive) return;
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.isComposing) return;
    if (event.repeat) return;

    const now = performance.now();
    if (event.code === lastKeyCode && now - lastKeyTime < KEY_DEBOUNCE_MS) {
        return;
    }
    lastKeyCode = event.code;
    lastKeyTime = now;

    const target = event.target;
    if (target instanceof Element && target.closest("button, input, select, textarea")) return;

    if (event.key === "Backspace" || event.key === "Delete") {
        event.preventDefault();
        return;
    }

    let pressedCharacter = event.key;
    if (pressedCharacter === "Enter") pressedCharacter = "\n";
    if (pressedCharacter.length !== 1) return;

    event.preventDefault();

    const text = getExerciseText();
    if (currentPosition >= text.length) return;

    if (trainingStartTime === null) trainingStartTime = performance.now();

    const expectedCharacter = text[currentPosition];
    const actual = normalizeCharacter(pressedCharacter);
    const expected = normalizeCharacter(expectedCharacter);

    if (actual === expected) {
        characterStates[currentPosition] =
            characterStates[currentPosition] === "error" ? "corrected" : "correct";
        currentPosition++;

        if (currentPosition === text.length) {
            finishTraining();
            return;
        }
    } else {
        characterStates[currentPosition] = "error";
        totalErrors++;
    }

    renderExercise();
    updateLiveMetrics();
}

function finishTraining() {
    trainingDuration = trainingStartTime === null
        ? 0
        : performance.now() - trainingStartTime;

    trainingActive = false;
    stopLiveTimer();

    startButton.disabled = false;
    startButton.textContent = "Повторить";

    const m = computeMetrics();

    const best = getBestMetricsForCurrentExercise();
    if (m.typed > 0) {
        if (best === null) {
            currentRunIsRecord = true;
        } else {
            currentRunIsRecord =
                m.speed > best.speed ||
                (m.speed === best.speed && m.accuracy > best.accuracy) ||
                m.accuracy > best.accuracy;
        }
    } else {
        currentRunIsRecord = false;
    }

    recordResult({
        exerciseId: exerciseSelect.value,
        exerciseTitle: selectedExercise.title,
        speed: m.speed,
        accuracy: m.accuracy,
        duration: m.elapsed,
        errors: m.errors,
        date: new Date().toISOString()
    });

    renderFinalMetrics(m);
    updateLibraryControls();
    renderExercise();
}

function resetTraining(options) {
    if (options === undefined) options = {};
    const silent = options.silent === true;

    trainingActive = false;
    stopLiveTimer();

    currentPosition = 0;
    totalErrors = 0;
    characterStates = [];
    trainingStartTime = null;
    trainingDuration = 0;
    currentRunIsRecord = false;
    lastKeyTime = 0;
    lastKeyCode = "";

    exerciseText.classList.remove("is-typing");

    startButton.disabled = false;
    startButton.textContent = "Начать";

    updateLiveMetrics();
    updateFontSize();
    updateLibraryControls();

    if (silent) return;
    exerciseText.textContent = initialMessage;
}

// ---------- Модалка истории ----------
function openHistoryDialog() {
    if (trainingActive) return;
    if (chartDialog.open) chartDialog.close();
    renderHistoryFilterOptions();
    renderHistory();
    historyDialog.showModal();
}

function closeHistoryDialog() {
    historyDialog.close();
}

// ---------- График ----------
function startOfDay(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
}

function getPeriodStart(period, now) {
    if (now === undefined) now = new Date();
    const start = startOfDay(now);
    switch (period) {
        case "day":
            return start;
        case "10days":
            return new Date(start.getTime() - 9 * 86400000);
        case "month":
            return new Date(start.getTime() - 29 * 86400000);
        case "year":
            return new Date(start.getTime() - 364 * 86400000);
        default:
            return new Date(start.getTime() - 9 * 86400000);
    }
}

function aggregateByDay(items) {
    const buckets = new Map();

    for (const item of items) {
        const dayKey = startOfDay(new Date(item.date)).getTime();
        if (!buckets.has(dayKey)) {
            buckets.set(dayKey, { speed: 0, accuracy: 0, count: 0 });
        }
        const bucket = buckets.get(dayKey);
        bucket.speed += item.speed;
        bucket.accuracy += item.accuracy;
        bucket.count += 1;
    }

    return Array.from(buckets.entries())
        .sort(function (a, b) { return a[0] - b[0]; })
        .map(function (entry) {
            const timestamp = entry[0];
            const bucket = entry[1];
            return {
                date: new Date(timestamp).toISOString(),
                speed: Math.round(bucket.speed / bucket.count),
                accuracy: bucket.accuracy / bucket.count,
                aggregated: true,
                count: bucket.count
            };
        });
}

function filterResultsByPeriod(period) {
    const from = getPeriodStart(period);
    return trainingResults
        .filter(function (item) { return new Date(item.date) >= from; })
        .sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
}

function svgEl(tag, attrs) {
    if (attrs === undefined) attrs = {};
    const el = document.createElementNS(SVG_NS, tag);
    for (const key of Object.keys(attrs)) {
        el.setAttribute(key, attrs[key]);
    }
    return el;
}

function renderChart() {
    chartSvg.replaceChildren();
    chartTooltip.hidden = true;

    const rawData = filterResultsByPeriod(chartPeriod);
    const useAggregation = chartPeriod === "month" || chartPeriod === "year";
    const data = useAggregation ? aggregateByDay(rawData) : rawData;

    if (data.length === 0) {
        chartSvg.hidden = true;
        chartEmpty.hidden = false;
        return;
    }

    chartSvg.hidden = false;
    chartEmpty.hidden = true;

    const W = 640;
    const H = 320;
    const M = { top: 16, right: 44, bottom: 34, left: 44 };
    const plotW = W - M.left - M.right;
    const plotH = H - M.top - M.bottom;

    const speeds = data.map(function (d) { return d.speed; });
    const accuracies = data.map(function (d) { return d.accuracy; });

    const maxSpeed = Math.max(10, Math.ceil(Math.max.apply(null, speeds) / 20) * 20);
    const minSpeed = 0;
    const maxAcc = 100;
    const minAcc = Math.max(0, Math.floor(Math.min.apply(null, accuracies) / 10) * 10 - 5);

    function xFor(i) {
        return data.length === 1
            ? M.left + plotW / 2
            : M.left + (i / (data.length - 1)) * plotW;
    }

    function ySpeed(v) {
        return M.top + plotH - ((v - minSpeed) / (maxSpeed - minSpeed)) * plotH;
    }

    function yAcc(v) {
        return M.top + plotH - ((v - minAcc) / (maxAcc - minAcc)) * plotH;
    }

    const gridSteps = 4;

    for (let i = 0; i <= gridSteps; i++) {
        const t = i / gridSteps;
        const y = M.top + plotH - t * plotH;

        chartSvg.appendChild(svgEl("line", {
            x1: M.left, x2: M.left + plotW,
            y1: y, y2: y,
            class: "chart-grid-line"
        }));

        const speedVal = Math.round(minSpeed + t * (maxSpeed - minSpeed));
        const speedLabel = svgEl("text", {
            x: M.left - 8, y: y + 3,
            "text-anchor": "end",
            class: "chart-axis-label"
        });
        speedLabel.textContent = String(speedVal);
        chartSvg.appendChild(speedLabel);

        const accVal = Math.round(minAcc + t * (maxAcc - minAcc));
        const accLabel = svgEl("text", {
            x: M.left + plotW + 8, y: y + 3,
            "text-anchor": "start",
            class: "chart-axis-label"
        });
        accLabel.textContent = accVal + "%";
        chartSvg.appendChild(accLabel);
    }

    chartSvg.appendChild(svgEl("line", {
        x1: M.left, x2: M.left,
        y1: M.top, y2: M.top + plotH,
        class: "chart-axis-line"
    }));
    chartSvg.appendChild(svgEl("line", {
        x1: M.left, x2: M.left + plotW,
        y1: M.top + plotH, y2: M.top + plotH,
        class: "chart-axis-line"
    }));

    const labelStep = Math.max(1, Math.ceil(data.length / 6));
    data.forEach(function (d, i) {
        if (i % labelStep !== 0 && i !== data.length - 1) return;
        const date = new Date(d.date);
        const label = svgEl("text", {
            x: xFor(i),
            y: H - 12,
            "text-anchor": "middle",
            class: "chart-axis-label"
        });
        label.textContent = date.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit" });
        chartSvg.appendChild(label);
    });

    const speedPath = data.map(function (d, i) {
        return (i === 0 ? "M" : "L") + " " + xFor(i) + " " + ySpeed(d.speed);
    }).join(" ");

    const accPath = data.map(function (d, i) {
        return (i === 0 ? "M" : "L") + " " + xFor(i) + " " + yAcc(d.accuracy);
    }).join(" ");

    chartSvg.appendChild(svgEl("path", { d: speedPath, class: "chart-path chart-path--speed" }));
    chartSvg.appendChild(svgEl("path", { d: accPath, class: "chart-path chart-path--accuracy" }));

    data.forEach(function (d, i) {
        const cx = xFor(i);

        const speedPoint = svgEl("circle", {
            cx: cx, cy: ySpeed(d.speed), r: 4,
            class: "chart-point chart-point--speed"
        });
        const accPoint = svgEl("circle", {
            cx: cx, cy: yAcc(d.accuracy), r: 4,
            class: "chart-point chart-point--accuracy"
        });

        function attach(point) {
            point.addEventListener("pointerenter", function () {
                showChartTooltip(d, cx, Math.min(ySpeed(d.speed), yAcc(d.accuracy)), point);
            });
            point.addEventListener("pointerleave", function () {
                hideChartTooltip(point);
            });
        }

        attach(speedPoint);
        attach(accPoint);

        chartSvg.appendChild(speedPoint);
        chartSvg.appendChild(accPoint);
    });
}

function showChartTooltip(d, cx, cy, point) {
    const date = new Date(d.date);

    const dateText = d.aggregated
        ? date.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", year: "2-digit" })
        : date.toLocaleString("ru-RU", {
            day: "2-digit",
            month: "2-digit",
            year: "2-digit",
            hour: "2-digit",
            minute: "2-digit"
        });

    const aggregateNote = d.aggregated
        ? '<div class="chart-tooltip-note">Среднее за день · ' + d.count + " " + pluralizeRuns(d.count) + "</div>"
        : "";

    chartTooltip.innerHTML =
        '<div class="chart-tooltip-date">' + dateText + "</div>" +
        aggregateNote +
        '<div class="chart-tooltip-row">' +
            '<span class="chart-tooltip-label">Скорость</span>' +
            '<span class="chart-tooltip-value chart-tooltip-value--speed">' + d.speed + " симв./мин</span>" +
        "</div>" +
        '<div class="chart-tooltip-row">' +
            '<span class="chart-tooltip-label">Точность</span>' +
            '<span class="chart-tooltip-value chart-tooltip-value--accuracy">' + d.accuracy.toFixed(1) + "%</span>" +
        "</div>";

    const svgRect = chartSvg.getBoundingClientRect();
    const wrapRect = chartWrap.getBoundingClientRect();

    const px = (cx / 640) * svgRect.width + (svgRect.left - wrapRect.left);
    const py = (cy / 320) * svgRect.height + (svgRect.top - wrapRect.top);

    chartTooltip.style.left = px + "px";
    chartTooltip.style.top = py + "px";
    chartTooltip.hidden = false;

    point.classList.add("is-active");
}

function pluralizeRuns(n) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return "тренировка";
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return "тренировки";
    return "тренировок";
}

function hideChartTooltip(point) {
    chartTooltip.hidden = true;
    point.classList.remove("is-active");
}

function setChartPeriod(period) {
    chartPeriod = period;
    chartPeriods.forEach(function (btn) {
        btn.setAttribute("aria-selected", String(btn.dataset.period === period));
    });
    renderChart();
}

chartPeriods.forEach(function (btn) {
    btn.addEventListener("click", function () {
        setChartPeriod(btn.dataset.period);
    });
});

function openChartDialog() {
    if (trainingActive) return;
    if (historyDialog.open) historyDialog.close();
    renderChart();
    chartDialog.showModal();
}

function closeChartDialog() {
    chartDialog.close();
    chartTooltip.hidden = true;
}

chartButton.addEventListener("click", openChartDialog);
closeChartButton.addEventListener("click", closeChartDialog);
closeChartFooterButton.addEventListener("click", closeChartDialog);

chartDialog.addEventListener("click", function (event) {
    if (event.target === chartDialog) closeChartDialog();
});

// ---------- Обработчики ----------
exerciseSelect.addEventListener("change", selectExercise);
startButton.addEventListener("click", startTraining);
resetButton.addEventListener("click", function () { resetTraining(); });
addTextButton.addEventListener("click", function () { textFileInput.click(); });
textFileInput.addEventListener("change", function () {
    if (textFileInput.files.length > 0) {
        importTextFiles(Array.from(textFileInput.files));
    }
});
deleteTextButton.addEventListener("click", deleteSelectedCustomExercise);
document.addEventListener("keydown", handleKeyPress);

historyButton.addEventListener("click", openHistoryDialog);
closeHistoryButton.addEventListener("click", closeHistoryDialog);
closeHistoryFooterButton.addEventListener("click", closeHistoryDialog);
clearHistoryButton.addEventListener("click", clearHistory);

historyDialog.addEventListener("click", function (event) {
    if (event.target === historyDialog) closeHistoryDialog();
});

// ---------- Инициализация ----------
renderExerciseOptions();
selectedExercise = getSelectedExercise();
textLevel.textContent = selectedExercise.level;
exerciseText.textContent = selectedExercise.text;
updateFontSize();
updateLibraryControls();
updateLiveMetrics();
setChartPeriod("10days");

console.log("Keyrhythm initialized");