const STORAGE_KEY = "gongkao-trainer-state-v1";
const VIEW_NAMES = ["home", "practice", "mistakes", "growth"];

const quotes = [
  "你不是在和题目较劲，你是在训练自己看透题目的速度。",
  "真正的进步不是今天全对，而是今天比昨天更会复盘。",
  "考公最怕的是心态飘，不是题目难。稳住节奏，分数会来。",
  "别让会做的题靠运气做对，让每一次正确都能复述方法。",
  "每天十几分钟也能翻盘，关键是别让训练断线。"
];

const questionBank = window.QUESTION_BANK || [];

const defaultState = {
  examDate: "",
  answeredRecords: {},
  currentStreak: 0,
  favoriteIds: [],
  reflections: [],
  sessionHistory: [],
  lastPracticedDate: "",
  todayCount: 0,
  session: {
    pack: "all",
    mode: "smart",
    category: "all",
    topic: "all",
    index: 0,
    queue: [],
    answeredCount: 0,
    correctCount: 0,
    records: [],
    startedAt: 0,
    endAt: 0,
    completedAt: 0,
    finishedReason: ""
  }
};

function cloneDefaultState() {
  return JSON.parse(JSON.stringify(defaultState));
}

function createReflectionId() {
  return `reflection-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeReflection(item) {
  return {
    id: item.id || createReflectionId(),
    questionId: item.questionId ?? null,
    text: item.text || "",
    category: item.category || "",
    savedAt: item.savedAt || Date.now()
  };
}

const els = {
  startMissionBtn: document.getElementById("startMissionBtn"),
  reviewMistakesBtn: document.getElementById("reviewMistakesBtn"),
  examDateInput: document.getElementById("examDateInput"),
  countdownValue: document.getElementById("countdownValue"),
  countdownHint: document.getElementById("countdownHint"),
  dailyState: document.getElementById("dailyState"),
  powerFill: document.getElementById("powerFill"),
  powerValue: document.getElementById("powerValue"),
  todayCount: document.getElementById("todayCount"),
  accuracyValue: document.getElementById("accuracyValue"),
  streakValue: document.getElementById("streakValue"),
  mistakeCount: document.getElementById("mistakeCount"),
  coachMessage: document.getElementById("coachMessage"),
  packSelect: document.getElementById("packSelect"),
  modeSelect: document.getElementById("modeSelect"),
  categorySelect: document.getElementById("categorySelect"),
  topicSelect: document.getElementById("topicSelect"),
  questionBadge: document.getElementById("questionBadge"),
  questionCategory: document.getElementById("questionCategory"),
  questionDifficulty: document.getElementById("questionDifficulty"),
  sessionFill: document.getElementById("sessionFill"),
  sessionText: document.getElementById("sessionText"),
  sessionModeHint: document.getElementById("sessionModeHint"),
  sessionTimer: document.getElementById("sessionTimer"),
  questionPrompt: document.getElementById("questionPrompt"),
  optionsContainer: document.getElementById("optionsContainer"),
  librarySummary: document.getElementById("librarySummary"),
  submitBtn: document.getElementById("submitBtn"),
  showAnswerBtn: document.getElementById("showAnswerBtn"),
  nextBtn: document.getElementById("nextBtn"),
  resultPanel: document.getElementById("resultPanel"),
  resultTitle: document.getElementById("resultTitle"),
  resultTag: document.getElementById("resultTag"),
  answerText: document.getElementById("answerText"),
  explanationText: document.getElementById("explanationText"),
  trapText: document.getElementById("trapText"),
  takeawayText: document.getElementById("takeawayText"),
  sessionSummaryPanel: document.getElementById("sessionSummaryPanel"),
  sessionSummaryTitle: document.getElementById("sessionSummaryTitle"),
  sessionSummaryTag: document.getElementById("sessionSummaryTag"),
  sessionSummaryCount: document.getElementById("sessionSummaryCount"),
  sessionSummaryAccuracy: document.getElementById("sessionSummaryAccuracy"),
  sessionSummaryTime: document.getElementById("sessionSummaryTime"),
  sessionReportPanel: document.getElementById("sessionReportPanel"),
  sessionWeakTopics: document.getElementById("sessionWeakTopics"),
  sessionNextAdvice: document.getElementById("sessionNextAdvice"),
  sessionTrendList: document.getElementById("sessionTrendList"),
  sessionWrongList: document.getElementById("sessionWrongList"),
  restartSessionBtn: document.getElementById("restartSessionBtn"),
  reflectionInput: document.getElementById("reflectionInput"),
  saveReflectionBtn: document.getElementById("saveReflectionBtn"),
  markFavoriteBtn: document.getElementById("markFavoriteBtn"),
  freeReflectionInput: document.getElementById("freeReflectionInput"),
  saveFreeReflectionBtn: document.getElementById("saveFreeReflectionBtn"),
  reflectionModal: document.getElementById("reflectionModal"),
  reflectionModalCategory: document.getElementById("reflectionModalCategory"),
  reflectionModalDate: document.getElementById("reflectionModalDate"),
  reflectionModalInput: document.getElementById("reflectionModalInput"),
  closeReflectionModalBtn: document.getElementById("closeReflectionModalBtn"),
  cancelReflectionModalBtn: document.getElementById("cancelReflectionModalBtn"),
  saveReflectionEditBtn: document.getElementById("saveReflectionEditBtn"),
  deleteReflectionBtn: document.getElementById("deleteReflectionBtn"),
  mistakePracticeBtn: document.getElementById("mistakePracticeBtn"),
  missionList: document.getElementById("missionList"),
  categoryRadar: document.getElementById("categoryRadar"),
  dailyQuote: document.getElementById("dailyQuote"),
  mistakeBook: document.getElementById("mistakeBook"),
  reflectionWall: document.getElementById("reflectionWall")
};

let state = loadState();
let currentQuestion = null;
let selectedIndex = null;
let hasSubmitted = false;
let activeView = "home";
let activeReflectionId = null;
let timerHandle = null;

normalizeDailyCounter();
bootstrap();

function bootstrap() {
  els.examDateInput.value = state.examDate;
  els.packSelect.value = state.session.pack;
  els.modeSelect.value = state.session.mode;
  els.categorySelect.value = state.session.category;
  els.topicSelect.value = state.session.topic;
  els.dailyQuote.textContent = quotes[new Date().getDate() % quotes.length];

  bindEvents();
  renderLibrarySummary();
  if (!hasQuestionBank()) {
    renderEmptyQuestionState();
    renderDashboard();
    renderMistakes();
    renderReflections();
    setView(resolveViewFromHash(), false);
    return;
  }
  buildQueue();
  startSessionRun();
  renderCurrentQuestion();
  renderDashboard();
  renderMistakes();
  renderReflections();
  setView(resolveViewFromHash(), false);
}

function bindEvents() {
  document.querySelectorAll("[data-view-target]").forEach((button) => {
    button.addEventListener("click", () => {
      setView(button.dataset.viewTarget);
    });
  });

  window.addEventListener("hashchange", () => {
    setView(resolveViewFromHash(), false);
  });

  els.startMissionBtn.addEventListener("click", () => {
    els.modeSelect.value = "sprint";
    state.session.mode = "sprint";
    refreshPracticeSession();
    setView("practice");
  });

  els.reviewMistakesBtn.addEventListener("click", () => {
    setView("mistakes");
  });

  els.packSelect.addEventListener("change", (event) => {
    state.session.pack = event.target.value;
    refreshPracticeSession();
  });

  els.modeSelect.addEventListener("change", (event) => {
    state.session.mode = event.target.value;
    refreshPracticeSession();
  });

  els.categorySelect.addEventListener("change", (event) => {
    state.session.category = event.target.value;
    refreshPracticeSession();
  });

  els.topicSelect.addEventListener("change", (event) => {
    state.session.topic = event.target.value;
    refreshPracticeSession();
  });

  els.examDateInput.addEventListener("change", (event) => {
    state.examDate = event.target.value;
    persistState();
    renderDashboard();
  });

  els.submitBtn.addEventListener("click", submitAnswer);
  els.showAnswerBtn.addEventListener("click", () => revealResult(false));
  els.nextBtn.addEventListener("click", nextQuestion);
  els.restartSessionBtn.addEventListener("click", () => {
    refreshPracticeSession();
  });
  els.saveReflectionBtn.addEventListener("click", saveReflection);
  els.saveFreeReflectionBtn.addEventListener("click", saveFreeReflection);
  els.markFavoriteBtn.addEventListener("click", toggleFavorite);
  els.closeReflectionModalBtn.addEventListener("click", closeReflectionModal);
  els.cancelReflectionModalBtn.addEventListener("click", closeReflectionModal);
  els.saveReflectionEditBtn.addEventListener("click", saveReflectionEdit);
  els.deleteReflectionBtn.addEventListener("click", deleteActiveReflection);
  els.reflectionModal.querySelector(".reflection-modal-backdrop").addEventListener("click", closeReflectionModal);
  els.mistakePracticeBtn.addEventListener("click", () => {
    els.modeSelect.value = "mistakes";
    els.categorySelect.value = "all";
    state.session.mode = "mistakes";
    state.session.category = "all";
    refreshPracticeSession();
    setView("practice");
  });
}

function refreshPracticeSession() {
  state.session.index = 0;
  buildQueue();
  startSessionRun();
  renderCurrentQuestion();
  renderDashboard();
  persistState();
}

function hasQuestionBank() {
  return Array.isArray(questionBank) && questionBank.length > 0;
}

function renderLibrarySummary() {
  if (!hasQuestionBank()) {
    els.librarySummary.textContent = "题库未加载成功，请确认 questions.js 已随网页一起发布";
    return;
  }

  const counts = ["言语理解", "判断推理", "数量关系", "资料分析", "常识判断"]
    .map((category) => `${category}${questionBank.filter((item) => item.category === category).length}题`)
    .join(" · ");
  const nationalCount = questionBank.filter((item) => getQuestionPacks(item).includes("national")).length;
  const provincialCount = questionBank.filter((item) => getQuestionPacks(item).includes("provincial")).length;
  const specializedCount = questionBank.filter((item) => getQuestionPacks(item).includes("specialized")).length;
  els.librarySummary.textContent = `当前题库 ${questionBank.length} 题 · 国考${nationalCount}题 · 省考${provincialCount}题 · 专项${specializedCount}题 · ${counts}`;
}

function renderEmptyQuestionState() {
  currentQuestion = null;
  els.questionBadge.textContent = "题库异常";
  els.questionCategory.textContent = "请检查数据文件";
  els.questionDifficulty.textContent = "--";
  els.sessionText.textContent = "暂无题目";
  els.sessionFill.style.width = "0%";
  els.questionPrompt.textContent = "题库文件没有加载成功。部署到 GitHub Pages 时，请确认 questions.js 和 index.html 在同一目录。";
  els.optionsContainer.innerHTML = "";
  els.submitBtn.disabled = true;
  els.showAnswerBtn.disabled = true;
  els.nextBtn.disabled = true;
  els.sessionModeHint.textContent = "请先修复题库文件。";
  els.sessionTimer.textContent = "--";
}

function resolveViewFromHash() {
  const hashView = window.location.hash.replace("#", "");
  return VIEW_NAMES.includes(hashView) ? hashView : "home";
}

function setView(viewName, updateHash = true) {
  activeView = VIEW_NAMES.includes(viewName) ? viewName : "home";

  document.querySelectorAll(".app-view").forEach((view) => {
    view.classList.toggle("active", view.id === `view-${activeView}`);
  });

  document.querySelectorAll(".nav-pill").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.viewTarget === activeView);
  });

  if (updateHash) {
    window.location.hash = activeView;
  }

  if (activeView === "practice") {
    renderCurrentQuestion();
  }
  if (activeView === "mistakes") {
    renderMistakes();
  }
  if (activeView === "growth") {
    renderReflections();
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return cloneDefaultState();
    }
    return mergeState(JSON.parse(raw));
  } catch (error) {
    return cloneDefaultState();
  }
}

function mergeState(saved) {
  return {
    ...cloneDefaultState(),
    ...saved,
    answeredRecords: saved.answeredRecords || {},
    favoriteIds: saved.favoriteIds || [],
    reflections: (saved.reflections || []).map(normalizeReflection),
    sessionHistory: saved.sessionHistory || [],
    session: {
      ...cloneDefaultState().session,
      ...(saved.session || {})
    }
  };
}

function persistState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function normalizeDailyCounter() {
  const today = getTodayKey();
  if (state.lastPracticedDate !== today) {
    state.todayCount = 0;
    state.lastPracticedDate = today;
    persistState();
  }
}

function getTodayKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const date = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${date}`;
}

function buildQueue() {
  if (!hasQuestionBank()) {
    state.session.queue = [];
    persistState();
    return;
  }

  const filtered = filterQuestions();
  let queue = [];

  if (state.session.mode === "mistakes") {
    queue = filtered.filter((question) => {
      const record = state.answeredRecords[question.id];
      return record && record.wrongCount > 0;
    });
  } else if (state.session.mode === "sprint") {
    queue = prioritizeWeakness(filtered).slice(0, 5);
  } else if (state.session.mode === "challenge") {
    queue = prioritizeWeakness(filtered).slice(0, 10);
  } else if (state.session.mode === "timed") {
    queue = shuffle([...filtered]).slice(0, Math.min(20, filtered.length));
  } else if (state.session.mode === "smart") {
    queue = prioritizeWeakness(filtered);
  } else {
    queue = shuffle([...filtered]);
  }

  if (queue.length === 0) {
    queue = filtered.length > 0 ? filtered : [...questionBank];
  }

  state.session.queue = queue.map((item) => item.id);
  if (state.session.index >= state.session.queue.length) {
    state.session.index = 0;
  }
  persistState();
}

function filterQuestions() {
  let filtered = [...questionBank];

  if (state.session.pack !== "all") {
    filtered = filtered.filter((question) => getQuestionPacks(question).includes(state.session.pack));
  }

  if (state.session.category === "all") {
    if (state.session.topic === "all") {
      return filtered;
    }
    return filtered.filter((question) => getQuestionTopics(question).includes(state.session.topic));
  }

  filtered = filtered.filter((question) => question.category === state.session.category);
  if (state.session.topic === "all") {
    return filtered;
  }
  return filtered.filter((question) => getQuestionTopics(question).includes(state.session.topic));
}

function prioritizeWeakness(questions) {
  return [...questions].sort((left, right) => scoreQuestion(right) - scoreQuestion(left));
}

function scoreQuestion(question) {
  const record = state.answeredRecords[question.id];
  const wrongWeight = record ? record.wrongCount * 4 : 2;
  const unseenWeight = record ? 0 : 5;
  const accuracyPenalty = record && record.attempts > 0
    ? Math.round((1 - record.correctCount / record.attempts) * 10)
    : 0;
  return wrongWeight + unseenWeight + accuracyPenalty + Math.random();
}

function renderCurrentQuestion() {
  if (!hasQuestionBank()) {
    renderEmptyQuestionState();
    return;
  }

  els.submitBtn.disabled = false;
  els.showAnswerBtn.disabled = false;
  els.nextBtn.disabled = false;
  const queue = state.session.queue;
  currentQuestion = questionBank.find((item) => item.id === queue[state.session.index]) || questionBank[0];
  selectedIndex = null;
  hasSubmitted = false;
  els.resultPanel.classList.add("hidden");
  renderSessionSummary(isSessionLocked());
  renderSessionReport(isSessionLocked());
  els.reflectionInput.value = getExistingReflection(currentQuestion.id);

  els.questionBadge.textContent = modeLabel(state.session.mode);
  els.questionCategory.textContent = currentQuestion.category;
  els.questionDifficulty.textContent = currentQuestion.difficulty;
  els.questionPrompt.textContent = currentQuestion.prompt;

  const total = Math.max(queue.length, 1);
  const current = Math.min(state.session.index + 1, total);
  els.sessionText.textContent = `第 ${current} 题 / 共 ${total} 题`;
  els.sessionFill.style.width = `${(current / total) * 100}%`;
  renderSessionStatus();
  updatePracticeControls();

  renderOptions();
}

function getQuestionPacks(question) {
  if (Array.isArray(question.packs) && question.packs.length > 0) {
    return question.packs;
  }

  const packs = ["specialized"];
  const isHard = question.difficulty === "较难";
  const isNationalLean = ["判断推理", "资料分析", "言语理解"].includes(question.category);
  const isProvincialLean = ["常识判断", "数量关系", "资料分析", "言语理解"].includes(question.category);

  if (isHard || isNationalLean) {
    packs.push("national");
  }

  if (!isHard || isProvincialLean) {
    packs.push("provincial");
  }

  return [...new Set(packs)];
}

function getQuestionTopics(question) {
  if (Array.isArray(question.topics) && question.topics.length > 0) {
    return question.topics;
  }

  if (question.category === "言语理解") {
    return question.prompt.includes("填入横线") ? ["verbal-fill"] : ["verbal-main"];
  }
  if (question.category === "判断推理") {
    return question.prompt.includes("定义") ? ["definition-analogy"] : ["logic-deduction"];
  }
  if (question.category === "数量关系") {
    const isEngineer = ["工程", "效率", "相向", "火车", "每分钟", "行", "路程"].some((keyword) => question.prompt.includes(keyword));
    return isEngineer ? ["math-engineer"] : ["math-rate"];
  }
  if (question.category === "资料分析") {
    const isGrowth = ["增长", "增长率", "比重", "同比"].some((keyword) => question.prompt.includes(keyword));
    return isGrowth ? ["data-growth"] : ["data-current"];
  }
  const isLaw = ["宪法", "刑法", "公文", "机关", "制度", "法律", "国家"].some((keyword) => question.prompt.includes(keyword));
  return isLaw ? ["common-law"] : ["common-humanity"];
}

function getTopicLabel(topic) {
  const labels = {
    "verbal-main": "言语主旨",
    "verbal-fill": "言语选词",
    "logic-deduction": "判断逻辑",
    "definition-analogy": "判断定义",
    "math-rate": "数量基础",
    "math-engineer": "数量工程行程",
    "data-growth": "资料增长比重",
    "data-current": "资料现期基期",
    "common-law": "常识法律制度",
    "common-humanity": "常识人文科技",
    unknown: "待归类专题"
  };
  return labels[topic] || "综合专题";
}

function renderOptions() {
  els.optionsContainer.innerHTML = "";
  currentQuestion.options.forEach((option, index) => {
    const label = document.createElement("label");
    label.className = "option-card";
    label.innerHTML = `
      <input type="radio" name="option" value="${index}">
      <span>${option}</span>
    `;

    label.addEventListener("click", () => {
      if (hasSubmitted) {
        return;
      }
      selectedIndex = index;
      [...els.optionsContainer.children].forEach((item, itemIndex) => {
        item.classList.toggle("selected", itemIndex === index);
      });
    });

    els.optionsContainer.appendChild(label);
  });
}

function submitAnswer() {
  if (!currentQuestion || selectedIndex === null || hasSubmitted || isSessionLocked()) {
    return;
  }

  hasSubmitted = true;
  const isCorrect = selectedIndex === currentQuestion.answer;
  const record = ensureRecord(currentQuestion.id);

  record.attempts += 1;
  if (isCorrect) {
    record.correctCount += 1;
    state.currentStreak += 1;
  } else {
    record.wrongCount += 1;
    state.currentStreak = 0;
  }

  record.lastResult = isCorrect ? "correct" : "wrong";
  record.lastSeenAt = Date.now();
  state.todayCount += 1;
  state.lastPracticedDate = getTodayKey();
  state.session.answeredCount += 1;
  if (isCorrect) {
    state.session.correctCount += 1;
  }
  state.session.records.push({
    questionId: currentQuestion.id,
    selectedIndex,
    isCorrect,
    topic: getQuestionTopics(currentQuestion)[0] || "unknown",
    category: currentQuestion.category
  });
  persistState();

  paintAnswerState();
  revealResult(isCorrect);
  renderSessionStatus();
  updatePracticeControls();
  renderDashboard();
  renderMistakes();
}

function revealResult(isCorrect) {
  paintAnswerState();

  const correctOption = currentQuestion.options[currentQuestion.answer];
  const answered = typeof isCorrect === "boolean";
  els.resultTitle.textContent = answered
    ? (isCorrect ? "这题拿下了" : "这题值得二刷")
    : "先看方法，再做一题";
  els.resultTag.textContent = answered
    ? (isCorrect ? "继续保持这个判断节奏" : "把陷阱记住，下一次就会稳")
    : "解析也可以先学思路";
  els.answerText.textContent = correctOption;
  els.explanationText.textContent = currentQuestion.explanation;
  els.trapText.textContent = currentQuestion.trap;
  els.takeawayText.textContent = currentQuestion.takeaway;
  els.markFavoriteBtn.textContent = state.favoriteIds.includes(currentQuestion.id)
    ? "取消二刷标记"
    : "标记值得二刷";
  els.resultPanel.classList.remove("hidden");
}

function paintAnswerState() {
  [...els.optionsContainer.children].forEach((item, index) => {
    item.classList.remove("correct", "wrong");
    if (index === currentQuestion.answer) {
      item.classList.add("correct");
    }
    if (hasSubmitted && index === selectedIndex && selectedIndex !== currentQuestion.answer) {
      item.classList.add("wrong");
    }
  });
}

function nextQuestion() {
  if (isSessionLocked()) {
    return;
  }

  if (state.session.queue.length === 0) {
    buildQueue();
  }

  if (shouldFinishFiniteRun()) {
    finalizeSession("completed");
    return;
  }

  if (state.session.mode === "timed" && state.session.index >= state.session.queue.length - 1) {
    buildQueue();
    state.session.index = 0;
  } else if (state.session.mode === "random") {
    buildQueue();
  } else if (state.session.index < state.session.queue.length - 1) {
    state.session.index += 1;
  } else {
    state.session.index = 0;
    if (state.session.mode === "smart" || state.session.mode === "sprint") {
      buildQueue();
    }
  }

  persistState();
  renderCurrentQuestion();
}

function saveReflection() {
  if (!currentQuestion) {
    return;
  }

  const text = els.reflectionInput.value.trim();
  state.reflections = state.reflections.filter((item) => item.questionId !== currentQuestion.id);
  if (text) {
    state.reflections.unshift(normalizeReflection({
      questionId: currentQuestion.id,
      text,
      category: currentQuestion.category,
      savedAt: Date.now()
    }));
  }
  state.reflections = state.reflections.slice(0, 12);
  persistState();
  renderDashboard();
  renderReflections();
}

function saveFreeReflection() {
  const text = els.freeReflectionInput.value.trim();
  if (!text) {
    return;
  }

  state.reflections.unshift(normalizeReflection({
    questionId: null,
    text,
    category: "自由复盘",
    savedAt: Date.now()
  }));
  state.reflections = state.reflections.slice(0, 20);
  els.freeReflectionInput.value = "";
  persistState();
  renderDashboard();
  renderReflections();
}

function deleteReflection(reflectionId) {
  state.reflections = state.reflections.filter((item) => item.id !== reflectionId);
  persistState();
  renderDashboard();
  renderReflections();
}

function openReflectionModal(reflectionId) {
  const item = state.reflections.find((entry) => entry.id === reflectionId);
  if (!item) {
    return;
  }

  const question = questionBank.find((entry) => entry.id === item.questionId);
  activeReflectionId = reflectionId;
  els.reflectionModalCategory.textContent = question ? question.category : (item.category || "自由复盘");
  els.reflectionModalDate.textContent = formatDate(item.savedAt);
  els.reflectionModalInput.value = item.text;
  els.reflectionModal.classList.remove("hidden");
}

function closeReflectionModal() {
  activeReflectionId = null;
  els.reflectionModalInput.value = "";
  els.reflectionModal.classList.add("hidden");
}

function saveReflectionEdit() {
  if (!activeReflectionId) {
    return;
  }

  const nextText = els.reflectionModalInput.value.trim();
  if (!nextText) {
    return;
  }

  state.reflections = state.reflections.map((item) => (
    item.id === activeReflectionId
      ? { ...item, text: nextText, savedAt: Date.now() }
      : item
  ));
  persistState();
  renderDashboard();
  renderReflections();
  closeReflectionModal();
}

function deleteActiveReflection() {
  if (!activeReflectionId) {
    return;
  }

  deleteReflection(activeReflectionId);
  closeReflectionModal();
}

function toggleFavorite() {
  if (!currentQuestion) {
    return;
  }

  const exists = state.favoriteIds.includes(currentQuestion.id);
  state.favoriteIds = exists
    ? state.favoriteIds.filter((id) => id !== currentQuestion.id)
    : [currentQuestion.id, ...state.favoriteIds];
  persistState();
  revealResult(hasSubmitted ? selectedIndex === currentQuestion.answer : undefined);
  renderMistakes();
}

function renderDashboard() {
  const stats = computeStats();
  els.todayCount.textContent = state.todayCount;
  els.accuracyValue.textContent = `${stats.accuracy}%`;
  els.streakValue.textContent = state.currentStreak;
  els.mistakeCount.textContent = stats.mistakeIds.length;
  els.dailyState.textContent = stats.dailyState;
  els.coachMessage.textContent = stats.coachMessage;
  els.powerFill.style.width = `${stats.power}%`;
  els.powerValue.textContent = `${stats.power}%`;
  renderCountdown();
  renderMissions(stats);
  renderRadar(stats.categoryStats);
}

function startSessionRun() {
  stopTimer();
  state.session.answeredCount = 0;
  state.session.correctCount = 0;
  state.session.records = [];
  state.session.startedAt = Date.now();
  state.session.completedAt = 0;
  state.session.finishedReason = "";
  state.session.endAt = state.session.mode === "timed"
    ? Date.now() + 15 * 60 * 1000
    : 0;
  persistState();
  renderSessionStatus();
  renderSessionSummary(false);
  renderSessionReport(false);
  if (state.session.mode === "timed") {
    startTimer();
  }
}

function startTimer() {
  stopTimer();
  timerHandle = setInterval(() => {
    renderSessionStatus();
    if (!isSessionLocked() && state.session.endAt && Date.now() >= state.session.endAt) {
      finalizeSession("timeup");
    }
  }, 1000);
}

function stopTimer() {
  if (timerHandle) {
    clearInterval(timerHandle);
    timerHandle = null;
  }
}

function renderSessionStatus() {
  const answered = state.session.answeredCount || 0;
  const correct = state.session.correctCount || 0;
  const accuracy = answered === 0 ? 0 : Math.round((correct / answered) * 100);
  const target = getSessionTargetCount();
  let hint = `本轮已答 ${answered} 题，正确 ${correct} 题，正确率 ${accuracy}%`;

  if (state.session.mode === "challenge") {
    hint = `10题闯关进行中：已完成 ${answered}/10，先把前半程正确率打稳。`;
  } else if (state.session.mode === "timed") {
    hint = `限时训练：已完成 ${answered} 题，抓住会做的分，不要在单题上停太久。`;
  } else if (state.session.mode === "sprint") {
    hint = `5题快刷：已完成 ${answered}/${target}，保持节奏。`;
  }

  els.sessionModeHint.textContent = hint;
  els.sessionTimer.textContent = state.session.mode === "timed"
    ? formatRemainingTime()
    : (target ? `目标 ${target} 题` : "不限时");
}

function renderSessionSummary(show) {
  els.sessionSummaryPanel.classList.toggle("hidden", !show);
  if (!show) {
    return;
  }

  const answered = state.session.answeredCount || 0;
  const correct = state.session.correctCount || 0;
  const accuracy = answered === 0 ? 0 : Math.round((correct / answered) * 100);
  const elapsedMs = Math.max((state.session.completedAt || Date.now()) - (state.session.startedAt || Date.now()), 0);
  els.sessionSummaryTitle.textContent = state.session.mode === "timed" ? "限时训练已收卷" : "本轮训练完成";
  els.sessionSummaryTag.textContent = accuracy >= 80
    ? "这一轮打得很稳，可以开始提速"
    : accuracy >= 60
      ? "节奏起来了，再回看两道错题会更值"
      : "别急，先把错题原因讲清楚，下一轮就会稳很多";
  els.sessionSummaryCount.textContent = `${answered} 题`;
  els.sessionSummaryAccuracy.textContent = `${accuracy}%`;
  els.sessionSummaryTime.textContent = formatElapsedTime(elapsedMs);
}

function renderSessionReport(show) {
  els.sessionReportPanel.classList.toggle("hidden", !show);
  if (!show) {
    return;
  }

  const report = buildSessionReport();
  els.sessionWeakTopics.innerHTML = report.weakTopics.length > 0
    ? report.weakTopics.map((item) => `<span>${item.label} ${item.wrongCount} 题</span>`).join("")
    : "<span>这一轮没有明显短板</span>";
  els.sessionNextAdvice.textContent = report.advice;
  els.sessionTrendList.innerHTML = report.trends.length > 0
    ? report.trends.map((item) => `
      <article class="session-trend-item ${item.direction}">
        <strong>${item.label}</strong>
        <span>${item.summary}</span>
      </article>
    `).join("")
    : "<div class=\"empty-inline\">再完成两轮训练，这里会开始显示趋势。</div>";

  if (report.wrongItems.length === 0) {
    els.sessionWrongList.className = "session-wrong-list empty-state";
    els.sessionWrongList.textContent = "这一轮没有错题，说明你的判断节奏已经很稳。";
    return;
  }

  els.sessionWrongList.className = "session-wrong-list";
  els.sessionWrongList.innerHTML = "";
  report.wrongItems.forEach((item) => {
    const question = questionBank.find((entry) => entry.id === item.questionId);
    if (!question) {
      return;
    }
    const card = document.createElement("article");
    card.className = "session-wrong-item";
    card.innerHTML = `
      <div class="mistake-head">
        <strong>${question.category} | ${getTopicLabel(item.topic)}</strong>
        <button type="button">重做这题</button>
      </div>
      <p>${question.prompt}</p>
      <div class="mistake-tags">
        <span>正确答案 ${question.options[question.answer]}</span>
      </div>
      <div class="session-wrong-takeaway">
        <span>高频陷阱</span>
        <p>${question.trap}</p>
      </div>
      <div class="session-wrong-takeaway">
        <span>这题要带走</span>
        <p>${question.takeaway}</p>
      </div>
    `;
    card.querySelector("button").addEventListener("click", () => {
      state.session.mode = "mistakes";
      state.session.pack = "all";
      state.session.category = "all";
      state.session.topic = "all";
      els.modeSelect.value = "mistakes";
      els.packSelect.value = "all";
      els.categorySelect.value = "all";
      els.topicSelect.value = "all";
      jumpToQuestion(question.id);
    });
    els.sessionWrongList.appendChild(card);
  });
}

function finalizeSession(reason) {
  if (isSessionLocked()) {
    return;
  }

  state.session.completedAt = Date.now();
  state.session.finishedReason = reason;
  state.sessionHistory.unshift(buildSessionSnapshot());
  state.sessionHistory = state.sessionHistory.slice(0, 12);
  stopTimer();
  persistState();
  renderSessionStatus();
  updatePracticeControls();
  renderSessionSummary(true);
  renderSessionReport(true);
  if (reason === "timeup") {
    els.resultPanel.classList.add("hidden");
  }
}

function buildSessionReport() {
  const wrongItems = state.session.records.filter((item) => !item.isCorrect);
  const topicMap = {};

  wrongItems.forEach((item) => {
    topicMap[item.topic] ||= {
      topic: item.topic,
      label: getTopicLabel(item.topic),
      wrongCount: 0
    };
    topicMap[item.topic].wrongCount += 1;
  });

  const weakTopics = Object.values(topicMap)
    .sort((left, right) => right.wrongCount - left.wrongCount)
    .slice(0, 3);

  let advice = "下一轮建议延续当前题包，把稳定性和节奏一起守住。";
  if (weakTopics.length > 0) {
    advice = `下一轮优先补 ${weakTopics[0].label}，先做 5 到 10 题同专题，再回看这轮错题的陷阱和带走方法。`;
  } else if (state.session.mode === "timed") {
    advice = "这一轮限时训练完成得很稳，下一轮可以继续提速或者切到更难题包。";
  }

  return {
    weakTopics,
    wrongItems,
    advice,
    trends: buildRecentTrends()
  };
}

function buildSessionSnapshot() {
  const topicStats = {};
  const categoryStats = {};
  state.session.records.forEach((item) => {
    topicStats[item.topic] ||= { total: 0, correct: 0 };
    categoryStats[item.category] ||= { total: 0, correct: 0 };
    topicStats[item.topic].total += 1;
    categoryStats[item.category].total += 1;
    if (item.isCorrect) {
      topicStats[item.topic].correct += 1;
      categoryStats[item.category].correct += 1;
    }
  });

  return {
    completedAt: state.session.completedAt || Date.now(),
    mode: state.session.mode,
    pack: state.session.pack,
    answeredCount: state.session.answeredCount,
    correctCount: state.session.correctCount,
    topicStats,
    categoryStats
  };
}

function buildRecentTrends() {
  if (!Array.isArray(state.sessionHistory) || state.sessionHistory.length < 2) {
    return [];
  }

  const recent = state.sessionHistory.slice(0, 3);
  const latest = recent[0];
  const previous = recent[1];
  const trendItems = [];

  const currentAccuracy = latest.answeredCount > 0 ? latest.correctCount / latest.answeredCount : 0;
  const previousAccuracy = previous.answeredCount > 0 ? previous.correctCount / previous.answeredCount : 0;
  const accuracyDiff = Math.round((currentAccuracy - previousAccuracy) * 100);
  trendItems.push({
    label: "整体状态",
    direction: accuracyDiff > 0 ? "up" : accuracyDiff < 0 ? "down" : "flat",
    summary: accuracyDiff > 0
      ? `比上一轮提升 ${accuracyDiff}%`
      : accuracyDiff < 0
        ? `比上一轮下降 ${Math.abs(accuracyDiff)}%`
        : "和上一轮基本持平"
  });

  const categoryDiffs = Object.keys(latest.categoryStats || {}).map((category) => {
    const now = latest.categoryStats[category];
    const prev = previous.categoryStats?.[category];
    const nowAccuracy = now && now.total > 0 ? now.correct / now.total : 0;
    const prevAccuracy = prev && prev.total > 0 ? prev.correct / prev.total : 0;
    return {
      label: category,
      diff: Math.round((nowAccuracy - prevAccuracy) * 100)
    };
  }).filter((item) => item.diff !== 0);

  if (categoryDiffs.length > 0) {
    const best = [...categoryDiffs].sort((a, b) => b.diff - a.diff)[0];
    const worst = [...categoryDiffs].sort((a, b) => a.diff - b.diff)[0];
    trendItems.push({
      label: "回升模块",
      direction: best.diff > 0 ? "up" : "flat",
      summary: best.diff > 0 ? `${best.label} 回升 ${best.diff}%` : "暂无明显回升模块"
    });
    trendItems.push({
      label: "掉速模块",
      direction: worst.diff < 0 ? "down" : "flat",
      summary: worst.diff < 0 ? `${worst.label} 下降 ${Math.abs(worst.diff)}%` : "暂无明显掉速模块"
    });
  }

  return trendItems.slice(0, 3);
}

function isSessionLocked() {
  return Boolean(state.session.completedAt);
}

function shouldFinishFiniteRun() {
  if (!hasSubmitted) {
    return false;
  }
  if (state.session.mode === "challenge" || state.session.mode === "sprint") {
    return state.session.index >= state.session.queue.length - 1;
  }
  return false;
}

function getSessionTargetCount() {
  if (state.session.mode === "challenge") {
    return 10;
  }
  if (state.session.mode === "sprint") {
    return 5;
  }
  if (state.session.mode === "timed") {
    return 0;
  }
  return state.session.queue.length || 0;
}

function updatePracticeControls() {
  const locked = isSessionLocked();
  els.submitBtn.disabled = locked;
  els.showAnswerBtn.disabled = locked;
  const needsAnswerBeforeNext = ["sprint", "challenge", "timed"].includes(state.session.mode);
  els.nextBtn.disabled = locked || (needsAnswerBeforeNext && !hasSubmitted);
}

function formatRemainingTime() {
  if (!state.session.endAt) {
    return "不限时";
  }
  const remainingMs = Math.max(state.session.endAt - Date.now(), 0);
  const minutes = Math.floor(remainingMs / 60000);
  const seconds = Math.floor((remainingMs % 60000) / 1000);
  return `剩余 ${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function formatElapsedTime(elapsedMs) {
  const totalSeconds = Math.floor(elapsedMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes} 分 ${seconds} 秒`;
}

function computeStats() {
  let attempts = 0;
  let correct = 0;
  const mistakeIds = [];
  const categoryStats = {};

  questionBank.forEach((question) => {
    categoryStats[question.category] ||= { attempts: 0, correct: 0 };
    const record = state.answeredRecords[question.id];
    if (!record) {
      return;
    }
    attempts += record.attempts;
    correct += record.correctCount;
    categoryStats[question.category].attempts += record.attempts;
    categoryStats[question.category].correct += record.correctCount;
    if (record.wrongCount > record.correctCount) {
      mistakeIds.push(question.id);
    }
  });

  const accuracy = attempts === 0 ? 0 : Math.round((correct / attempts) * 100);
  const power = Math.min(
    100,
    Math.round(
      accuracy * 0.5 +
      Math.min(state.todayCount * 6, 24) +
      Math.min(state.currentStreak * 4, 20) +
      Math.min(state.reflections.length * 3, 12)
    )
  );

  const weakestCategory = Object.entries(categoryStats)
    .filter(([, value]) => value.attempts > 0)
    .sort((left, right) => ratio(left[1]) - ratio(right[1]))[0];

  return {
    accuracy,
    power,
    mistakeIds,
    categoryStats,
    dailyState: state.todayCount >= 10 ? "今天进入状态了" : state.todayCount >= 5 ? "训练手感渐热" : "先从几道稳题起步",
    coachMessage: weakestCategory
      ? `${weakestCategory[0]} 当前正确率偏弱，建议今天补 3 题这个模块，把方法写下来。`
      : "先用 5 题热身，把正确率打稳，再做专项突破。"
  };
}

function renderCountdown() {
  if (!state.examDate) {
    els.countdownValue.textContent = "--";
    els.countdownHint.textContent = "设定考试日期，建立冲刺感";
    return;
  }

  const today = new Date(`${getTodayKey()}T00:00:00`);
  const exam = new Date(`${state.examDate}T00:00:00`);
  const diffDays = Math.ceil((exam.getTime() - today.getTime()) / 86400000);

  if (diffDays > 0) {
    els.countdownValue.textContent = `${diffDays} 天`;
    els.countdownHint.textContent = "把大目标拆成今天的几道题，时间会站到你这边。";
  } else if (diffDays === 0) {
    els.countdownValue.textContent = "就是今天";
    els.countdownHint.textContent = "稳住节奏，先拿会做的分。";
  } else {
    els.countdownValue.textContent = "已过期";
    els.countdownHint.textContent = "把日期改成下一场考试，继续往前推。";
  }
}

function renderMissions(stats) {
  const missionData = [
    {
      title: "完成 5 题热身",
      status: state.todayCount >= 5,
      note: "先把状态拉起来，不追求一上来就极限冲刺。"
    },
    {
      title: "写 1 条复盘",
      status: state.reflections.length > 0,
      note: "把方法写出来，才会从做对一题变成会做一类题。"
    },
    {
      title: "回看 1 道错题",
      status: stats.mistakeIds.length === 0 || state.session.mode === "mistakes",
      note: "真正拉分的不是新题数量，而是错题消化率。"
    }
  ];

  els.missionList.innerHTML = missionData.map((mission) => `
    <article class="mission-item ${mission.status ? "done" : ""}">
      <strong>${mission.title}</strong>
      <span>${mission.status ? "已完成" : "待推进"}</span>
      <p>${mission.note}</p>
    </article>
  `).join("");
}

function renderRadar(categoryStats) {
  els.categoryRadar.innerHTML = "";
  const categories = ["言语理解", "判断推理", "数量关系", "资料分析", "常识判断"];
  categories.forEach((category) => {
    const info = categoryStats[category] || { attempts: 0, correct: 0 };
    const value = info.attempts === 0 ? 12 : Math.max(12, Math.round((info.correct / info.attempts) * 100));
    const row = document.createElement("div");
    row.className = "radar-row";
    row.innerHTML = `
      <strong>${category.slice(0, 4)}</strong>
      <div class="radar-bar"><div class="radar-fill" style="width:${value}%"></div></div>
      <span>${info.attempts === 0 ? "未练" : `${value}%`}</span>
    `;
    els.categoryRadar.appendChild(row);
  });
}

function renderMistakes() {
  const items = questionBank.filter((question) => {
    const record = state.answeredRecords[question.id];
    return (record && record.wrongCount > 0) || state.favoriteIds.includes(question.id);
  });

  if (items.length === 0) {
    els.mistakeBook.className = "mistake-book empty-state";
    els.mistakeBook.textContent = "暂时还没有错题，保持这个势头。";
    return;
  }

  els.mistakeBook.className = "mistake-book";
  els.mistakeBook.innerHTML = "";
  items
    .sort((left, right) => {
      const leftRecord = state.answeredRecords[left.id] || {};
      const rightRecord = state.answeredRecords[right.id] || {};
      return (rightRecord.lastSeenAt || 0) - (leftRecord.lastSeenAt || 0);
    })
    .forEach((question) => {
      const record = state.answeredRecords[question.id] || { wrongCount: 0, attempts: 0 };
      const card = document.createElement("article");
      card.className = "mistake-item";
      card.innerHTML = `
        <div class="mistake-head">
          <strong>${question.category} | ${question.difficulty}</strong>
          <button type="button">再做一次</button>
        </div>
        <p>${question.prompt}</p>
        <div class="mistake-tags">
          <span>错题 ${record.wrongCount} 次</span>
          <span>练过 ${record.attempts} 次</span>
          ${state.favoriteIds.includes(question.id) ? "<span>值得二刷</span>" : ""}
        </div>
      `;
      card.querySelector("button").addEventListener("click", () => {
        jumpToQuestion(question.id);
      });
      els.mistakeBook.appendChild(card);
    });
}

function renderReflections() {
  if (state.reflections.length === 0) {
    els.reflectionWall.className = "reflection-wall empty-state";
    els.reflectionWall.textContent = "做完题写下自己的判断过程，这里会慢慢长出你的题感。";
    return;
  }

  els.reflectionWall.className = "reflection-wall";
  els.reflectionWall.innerHTML = "";
  state.reflections.forEach((item) => {
    const question = questionBank.find((entry) => entry.id === item.questionId);
    const card = document.createElement("article");
    card.className = "reflection-item";
    card.innerHTML = `
      <div class="reflection-head">
        <strong>${question ? question.category : (item.category || "自由复盘")}</strong>
        <div class="reflection-head-actions">
          <span>${formatDate(item.savedAt)}</span>
        </div>
      </div>
      <p>${item.text}</p>
      <div class="reflection-tags">
        ${question ? `<span>${question.difficulty}</span><span>${question.id}</span>` : "<span>方法沉淀</span><span>自由记录</span>"}
      </div>
    `;
    card.addEventListener("click", () => {
      openReflectionModal(item.id);
    });
    els.reflectionWall.appendChild(card);
  });
}

function modeLabel(mode) {
  const labels = {
    smart: "智能训练",
    sprint: "5题快刷",
    challenge: "10题闯关",
    timed: "限时训练",
    mistakes: "错题回炉",
    random: "随机漫游"
  };
  return labels[mode] || "智能训练";
}

function ensureRecord(questionId) {
  state.answeredRecords[questionId] ||= {
    attempts: 0,
    correctCount: 0,
    wrongCount: 0,
    lastResult: "",
    lastSeenAt: 0
  };
  return state.answeredRecords[questionId];
}

function jumpToQuestion(questionId) {
  const targetQuestion = questionBank.find((item) => item.id === questionId);
  if (targetQuestion && state.session.category !== "all" && state.session.category !== targetQuestion.category) {
    state.session.category = "all";
    els.categorySelect.value = "all";
  }

  const queueContains = state.session.queue.includes(questionId);
  if (!queueContains) {
    state.session.mode = "mistakes";
    els.modeSelect.value = "mistakes";
    buildQueue();
  }

  const nextIndex = state.session.queue.indexOf(questionId);
  if (nextIndex >= 0) {
    state.session.index = nextIndex;
  } else {
    state.session.queue.unshift(questionId);
    state.session.index = 0;
  }

  persistState();
  renderCurrentQuestion();
  setView("practice");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function getExistingReflection(questionId) {
  const found = state.reflections.find((item) => item.questionId === questionId);
  return found ? found.text : "";
}

function formatDate(timestamp) {
  const date = new Date(timestamp);
  return `${date.getMonth() + 1}.${date.getDate()}`;
}

function ratio(info) {
  if (info.attempts === 0) {
    return 1;
  }
  return info.correct / info.attempts;
}

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const randomIndex = Math.floor(Math.random() * (i + 1));
    [list[i], list[randomIndex]] = [list[randomIndex], list[i]];
  }
  return list;
}

