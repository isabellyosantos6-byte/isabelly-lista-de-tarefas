import { supabase } from "./supabaseClient.js";

const STORAGE_KEY = "isabelly-planner:v1";
const LEGACY_STORAGE_KEY = "isabelly-lista:progress:v1";
const FOCUS_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;

const CHALLENGE_CATEGORIES = [
  {
    id: "sair-da-rotina",
    title: "✨ Desafios para sair da rotina",
    challenges: [
      "Fazer algo que nunca fiz antes.",
      "Passar 1 hora longe do celular.",
      "Experimentar uma receita nova.",
      "Conhecer um lugar diferente.",
      "Fazer uma coisa que estou adiando.",
      "Ter um dia sem reclamar.",
      "Assistir a um filme que está na minha lista.",
      "Fazer algo espontâneo.",
      "Sair para caminhar e ouvir música.",
    ],
  },
  {
    id: "glow-up",
    title: "🎀 Glow up pessoal",
    challenges: [
      "Atualizar minha playlist favorita.",
      "Fazer um dia de autocuidado completo.",
      "Organizar minhas inspirações no Pinterest.",
      "Criar uma rotina matinal.",
      "Testar um penteado novo.",
      "Organizar minhas roupas e montar looks.",
      "Cuidar da minha saúde mental.",
      "Escrever 5 coisas pelas quais sou grata.",
      "Fazer uma noite de skincare.",
    ],
  },
  {
    id: "desenvolvimento-pessoal",
    title: "🧠 Desenvolvimento pessoal",
    challenges: [
      "Aprender 5 palavras em outro idioma.",
      "Ler 10 páginas de um livro.",
      "Assistir a uma aula sobre algo novo.",
      "Escrever no diário.",
      "Descobrir uma habilidade nova.",
      "Fazer uma lista dos meus sonhos.",
      "Aprender uma curiosidade interessante.",
      "Trabalhar na minha autoconfiança.",
    ],
  },
  {
    id: "vida-financeira",
    title: "💸 Vida financeira",
    challenges: [
      "Anotar meus gastos da semana.",
      "Definir uma meta de economia.",
      "Guardar dinheiro para um objetivo.",
      "Organizar minhas finanças.",
      "Evitar compras por impulso.",
      "Planejar minhas próximas compras.",
    ],
  },
  {
    id: "tarefas-divertidas",
    title: "🌸 Tarefas diferentes e divertidas",
    challenges: [
      "Fazer um encontro comigo mesma.",
      "Criar uma playlist para o mês.",
      "Tirar fotos de momentos especiais.",
      "Fazer um mural dos meus sonhos.",
      "Escrever uma carta para meu eu do futuro.",
      "Fazer uma lista de 20 coisas que quero viver.",
      "Reorganizar meu quarto de um jeito novo.",
      "Ter um dia dedicado aos meus hobbies.",
      "Fazer uma surpresa para alguém.",
      "Registrar 3 momentos bons do dia.",
    ],
  },
];

const MISSIONS = [
  { id: "important-task", title: "Concluir uma tarefa importante", xp: 20 },
  { id: "self-care", title: "Fazer meu autocuidado", xp: 10 },
  { id: "study", title: "Estudar por 30 minutos", xp: 15 },
  { id: "organize-room", title: "Organizar meu quarto", xp: 10 },
  { id: "daily-challenge", title: "Cumprir um desafio diário", xp: 10 },
];

const LEVELS = [
  { number: 1, name: "Começando", icon: "🌱", minXp: 0 },
  { number: 2, name: "Evoluindo", icon: "🌷", minXp: 100 },
  { number: 3, name: "Determinada", icon: "✨", minXp: 250 },
  { number: 4, name: "Disciplinada", icon: "🦋", minXp: 500 },
  { number: 5, name: "Imparável", icon: "👑", minXp: 1000 },
];

const ACHIEVEMENTS = [
  { id: "first-step", icon: "🌱", name: "Primeiro passo", description: "Concluir 1 missão" },
  { id: "consistency", icon: "🔥", name: "Consistência", description: "Completar 7 dias seguidos" },
  { id: "dedicated", icon: "💎", name: "Dedicada", description: "Acumular 500 XP" },
  { id: "legend", icon: "👑", name: "Lenda", description: "Completar 50 missões" },
];

const MOTIVATIONAL_QUOTES = [
  "Você não precisa fazer tudo hoje. Só precisa dar o próximo passo.",
  "Pequenos passos, repetidos com carinho, também mudam tudo.",
  "Seu ritmo é válido. Continue construindo um dia de cada vez.",
  "Consistência não é perfeição: é recomeçar com gentileza.",
  "O progresso de hoje merece ser celebrado, mesmo que seja pequeno.",
  "Cuide dos seus planos como cuida de você: com paciência.",
  "Você está mais perto do que estava ontem. Isso já é muito.",
];

const NAV_ITEMS = [
  { id: "home", label: "Início", icon: "⌂" },
  { id: "tasks", label: "Tarefas", icon: "✓" },
  { id: "calendar", label: "Calendário", icon: "▦" },
  { id: "habits", label: "Hábitos", icon: "✿" },
  { id: "challenges", label: "Desafios", icon: "✧" },
  { id: "focus", label: "Foco", icon: "◷" },
  { id: "achievements", label: "Conquistas", icon: "◇" },
  { id: "diary", label: "Diário", icon: "✎" },
  { id: "stats", label: "Estatísticas", icon: "▤" },
];

const ALL_CHALLENGE_IDS = new Set(
  CHALLENGE_CATEGORIES.flatMap((category) =>
    category.challenges.map((_, index) => `${category.id}-${index}`),
  ),
);
const MANUAL_MISSION_IDS = new Set(
  MISSIONS.filter((mission) => mission.id !== "daily-challenge").map((mission) => mission.id),
);
const MISSION_BY_ID = new Map(MISSIONS.map((mission) => [mission.id, mission]));
const app = document.querySelector("#app");

let today = dateKey(new Date());
let activePage = "home";
let selectedDate = today;
let visibleMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let visibleWeekStart = startOfWeek(today);
let calendarView = "month";
let journalDate = today;
let taskSearch = "";
let taskFilter = "all";
let challengeSearch = "";
let editingTaskId = null;
let editingEventId = null;
let storageNotice = "";
let sharedTasks = [];
let sharedStatus = "Carregando a lista compartilhada...";
let sharedBusy = false;

const state = loadState();

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDate(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function addDays(key, amount) {
  const date = parseDate(key);
  date.setDate(date.getDate() + amount);
  return dateKey(date);
}

function startOfWeek(key) {
  const date = parseDate(key);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return dateKey(date);
}

function refreshToday() {
  const currentDay = dateKey(new Date());
  if (currentDay === today) return;
  today = currentDay;
  selectedDate = today;
  visibleMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  renderApp();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function makeId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function emptyState() {
  return {
    tasks: [],
    events: [],
    habits: [],
    challenges: [],
    missionsByDate: {},
    journalByDate: {},
    theme: "light",
    focus: {
      mode: "focus",
      remaining: FOCUS_SECONDS,
      running: false,
      endsAt: null,
      sessions: 0,
    },
  };
}

function normalizeState(saved) {
  const result = emptyState();
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) {
    throw new TypeError("O formato salvo não é válido.");
  }

  if (Array.isArray(saved.tasks)) {
    result.tasks = saved.tasks
      .filter((task) => task && typeof task.title === "string" && task.title.trim())
      .map((task) => ({
        id: String(task.id || makeId()),
        title: task.title.slice(0, 200),
        dueDate: typeof task.dueDate === "string" && isDateKey(task.dueDate) ? task.dueDate : "",
        dueTime: isTime(task.dueTime) ? task.dueTime : "",
        completed: task.completed === true,
        createdAt: typeof task.createdAt === "string" ? task.createdAt : new Date().toISOString(),
        completedAt:
          typeof task.completedAt === "string" && Number.isFinite(Date.parse(task.completedAt))
            ? task.completedAt
            : "",
      }));
  }

  if (Array.isArray(saved.events)) {
    result.events = saved.events
      .filter(
        (event) =>
          event &&
          typeof event.title === "string" &&
          event.title.trim() &&
          typeof event.date === "string" &&
          isDateKey(event.date),
      )
      .map((event) => ({
        id: String(event.id || makeId()),
        title: event.title.slice(0, 120),
        date: event.date,
        time: isTime(event.time) ? event.time : "",
        type: ["compromisso", "prova", "aniversário", "evento"].includes(event.type)
          ? event.type
          : "compromisso",
      }));
  }

  if (Array.isArray(saved.habits)) {
    result.habits = saved.habits
      .filter((habit) => habit && typeof habit.title === "string" && habit.title.trim())
      .map((habit) => ({
        id: String(habit.id || makeId()),
        title: habit.title.slice(0, 80),
        logs: Array.isArray(habit.logs) ? [...new Set(habit.logs.filter(isDateKey))] : [],
      }));
  }

  if (Array.isArray(saved.challenges)) {
    result.challenges = [...new Set(saved.challenges.filter((id) => ALL_CHALLENGE_IDS.has(id)))];
  }

  if (saved.missionsByDate && typeof saved.missionsByDate === "object") {
    for (const [key, missionIds] of Object.entries(saved.missionsByDate)) {
      if (isDateKey(key) && Array.isArray(missionIds)) {
        result.missionsByDate[key] = [
          ...new Set(missionIds.filter((id) => MISSION_BY_ID.has(id))),
        ];
      }
    }
  }

  if (saved.journalByDate && typeof saved.journalByDate === "object") {
    for (const [key, entry] of Object.entries(saved.journalByDate)) {
      if (isDateKey(key) && typeof entry === "string") {
        result.journalByDate[key] = entry.slice(0, 10000);
      }
    }
  }

  result.theme = saved.theme === "dark" ? "dark" : "light";

  if (saved.focus && typeof saved.focus === "object") {
    result.focus = {
      mode: saved.focus.mode === "break" ? "break" : "focus",
      remaining:
        Number.isFinite(saved.focus.remaining) && saved.focus.remaining >= 0
          ? Math.floor(saved.focus.remaining)
          : FOCUS_SECONDS,
      running: saved.focus.running === true && Number.isFinite(saved.focus.endsAt),
      endsAt: Number.isFinite(saved.focus.endsAt) ? saved.focus.endsAt : null,
      sessions:
        Number.isInteger(saved.focus.sessions) && saved.focus.sessions >= 0 ? saved.focus.sessions : 0,
    };
    if (result.focus.running) {
      result.focus.remaining = Math.max(0, Math.ceil((result.focus.endsAt - Date.now()) / 1000));
    }
  }

  return result;
}

function isDateKey(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isTime(value) {
  return typeof value === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return normalizeState(JSON.parse(saved));
    }

    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) {
      const oldProgress = JSON.parse(legacy);
      if (!oldProgress || !Array.isArray(oldProgress.challenges) || !Array.isArray(oldProgress.missions)) {
        throw new TypeError("O progresso anterior não está em um formato válido.");
      }

      const migrated = emptyState();
      migrated.challenges = oldProgress.challenges.filter((id) => ALL_CHALLENGE_IDS.has(id));
      migrated.missionsByDate[today] = oldProgress.missions.filter((id) => MANUAL_MISSION_IDS.has(id));
      if (migrated.challenges.length) {
        migrated.missionsByDate[today].push("daily-challenge");
      }
      return migrated;
    }
  } catch (error) {
    storageNotice = `Não foi possível carregar os dados salvos: ${error.message}`;
  }
  return emptyState();
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    storageNotice = "";
    return true;
  } catch (error) {
    storageNotice = `Não foi possível salvar neste navegador: ${error.message}`;
    return false;
  }
}

function missionIdsForDate(key) {
  return state.missionsByDate[key] ?? [];
}

function toggleMission(missionId) {
  const completedToday = new Set(missionIdsForDate(today));
  if (completedToday.has(missionId)) {
    completedToday.delete(missionId);
  } else {
    completedToday.add(missionId);
  }
  state.missionsByDate[today] = [...completedToday];
  saveState();
  renderApp();
}

function getProgress() {
  const missionRecords = Object.entries(state.missionsByDate).flatMap(([date, ids]) =>
    ids.map((id) => ({ date, id })),
  );
  const totalXp = missionRecords.reduce(
    (total, record) => total + (MISSION_BY_ID.get(record.id)?.xp ?? 0),
    0,
  );
  const activeDays = new Set(
    Object.entries(state.missionsByDate)
      .filter(([, ids]) => ids.length > 0)
      .map(([date]) => date),
  );
  const streak = getCurrentStreak(activeDays);
  const thisMonthPrefix = `${today.slice(0, 7)}-`;
  const monthRecords = missionRecords.filter((record) => record.date.startsWith(thisMonthPrefix));
  let level = LEVELS[0];
  for (const candidate of LEVELS) {
    if (totalXp >= candidate.minXp) level = candidate;
  }
  const nextLevel = LEVELS.find((candidate) => candidate.number === level.number + 1);
  const levelProgress = nextLevel
    ? ((totalXp - level.minXp) / (nextLevel.minXp - level.minXp)) * 100
    : 100;

  return {
    totalXp,
    missionCount: missionRecords.length,
    todayCount: missionIdsForDate(today).length,
    challengeCount: state.challenges.length,
    streak,
    monthCount: monthRecords.length,
    monthXp: monthRecords.reduce(
      (total, record) => total + (MISSION_BY_ID.get(record.id)?.xp ?? 0),
      0,
    ),
    level,
    nextLevel,
    levelProgress,
    activeDays,
  };
}

function getCurrentStreak(activeDays) {
  let cursor = today;
  if (!activeDays.has(cursor)) {
    cursor = addDays(cursor, -1);
  }
  let streak = 0;
  while (activeDays.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

function getUnlockedAchievements(progress) {
  return new Set(
    ACHIEVEMENTS.filter((achievement) => {
      if (achievement.id === "first-step") return progress.missionCount >= 1;
      if (achievement.id === "consistency") return progress.streak >= 7;
      if (achievement.id === "dedicated") return progress.totalXp >= 500;
      if (achievement.id === "legend") return progress.missionCount >= 50;
      return false;
    }).map((achievement) => achievement.id),
  );
}

function formatLongDate(key) {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(parseDate(key));
}

function formatShortDate(key) {
  return new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" }).format(parseDate(key));
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function getDailyQuote() {
  const dayOfYear = Math.floor((parseDate(today) - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
  return MOTIVATIONAL_QUOTES[dayOfYear % MOTIVATIONAL_QUOTES.length];
}

function getPageHeading() {
  const headings = {
    home: ["UM PASSO DE CADA VEZ", "Seu cantinho de organização"],
    tasks: ["ORGANIZE COM LEVEZA", "Minhas tarefas"],
    calendar: ["SEU MÊS, NO SEU RITMO", "Calendário"],
    habits: ["PEQUENOS RITUAIS", "Hábitos"],
    challenges: ["ESCOLHA UMA E VÁ", "Desafios para você"],
    focus: ["UM MOMENTO DE CADA VEZ", "Hora de focar"],
    achievements: ["CADA CONQUISTA CONTA", "Minhas conquistas"],
    diary: ["UM ESPAÇO SÓ SEU", "Meu diário"],
    stats: ["CADA PASSO TAMBÉM CONTA", "Minhas estatísticas"],
  };
  return headings[activePage] ?? headings.home;
}

function renderSidebar() {
  return `
    <aside class="sidebar">
      <a class="brand" href="#home" data-page="home" aria-label="Meu próximo passo, início">
        <span class="brand-mark" aria-hidden="true">✿</span>
        <span><strong>Meu próximo passo</strong><small>planner pessoal</small></span>
      </a>
      <div class="sidebar-caption">SEU ESPAÇO</div>
      <nav class="primary-nav" aria-label="Navegação principal">
        ${NAV_ITEMS.map(
          (item) => `
            <button type="button" class="nav-link${activePage === item.id ? " is-active" : ""}"
              data-page="${item.id}"${activePage === item.id ? ' aria-current="page"' : ""}>
              <span class="nav-icon" aria-hidden="true">${item.icon}</span>
              <span>${item.label}</span>
              ${item.id === "tasks" ? `<span class="nav-count">${state.tasks.filter((task) => !task.completed).length}</span>` : ""}
            </button>
          `,
        ).join("")}
      </nav>
      <div class="sidebar-note">
        <span aria-hidden="true">🌿</span>
        <p>Uma vida mais organizada, um passo de cada vez.</p>
      </div>
      <p class="sidebar-credit">Feito com carinho para você</p>
    </aside>
  `;
}

function renderHeader() {
  if (activePage === "home") {
    return `
      <section class="welcome-block">
        <div>
          <p class="eyebrow">HOJE É ${escapeHtml(formatLongDate(today).toLocaleUpperCase("pt-BR"))}</p>
          <h1>${getGreeting()}, Isabelly!<br /><span>Vamos conquistar mais um dia?</span></h1>
          <p class="welcome-quote">“${escapeHtml(getDailyQuote())}”</p>
        </div>
        <div class="welcome-illustration" aria-hidden="true">🌿</div>
      </section>
    `;
  }
  const [eyebrow, title] = getPageHeading();
  return `
    <section class="page-heading">
      <p class="eyebrow">${escapeHtml(eyebrow)}</p>
      <h1>${escapeHtml(title)}<span>.</span></h1>
      <p class="page-date">${escapeHtml(formatLongDate(today))}</p>
    </section>
  `;
}

function renderHome() {
  const progress = getProgress();
  const pendingTasks = state.tasks.filter((task) => !task.completed);
  const dueToday = pendingTasks.filter((task) => task.dueDate === today);
  const todayEvents = state.events.filter((event) => event.date === today);
  const habitsDone = state.habits.filter((habit) => habit.logs.includes(today)).length;
  const nearestTasks = pendingTasks
    .slice()
    .sort((a, b) => (a.dueDate || "9999-12-31").localeCompare(b.dueDate || "9999-12-31"))
    .slice(0, 4);
  const unlocked = getUnlockedAchievements(progress);

  return `
    <div class="dashboard-grid">
      <section class="panel summary-panel">
        <div class="panel-heading">
          <div><p class="eyebrow">SEU DIA EM EQUILÍBRIO</p><h2>Um passo de cada vez</h2></div>
          <span class="soft-icon" aria-hidden="true">☀</span>
        </div>
        <div class="summary-stats">
          <div class="summary-stat"><strong>${pendingTasks.length}</strong><span>tarefas pendentes</span></div>
          <div class="summary-stat"><strong>${todayEvents.length}</strong><span>compromissos hoje</span></div>
          <div class="summary-stat"><strong>${state.habits.length ? `${habitsDone}/${state.habits.length}` : "0"}</strong><span>hábitos de hoje</span></div>
        </div>
        <div class="quick-actions">
          <button type="button" class="button button-primary" data-page="tasks">＋ Nova tarefa</button>
          <button type="button" class="button button-light" data-page="calendar">▦ Ver calendário</button>
        </div>
      </section>

      <section class="panel level-card">
        <div class="panel-heading">
          <div><p class="eyebrow">SUA JORNADA</p><h2>${progress.level.icon} Nível ${progress.level.number}</h2></div>
          <span class="level-xp">${progress.totalXp} XP</span>
        </div>
        <p class="level-name">${progress.level.name}</p>
        <div class="level-track" role="progressbar" aria-label="Progresso do nível"
          aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(progress.levelProgress)}">
          <span style="width:${progress.levelProgress}%"></span>
        </div>
        <p class="muted small">
          ${progress.nextLevel ? `${progress.nextLevel.minXp - progress.totalXp} XP para ${progress.nextLevel.name}` : "Você alcançou o nível máximo!"}
        </p>
        <div class="streak-note"><span aria-hidden="true">🔥</span> ${progress.streak} ${progress.streak === 1 ? "dia seguido" : "dias seguidos"} em movimento</div>
      </section>

      <section class="panel home-list-panel">
        <div class="panel-heading">
          <div><p class="eyebrow">PARA NÃO ESQUECER</p><h2>Próximas tarefas</h2></div>
          <button type="button" class="text-button" data-page="tasks">Ver todas →</button>
        </div>
        ${
          nearestTasks.length
            ? `<ul class="home-task-list">${nearestTasks
                .map(
                  (task) => `
                    <li>
                      <span class="task-dot" aria-hidden="true"></span>
                      <span class="home-task-title">${escapeHtml(task.title)}</span>
                      <span class="task-due">${task.dueDate ? escapeHtml(formatShortDate(task.dueDate)) : "Sem data"}</span>
                    </li>`,
                )
                .join("")}</ul>`
            : `<div class="empty-state compact"><span aria-hidden="true">☁</span><p>Tudo em dia por aqui.</p></div>`
        }
      </section>

      <section class="panel home-agenda-panel">
        <div class="panel-heading">
          <div><p class="eyebrow">HOJE</p><h2>Minha agenda</h2></div>
          <button type="button" class="text-button" data-page="calendar">Abrir →</button>
        </div>
        ${
          todayEvents.length || dueToday.length
            ? `<ul class="agenda-preview">
                ${todayEvents.map((event) => `<li><span class="agenda-dot event-dot"></span><span>${escapeHtml(event.title)}</span><small>${escapeHtml(event.type)}</small></li>`).join("")}
                ${dueToday.map((task) => `<li><span class="agenda-dot task-agenda-dot"></span><span>${escapeHtml(task.title)}</span><small>tarefa</small></li>`).join("")}
              </ul>`
            : `<div class="empty-state compact"><span aria-hidden="true">☕</span><p>Um espaço livre para você.</p></div>`
        }
      </section>

      <section class="panel home-achievement-panel">
        <div class="panel-heading">
          <div><p class="eyebrow">VOCÊ ESTÁ FLORESCENDO</p><h2>Conquistas</h2></div>
          <button type="button" class="text-button" data-page="achievements">Ver todas →</button>
        </div>
        <div class="achievement-preview">
          ${ACHIEVEMENTS.map(
            (achievement) => `
              <span class="achievement-medal${unlocked.has(achievement.id) ? " is-unlocked" : ""}"
                title="${escapeHtml(achievement.name)}" aria-label="${escapeHtml(achievement.name)}${unlocked.has(achievement.id) ? " conquistada" : " bloqueada"}">
                ${achievement.icon}
              </span>`,
          ).join("")}
        </div>
        <p class="muted small">${progress.missionCount} missões concluídas · ${progress.challengeCount} desafios feitos</p>
      </section>
    </div>
  `;
}

function renderTaskItems() {
  const list = document.querySelector("#personal-task-list");
  const count = document.querySelector("#personal-task-count");
  if (!list || !count) return;

  const query = taskSearch.trim().toLocaleLowerCase("pt-BR");
  const filtered = state.tasks.filter((task) => {
    const matchesText = task.title.toLocaleLowerCase("pt-BR").includes(query);
    const matchesFilter =
      taskFilter === "all" ||
      (taskFilter === "pending" && !task.completed) ||
      (taskFilter === "completed" && task.completed);
    return matchesText && matchesFilter;
  });

  count.textContent = `${filtered.length} ${filtered.length === 1 ? "tarefa" : "tarefas"}`;
  list.innerHTML = filtered.length
    ? filtered
        .map(
          (task) => `
            <li class="personal-task${task.completed ? " is-completed" : ""}">
              <button type="button" class="task-check${task.completed ? " is-checked" : ""}"
                data-action="toggle-task" data-id="${escapeHtml(task.id)}"
                aria-label="${task.completed ? "Reabrir" : "Concluir"} tarefa: ${escapeHtml(task.title)}"
                aria-pressed="${task.completed}">${task.completed ? "✓" : ""}</button>
              <div class="personal-task-copy">
                <span class="personal-task-title">${escapeHtml(task.title)}</span>
                <small>${task.dueDate ? `Prazo: ${escapeHtml(formatShortDate(task.dueDate))}` : "Sem prazo definido"}${task.dueTime ? ` · ${escapeHtml(task.dueTime)}` : ""}</small>
              </div>
              <div class="task-actions">
                <button type="button" class="icon-button" data-action="edit-task" data-id="${escapeHtml(task.id)}" aria-label="Editar ${escapeHtml(task.title)}">✎</button>
                <button type="button" class="icon-button danger" data-action="delete-task" data-id="${escapeHtml(task.id)}" aria-label="Excluir ${escapeHtml(task.title)}">×</button>
              </div>
            </li>`,
        )
        .join("")
    : `<li class="empty-state"><span aria-hidden="true">🌱</span><p>${query || taskFilter !== "all" ? "Nenhuma tarefa encontrada com esse filtro." : "Sua lista está vazia. Comece com um pequeno passo."}</p></li>`;
}

function renderTasksPage() {
  const taskBeingEdited = state.tasks.find((task) => task.id === editingTaskId);
  return `
    <div class="page-stack">
      <section class="panel task-editor-panel">
        <div class="panel-heading">
          <div><p class="eyebrow">${taskBeingEdited ? "AJUSTE SEU PLANO" : "TIRE DA CABEÇA E COLOQUE NO PAPEL"}</p><h2>${taskBeingEdited ? "Editar tarefa" : "Adicionar uma tarefa"}</h2></div>
          <span class="soft-icon" aria-hidden="true">✓</span>
        </div>
        <form id="personal-task-form" class="form-grid task-editor-form">
          <label class="field field-grow">
            <span>O que você precisa fazer?</span>
            <input id="personal-task-title" name="title" type="text" maxlength="200" required
              placeholder="Ex.: estudar para a prova" value="${escapeHtml(taskBeingEdited?.title ?? "")}" />
          </label>
          <label class="field field-date">
            <span>Prazo <small>(opcional)</small></span>
            <input id="personal-task-date" name="dueDate" type="date" value="${escapeHtml(taskBeingEdited?.dueDate ?? "")}" />
          </label>
          <label class="field field-time">
            <span>Horário <small>(opcional)</small></span>
            <input id="personal-task-time" name="dueTime" type="time" value="${escapeHtml(taskBeingEdited?.dueTime ?? "")}" />
          </label>
          <div class="form-actions">
            <button type="submit" class="button button-primary">${taskBeingEdited ? "Salvar alterações" : "Adicionar tarefa"}</button>
            ${taskBeingEdited ? `<button type="button" class="button button-light" data-action="cancel-task-edit">Cancelar</button>` : ""}
          </div>
        </form>
      </section>

      <section class="panel">
        <div class="panel-heading">
          <div><p class="eyebrow">NO SEU RITMO</p><h2>Minha lista</h2></div>
          <span id="personal-task-count" class="count-pill"></span>
        </div>
        <div class="list-controls">
          <label class="search-field"><span aria-hidden="true">⌕</span><input id="task-search" type="search" aria-label="Buscar tarefas" placeholder="Buscar tarefas..." value="${escapeHtml(taskSearch)}" /></label>
          <label class="filter-field"><span class="sr-only">Filtrar tarefas</span>
            <select id="task-filter">
              <option value="all"${taskFilter === "all" ? " selected" : ""}>Todas</option>
              <option value="pending"${taskFilter === "pending" ? " selected" : ""}>Pendentes</option>
              <option value="completed"${taskFilter === "completed" ? " selected" : ""}>Concluídas</option>
            </select>
          </label>
        </div>
        <ul id="personal-task-list" class="personal-task-list"></ul>
        <p class="storage-hint">Suas tarefas pessoais ficam salvas somente neste navegador.</p>
      </section>

      <section class="panel shared-panel">
        <details>
          <summary><span><span class="eyebrow">SUPABASE</span><strong>Lista compartilhada antiga</strong></span><span class="details-chevron">⌄</span></summary>
          <p class="muted small">Esta lista continua compartilhada com quem visita o site. Para tarefas pessoais e editáveis, use a lista acima.</p>
          <form id="shared-task-form" class="inline-form">
            <label class="sr-only" for="shared-task-title">Nova tarefa compartilhada</label>
            <input id="shared-task-title" name="title" maxlength="200" placeholder="Adicionar à lista compartilhada..." required />
            <button class="button button-light" type="submit"${sharedBusy ? " disabled" : ""}>Adicionar</button>
          </form>
          <p class="form-status${sharedStatus.startsWith("Não foi") ? " is-error" : ""}" role="status">${escapeHtml(sharedStatus)}</p>
          <ul class="shared-task-list">
            ${sharedTasks.map((task) => `<li><span>${escapeHtml(task.title)}</span><time>${escapeHtml(formatShortDate(task.created_at.slice(0, 10)))}</time></li>`).join("")}
          </ul>
        </details>
      </section>
    </div>
  `;
}

function getCalendarItems(key) {
  const events = state.events.filter((event) => event.date === key);
  const tasks = state.tasks.filter((task) => task.dueDate === key);
  return { events, tasks };
}

function getAgendaItems(key) {
  const { events, tasks } = getCalendarItems(key);
  return [
    ...events.map((event) => ({ ...event, itemType: "event", itemTime: event.time })),
    ...tasks.map((task) => ({ ...task, itemType: "task", itemTime: task.dueTime })),
  ].sort((a, b) => {
    if (a.itemTime && b.itemTime) return a.itemTime.localeCompare(b.itemTime);
    if (a.itemTime) return -1;
    if (b.itemTime) return 1;
    return a.title.localeCompare(b.title, "pt-BR");
  });
}

function renderCalendarTabs() {
  return `
    <div class="calendar-view-switch" role="group" aria-label="Visualização do calendário">
      ${[
        ["month", "Mês"],
        ["week", "Semana"],
        ["day", "Dia"],
      ].map(([view, label]) => `<button type="button" class="${calendarView === view ? "is-active" : ""}" data-action="calendar-view" data-view="${view}" aria-pressed="${calendarView === view}">${label}</button>`).join("")}
    </div>
  `;
}

function renderCalendarNavigation(title, previousAction, nextAction) {
  return `
    <div class="calendar-toolbar">
      <div><p class="eyebrow">${calendarView === "month" ? "VISÃO DO MÊS" : calendarView === "week" ? "AGENDA SEMANAL" : "AGENDA DO DIA"}</p><h2>${escapeHtml(title)}</h2></div>
      <div class="calendar-nav">
        <button type="button" class="icon-button" data-action="${previousAction}" aria-label="Período anterior">‹</button>
        <button type="button" class="button button-light today-button" data-action="calendar-today">Hoje</button>
        <button type="button" class="icon-button" data-action="${nextAction}" aria-label="Próximo período">›</button>
      </div>
    </div>
  `;
}

function renderAgendaPanel() {
  const eventBeingEdited = state.events.find((event) => event.id === editingEventId);
  const agendaItems = getAgendaItems(selectedDate);
  const agendaRows = agendaItems.map((item) => {
    const isEvent = item.itemType === "event";
    const subtitle = isEvent
      ? item.type
      : `Tarefa${item.completed ? " · concluída" : ""}`;
    return `
      <li class="agenda-item${!isEvent && item.completed ? " is-completed" : ""}">
        <span class="agenda-dot ${isEvent ? "event-dot" : "task-agenda-dot"}"></span>
        <span class="agenda-item-copy"><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(subtitle)}</small></span>
        <time>${escapeHtml(item.itemTime || "—")}</time>
        ${isEvent ? `<button type="button" class="icon-button" data-action="edit-event" data-id="${escapeHtml(item.id)}" aria-label="Editar ${escapeHtml(item.title)}">✎</button><button type="button" class="icon-button danger" data-action="delete-event" data-id="${escapeHtml(item.id)}" aria-label="Excluir ${escapeHtml(item.title)}">×</button>` : ""}
      </li>
    `;
  });

  return `
    <aside class="panel agenda-panel">
        <div class="panel-heading">
          <div><p class="eyebrow">SEU DIA</p><h2>${escapeHtml(formatLongDate(selectedDate))}</h2></div>
          <span class="soft-icon" aria-hidden="true">☼</span>
        </div>
        ${
          agendaRows.length
            ? `<ul class="agenda-list">${agendaRows.join("")}</ul>`
            : `<div class="empty-state compact"><span aria-hidden="true">🌼</span><p>Nenhum compromisso neste dia.</p></div>`
        }
        <form id="event-form" class="event-form">
          <p class="form-section-label">${eventBeingEdited ? "EDITAR COMPROMISSO" : "ADICIONAR À AGENDA"}</p>
          <label class="field"><span>Nome</span><input id="event-title" name="title" maxlength="120" required
            placeholder="Ex.: consulta, prova, aniversário" value="${escapeHtml(eventBeingEdited?.title ?? "")}" /></label>
          <div class="event-form-row">
            <label class="field"><span>Data</span><input id="event-date" name="date" type="date" required value="${escapeHtml(eventBeingEdited?.date ?? selectedDate)}" /></label>
            <label class="field"><span>Horário <small>(opcional)</small></span><input id="event-time" name="time" type="time" value="${escapeHtml(eventBeingEdited?.time ?? "")}" /></label>
          </div>
          <div class="event-form-row">
            <label class="field"><span>Tipo</span><select id="event-type" name="type">
              ${["compromisso", "prova", "aniversário", "evento"].map((type) => `<option value="${type}"${(eventBeingEdited?.type ?? "compromisso") === type ? " selected" : ""}>${type[0].toLocaleUpperCase("pt-BR") + type.slice(1)}</option>`).join("")}
            </select></label>
          </div>
          <div class="form-actions">
            <button type="submit" class="button button-primary">${eventBeingEdited ? "Salvar" : "Adicionar compromisso"}</button>
            ${eventBeingEdited ? `<button type="button" class="button button-light" data-action="cancel-event-edit">Cancelar</button>` : ""}
          </div>
        </form>
    </aside>
  `;
}

function renderCalendarPage() {
  const monthName = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(visibleMonth);
  const weekEnd = addDays(visibleWeekStart, 6);
  const weekTitle = `${formatShortDate(visibleWeekStart)} — ${formatShortDate(weekEnd)}`;
  const dayTitle = formatLongDate(selectedDate);
  const weekdayNames = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

  if (calendarView === "month") {
    const firstDay = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
    const mondayOffset = (firstDay.getDay() + 6) % 7;
    const gridStart = new Date(firstDay);
    gridStart.setDate(firstDay.getDate() - mondayOffset);
    const dayCells = Array.from({ length: 42 }, (_, index) => {
      const date = new Date(gridStart);
      date.setDate(gridStart.getDate() + index);
      const key = dateKey(date);
      const { events, tasks } = getCalendarItems(key);
      const isCurrentMonth = date.getMonth() === visibleMonth.getMonth();
      return `
        <button type="button" class="calendar-day${isCurrentMonth ? "" : " is-outside"}${key === selectedDate ? " is-selected" : ""}${key === today ? " is-today" : ""}"
          data-action="select-date" data-date="${key}" aria-label="${escapeHtml(formatLongDate(key))}${events.length + tasks.length ? `, ${events.length + tasks.length} itens` : ""}"
          aria-pressed="${key === selectedDate}">
          <span class="calendar-day-number">${date.getDate()}</span>
          ${events.length + tasks.length ? `<span class="calendar-dots" aria-hidden="true">${events.length ? '<i class="event-dot"></i>' : ""}${tasks.length ? '<i class="task-agenda-dot"></i>' : ""}</span>` : ""}
        </button>
      `;
    }).join("");

    return `
      <div class="calendar-layout">
        <section class="panel calendar-panel">
          ${renderCalendarNavigation(monthName, "calendar-prev", "calendar-next")}
          ${renderCalendarTabs()}
          <div class="calendar-grid" role="grid" aria-label="${escapeHtml(monthName)}">
            ${weekdayNames.map((day) => `<div class="calendar-weekday" role="columnheader">${day}</div>`).join("")}
            ${dayCells}
          </div>
          <div class="calendar-legend"><span><i class="event-dot"></i> compromissos</span><span><i class="task-agenda-dot"></i> tarefas com prazo</span></div>
        </section>
        ${renderAgendaPanel()}
      </div>
    `;
  }

  if (calendarView === "week") {
    const days = Array.from({ length: 7 }, (_, index) => addDays(visibleWeekStart, index));
    const weekDays = days.map((key) => {
      const date = parseDate(key);
      const entries = getAgendaItems(key);
      return `
        <section class="week-day${key === today ? " is-today" : ""}${key === selectedDate ? " is-selected" : ""}">
          <button type="button" class="week-day-heading" data-action="select-date" data-date="${key}" aria-pressed="${key === selectedDate}">
            <span>${new Intl.DateTimeFormat("pt-BR", { weekday: "short" }).format(date).replace(".", "")}</span>
            <strong>${date.getDate()}</strong>
          </button>
          ${entries.length ? `<ul class="week-day-list">${entries.map((item) => `
            <li class="week-agenda-item${item.itemType === "event" ? " is-event" : " is-task"}${item.completed ? " is-completed" : ""}">
              <time>${escapeHtml(item.itemTime || "—")}</time>
              <span>${escapeHtml(item.title)}</span>
            </li>`).join("")}</ul>` : `<p class="week-day-empty">Sem itens</p>`}
        </section>
      `;
    }).join("");

    return `
      <div class="calendar-layout week-calendar-layout">
        <section class="panel week-calendar-panel">
          ${renderCalendarNavigation(weekTitle, "week-prev", "week-next")}
          ${renderCalendarTabs()}
          <div class="week-agenda-grid" aria-label="Agenda semanal">${weekDays}</div>
          <div class="calendar-legend"><span><i class="event-dot"></i> compromissos</span><span><i class="task-agenda-dot"></i> tarefas</span></div>
        </section>
        ${renderAgendaPanel()}
      </div>
    `;
  }

  return `
    <div class="calendar-layout calendar-day-layout">
      <section class="panel calendar-panel calendar-day-toolbar">
        ${renderCalendarNavigation(dayTitle, "day-prev", "day-next")}
        ${renderCalendarTabs()}
        <p class="muted small">A agenda combina compromissos e tarefas com prazo, organizados pelo horário.</p>
      </section>
      ${renderAgendaPanel()}
    </div>
  `;
}

function habitStreak(habit) {
  const logs = new Set(habit.logs);
  let cursor = logs.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (logs.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

function renderHabitsPage() {
  const weekStart = parseDate(today);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);
    return dateKey(date);
  });
  const completedCheckIns = state.habits.reduce(
    (total, habit) => total + weekDays.filter((key) => habit.logs.includes(key)).length,
    0,
  );
  const totalCheckIns = state.habits.length * weekDays.length;
  const weeklyProgress = totalCheckIns ? Math.round((completedCheckIns / totalCheckIns) * 100) : 0;
  return `
    <div class="page-stack">
      <section class="panel habit-create-panel">
        <div class="panel-heading">
          <div><p class="eyebrow">CONSTÂNCIA COM GENTILEZA</p><h2>Quais hábitos quer cultivar?</h2></div>
          <span class="soft-icon" aria-hidden="true">🌱</span>
        </div>
        <form id="habit-form" class="inline-form">
          <label class="sr-only" for="habit-title">Novo hábito</label>
          <input id="habit-title" name="title" maxlength="80" placeholder="Ex.: beber água, ler, caminhar..." required />
          <button type="submit" class="button button-primary">＋ Adicionar hábito</button>
        </form>
      </section>
      <section class="panel">
        <div class="panel-heading">
          <div><p class="eyebrow">SEUS PEQUENOS RITUAIS</p><h2>Esta semana</h2></div>
          <span class="count-pill">${state.habits.length} ${state.habits.length === 1 ? "hábito" : "hábitos"}</span>
        </div>
        <div class="habit-week-summary">
          <div class="habit-week-summary-copy">
            <strong>${state.habits.length ? `${completedCheckIns}/${totalCheckIns}` : "Comece por um hábito"}</strong>
            <span>${state.habits.length ? "registros da semana" : "e acompanhe seu progresso"}</span>
          </div>
          <div class="habit-progress-track" role="progressbar" aria-label="Progresso geral dos hábitos nesta semana" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${weeklyProgress}">
            <span style="width:${weeklyProgress}%"></span>
          </div>
          <strong class="habit-week-percent">${weeklyProgress}%</strong>
        </div>
        <div class="habit-week-labels"><span>Hábito</span>${weekDays.map((key) => `<span>${new Intl.DateTimeFormat("pt-BR", { weekday: "short" }).format(parseDate(key)).replace(".", "")}<small>${parseDate(key).getDate()}</small></span>`).join("")}<span>Sequência</span><span></span></div>
        ${
          state.habits.length
            ? `<ul class="habit-list">${state.habits.map((habit) => `
              <li class="habit-row">
                <div class="habit-copy">
                  <span class="habit-name">${escapeHtml(habit.title)}</span>
                  <div class="habit-progress-copy">
                    <div class="habit-progress-track" role="progressbar" aria-label="Progresso semanal de ${escapeHtml(habit.title)}" aria-valuemin="0" aria-valuemax="7" aria-valuenow="${weekDays.filter((key) => habit.logs.includes(key)).length}">
                      <span style="width:${(weekDays.filter((key) => habit.logs.includes(key)).length / 7) * 100}%"></span>
                    </div>
                    <small>${weekDays.filter((key) => habit.logs.includes(key)).length}/7</small>
                  </div>
                </div>
                ${weekDays.map((key) => {
                  const done = habit.logs.includes(key);
                  return `<button type="button" class="habit-day${done ? " is-done" : ""}${key === today ? " is-today" : ""}"
                    data-action="toggle-habit" data-id="${escapeHtml(habit.id)}" data-date="${key}"
                    aria-label="${done ? "Desmarcar" : "Marcar"} ${escapeHtml(habit.title)} em ${escapeHtml(formatLongDate(key))}"
                    aria-pressed="${done}">${done ? "✓" : ""}</button>`;
                }).join("")}
                <span class="habit-streak"><span aria-hidden="true">🔥</span> ${habitStreak(habit)}d</span>
                <button type="button" class="icon-button danger" data-action="delete-habit" data-id="${escapeHtml(habit.id)}" aria-label="Excluir hábito ${escapeHtml(habit.title)}">×</button>
              </li>`).join("")}</ul>`
            : `<div class="empty-state"><span aria-hidden="true">🌿</span><p>Adicione um hábito pequeno e possível para começar.</p></div>`
        }
        <p class="storage-hint">Toque em um dia para marcar ou corrigir seu registro. Os dados ficam neste navegador.</p>
      </section>
    </div>
  `;
}

function renderMissionList() {
  const doneToday = new Set(missionIdsForDate(today));
  return `
    <ul class="mission-list">
      ${MISSIONS.map((mission) => {
        const complete = doneToday.has(mission.id);
        const dailyChallenge = mission.id === "daily-challenge";
        return `
          <li class="mission-row">
            <button type="button" class="mission-check${complete ? " is-complete" : ""}"
              data-action="toggle-mission" data-id="${mission.id}"${dailyChallenge ? " disabled" : ""}
              aria-pressed="${complete}" aria-label="${dailyChallenge ? mission.title : `${complete ? "Desmarcar" : "Marcar"} ${mission.title}`}">
              <span class="check-mark">${complete ? "✓" : ""}</span>
              <span class="mission-copy"><strong>${escapeHtml(mission.title)}</strong>${dailyChallenge && !complete ? "<small>Conclua um desafio para marcar automaticamente.</small>" : ""}</span>
              <span class="mission-reward">+${mission.xp} XP</span>
            </button>
          </li>
        `;
      }).join("")}
    </ul>
  `;
}

function renderChallengesPage() {
  const progress = getProgress();
  return `
    <div class="page-stack">
      <section class="panel challenge-progress-panel">
        <div class="challenge-progress-top">
          <div><p class="eyebrow">CADA CONQUISTA CONTA</p><h2>Meu progresso de hoje ✨</h2></div>
          <div class="today-progress-count"><strong>${progress.todayCount}/5</strong><span>missões</span></div>
        </div>
        <div class="level-track" role="progressbar" aria-label="Missões de hoje concluídas" aria-valuemin="0" aria-valuemax="5" aria-valuenow="${progress.todayCount}">
          <span style="width:${(progress.todayCount / MISSIONS.length) * 100}%"></span>
        </div>
        <div class="progress-meta"><span>${progress.totalXp} XP acumulados</span><span>${progress.challengeCount}/42 desafios concluídos</span></div>
        ${renderMissionList()}
      </section>
      <section class="panel challenge-catalog-panel">
        <div class="panel-heading">
          <div><p class="eyebrow">IDEIAS PARA VOCÊ</p><h2>Escolha uma e vá</h2></div>
          <span class="count-pill">${progress.challengeCount}/42 feitos</span>
        </div>
        <label class="search-field challenge-search"><span aria-hidden="true">⌕</span>
          <input id="challenge-search" type="search" aria-label="Buscar desafios" placeholder="Buscar desafios..." value="${escapeHtml(challengeSearch)}" />
        </label>
        <div id="challenge-categories" class="challenge-categories"></div>
        <p class="storage-hint">Marque os desafios concluídos. O progresso fica salvo neste navegador.</p>
      </section>
    </div>
  `;
}

function renderChallengeCategories() {
  const container = document.querySelector("#challenge-categories");
  if (!container) return;
  const query = challengeSearch.trim().toLocaleLowerCase("pt-BR");
  const categories = CHALLENGE_CATEGORIES.map((category) => ({
    ...category,
    filtered: category.challenges
      .map((title, index) => ({ title, id: `${category.id}-${index}` }))
      .filter((challenge) => challenge.title.toLocaleLowerCase("pt-BR").includes(query)),
  })).filter((category) => category.filtered.length);

  container.innerHTML = categories.length
    ? categories
        .map((category) => `
          <section class="category-card" aria-label="${escapeHtml(category.title)}">
            <div class="category-heading"><h3>${escapeHtml(category.title)}</h3>
              <span class="category-count">${category.challenges.reduce((total, _, index) => total + (state.challenges.includes(`${category.id}-${index}`) ? 1 : 0), 0)}/${category.challenges.length}</span>
            </div>
            <ul class="challenge-list">${category.filtered.map((challenge) => {
              const complete = state.challenges.includes(challenge.id);
              return `<li><label class="challenge-item${complete ? " is-completed" : ""}">
                <input type="checkbox" data-action="toggle-challenge" data-id="${challenge.id}"${complete ? " checked" : ""} />
                <span>${escapeHtml(challenge.title)}</span></label></li>`;
            }).join("")}</ul>
          </section>`)
        .join("")
    : `<div class="empty-state compact"><span aria-hidden="true">⌕</span><p>Nenhum desafio encontrado.</p></div>`;
}

function renderFocusPage() {
  const focus = state.focus;
  const duration = focus.mode === "focus" ? FOCUS_SECONDS : BREAK_SECONDS;
  const progress = Math.max(0, Math.min(100, (focus.remaining / duration) * 100));
  return `
    <div class="focus-layout">
      <section class="panel focus-panel">
        <p class="eyebrow">UM MOMENTO DE CADA VEZ</p>
        <div class="focus-mode-switch">
          <span class="${focus.mode === "focus" ? "is-current" : ""}">Foco</span>
          <span class="${focus.mode === "break" ? "is-current" : ""}">Pausa</span>
        </div>
        <div class="timer-ring" style="--timer-progress:${progress}%">
          <div class="timer-face"><span id="focus-time">${formatTimer(focus.remaining)}</span><small>${focus.mode === "focus" ? "minutos de foco" : "minutos de pausa"}</small></div>
        </div>
        <p class="focus-guidance">${focus.mode === "focus" ? "Respire fundo e escolha uma coisa para fazer." : "Você merece uma pausa. Alongue-se e tome uma água."}</p>
        <div class="timer-actions">
          <button type="button" class="button button-primary timer-main-action" data-action="toggle-timer">${focus.running ? "Pausar" : focus.remaining === duration ? "Começar a focar" : "Continuar"}</button>
          <button type="button" class="button button-light" data-action="reset-timer">Reiniciar</button>
        </div>
      </section>
      <aside class="panel focus-side-panel">
        <div class="focus-decoration" aria-hidden="true">🍵</div>
        <p class="eyebrow">SESSÕES CONCLUÍDAS</p>
        <strong class="session-count">${focus.sessions}</strong>
        <p class="muted">Cada intervalo de foco é uma pequena vitória.</p>
        <div class="focus-tip"><strong>Uma dica gentil</strong><p>Silencie as notificações, deixe água por perto e permita-se focar em uma tarefa de cada vez.</p></div>
      </aside>
    </div>
  `;
}

function formatTimer(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function renderAchievementsPage() {
  const progress = getProgress();
  const unlocked = getUnlockedAchievements(progress);
  const missionsToNext = Math.max(0, 50 - progress.missionCount);
  return `
    <div class="page-stack">
      <section class="panel achievement-hero">
        <div class="achievement-level-icon" aria-hidden="true">${progress.level.icon}</div>
        <div class="achievement-level-copy">
          <p class="eyebrow">SEU NÍVEL ATUAL</p>
          <h2>Nível ${progress.level.number} · ${escapeHtml(progress.level.name)}</h2>
          <p>${progress.totalXp} XP conquistados até agora</p>
          <div class="level-track" role="progressbar" aria-label="Progresso do nível" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(progress.levelProgress)}"><span style="width:${progress.levelProgress}%"></span></div>
          <small>${progress.nextLevel ? `${progress.nextLevel.minXp - progress.totalXp} XP para o próximo nível` : "Nível máximo alcançado! 🌟"}</small>
        </div>
      </section>

      <section class="panel">
        <div class="panel-heading">
          <div><p class="eyebrow">MEDALHAS ESPECIAIS</p><h2>Minhas conquistas</h2></div>
          <span class="count-pill">${unlocked.size}/${ACHIEVEMENTS.length} conquistadas</span>
        </div>
        <div class="achievement-grid">
          ${ACHIEVEMENTS.map((achievement) => {
            const earned = unlocked.has(achievement.id);
            return `<article class="achievement-card${earned ? " is-earned" : ""}">
              <span class="achievement-icon" aria-hidden="true">${achievement.icon}</span>
              <div><h3>${escapeHtml(achievement.name)}</h3><p>${escapeHtml(achievement.description)}</p><small>${earned ? "Conquistada ✨" : "Continue no seu ritmo"}</small></div>
              <span class="achievement-lock" aria-label="${earned ? "Desbloqueada" : "Bloqueada"}">${earned ? "✓" : "· · ·"}</span>
            </article>`;
          }).join("")}
        </div>
      </section>

      <section class="panel level-list-panel">
        <div class="panel-heading"><div><p class="eyebrow">CRESCENDO UM POUQUINHO A CADA DIA</p><h2>Sua jornada de níveis</h2></div></div>
        <ol class="level-list">${LEVELS.map((level) => `
          <li class="level-list-item${level.number === progress.level.number ? " is-current" : ""}${level.number < progress.level.number ? " is-past" : ""}">
            <span class="level-list-icon">${level.icon}</span><span><strong>Nível ${level.number} — ${escapeHtml(level.name)}</strong><small>${level.minXp} XP${level.number === progress.level.number ? " · você está aqui" : ""}</small></span>
          </li>`).join("")}</ol>
      </section>

      <section class="panel monthly-summary">
        <p class="eyebrow">UM OLHAR COM CARINHO</p><h2>Seu resumo de ${escapeHtml(new Intl.DateTimeFormat("pt-BR", { month: "long" }).format(parseDate(today)))} 🌸</h2>
        <div class="summary-stats">
          <div class="summary-stat"><strong>${progress.monthCount}</strong><span>missões concluídas</span></div>
          <div class="summary-stat"><strong>${progress.monthXp}</strong><span>XP conquistados</span></div>
          <div class="summary-stat"><strong>${progress.streak}</strong><span>dias de sequência</span></div>
        </div>
        <p class="muted small">${missionsToNext ? `${missionsToNext} missões para alcançar a medalha Lenda.` : "Você já conquistou a medalha Lenda!"}</p>
      </section>
      <p class="storage-hint">Conquistas e níveis são calculados a partir das missões que você registra diariamente neste navegador.</p>
    </div>
  `;
}

function getWeeklyStats() {
  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(startOfWeek(today), index));
  const weekDaySet = new Set(weekDays);
  const tasksCompleted = state.tasks.filter(
    (task) => task.completedAt && weekDaySet.has(task.completedAt.slice(0, 10)),
  );
  const tasksInScope = state.tasks.filter((task) => {
    const createdDate = task.createdAt.slice(0, 10);
    const completedDate = task.completedAt.slice(0, 10);
    return (
      weekDaySet.has(createdDate) ||
      weekDaySet.has(task.dueDate) ||
      weekDaySet.has(completedDate)
    );
  });
  return {
    tasksCompleted,
    tasksInScope,
    completionRate: tasksInScope.length
      ? Math.round((tasksCompleted.length / tasksInScope.length) * 100)
      : 0,
  };
}

function renderDiaryPage() {
  const entry = state.journalByDate[journalDate] ?? "";
  return `
    <div class="page-stack">
      <section class="panel diary-panel">
        <div class="panel-heading">
          <div><p class="eyebrow">ESCREVA SEM PRESSA</p><h2>Como foi o seu dia?</h2></div>
          <span class="soft-icon" aria-hidden="true">✎</span>
        </div>
        <form id="journal-form" class="journal-form">
          <label class="field" for="journal-date"><span>Data do registro</span>
            <input id="journal-date" name="date" type="date" value="${escapeHtml(journalDate)}" required />
          </label>
          <label class="field" for="journal-entry"><span>O que você gostaria de guardar?</span>
            <textarea id="journal-entry" name="entry" maxlength="10000" rows="12" placeholder="Registre pensamentos, sentimentos, pequenas vitórias ou objetivos...">${escapeHtml(entry)}</textarea>
          </label>
          <div class="journal-footer">
            <p class="storage-hint">Seu diário fica salvo somente neste navegador.</p>
            <button type="submit" class="button button-primary">Salvar registro</button>
          </div>
        </form>
      </section>
      <section class="panel journal-history">
        <div class="panel-heading">
          <div><p class="eyebrow">SUAS MEMÓRIAS</p><h2>Registros anteriores</h2></div>
          <span class="count-pill">${Object.keys(state.journalByDate).length} ${Object.keys(state.journalByDate).length === 1 ? "registro" : "registros"}</span>
        </div>
        ${
          Object.keys(state.journalByDate).length
            ? `<ul class="journal-entry-list">${Object.entries(state.journalByDate)
                .sort(([a], [b]) => b.localeCompare(a))
                .map(([key, text]) => `<li><button type="button" class="journal-entry-link" data-action="journal-date" data-date="${key}"><time>${escapeHtml(formatLongDate(key))}</time><span>${escapeHtml(text.replace(/\s+/g, " ").slice(0, 160))}${text.length > 160 ? "…" : ""}</span></button></li>`)
                .join("")}</ul>`
            : `<div class="empty-state compact"><span aria-hidden="true">🌿</span><p>Seu primeiro registro pode começar com uma frase.</p></div>`
        }
      </section>
    </div>
  `;
}

function renderStatsPage() {
  const weekly = getWeeklyStats();
  const monthPrefix = `${today.slice(0, 7)}-`;
  const monthlyTasks = state.tasks.filter(
    (task) => task.completedAt && task.completedAt.slice(0, 10).startsWith(monthPrefix),
  );
  const firstDay = new Date(`${monthPrefix}01T00:00:00`);
  const daysInMonth = new Date(firstDay.getFullYear(), firstDay.getMonth() + 1, 0).getDate();
  const firstWeekdayOffset = (firstDay.getDay() + 6) % 7;
  const weekCount = Math.ceil((firstWeekdayOffset + daysInMonth) / 7);
  const monthWeeks = Array.from({ length: weekCount }, (_, index) => {
    const bucketStart = new Date(firstDay);
    bucketStart.setDate(1 - firstWeekdayOffset + index * 7);
    const bucketKeys = Array.from({ length: 7 }, (_, dayIndex) => {
      const date = new Date(bucketStart);
      date.setDate(bucketStart.getDate() + dayIndex);
      return dateKey(date);
    }).filter((key) => key.startsWith(monthPrefix));
    const count = monthlyTasks.filter((task) => bucketKeys.includes(task.completedAt.slice(0, 10))).length;
    return { label: `Sem. ${index + 1}`, count };
  });
  const maxMonthlyCount = Math.max(1, ...monthWeeks.map((week) => week.count));
  const monthName = new Intl.DateTimeFormat("pt-BR", { month: "long" }).format(parseDate(today));

  return `
    <div class="page-stack">
      <section class="stats-summary-grid">
        <article class="panel stats-summary-card">
          <p class="eyebrow">ESTA SEMANA</p>
          <strong>${weekly.tasksCompleted.length}</strong>
          <span>tarefas concluídas</span>
        </article>
        <article class="panel stats-summary-card">
          <p class="eyebrow">RITMO DA SEMANA</p>
          <strong>${weekly.completionRate}%</strong>
          <span>taxa de conclusão</span>
        </article>
        <article class="panel stats-summary-card">
          <p class="eyebrow">NESTE MÊS</p>
          <strong>${monthlyTasks.length}</strong>
          <span>tarefas concluídas</span>
        </article>
      </section>
      <section class="panel monthly-evolution-panel">
        <div class="panel-heading">
          <div><p class="eyebrow">SEU CAMINHO, DIA APÓS DIA</p><h2>Evolução de ${escapeHtml(monthName)}</h2></div>
          <span class="count-pill">${monthlyTasks.length} ${monthlyTasks.length === 1 ? "tarefa" : "tarefas"}</span>
        </div>
        <div class="monthly-evolution-chart" role="img" aria-label="Tarefas concluídas por semana em ${escapeHtml(monthName)}">
          ${monthWeeks.map((week) => `
            <div class="monthly-evolution-column">
              <span class="monthly-evolution-count">${week.count}</span>
              <div class="monthly-evolution-track"><span style="height:${week.count ? Math.max(8, (week.count / maxMonthlyCount) * 100) : 0}%"></span></div>
              <span class="monthly-evolution-label">${week.label}</span>
            </div>
          `).join("")}
        </div>
        <p class="storage-hint">O gráfico considera a data em que cada tarefa foi concluída. Conclusões antigas sem data de registro não são estimadas.</p>
      </section>
      <section class="panel">
        <div class="panel-heading"><div><p class="eyebrow">RESUMO DA SEMANA</p><h2>Seus próximos passos</h2></div></div>
        <div class="stats-weekly-details">
          <span>${weekly.tasksCompleted.length} concluídas</span>
          <span>${weekly.tasksInScope.length} tarefas consideradas</span>
          <div class="habit-progress-track" role="progressbar" aria-label="Taxa de conclusão da semana" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${weekly.completionRate}">
            <span style="width:${weekly.completionRate}%"></span>
          </div>
        </div>
      </section>
    </div>
  `;
}

function renderContent() {
  if (activePage === "tasks") return renderTasksPage();
  if (activePage === "calendar") return renderCalendarPage();
  if (activePage === "habits") return renderHabitsPage();
  if (activePage === "challenges") return renderChallengesPage();
  if (activePage === "focus") return renderFocusPage();
  if (activePage === "achievements") return renderAchievementsPage();
  if (activePage === "diary") return renderDiaryPage();
  if (activePage === "stats") return renderStatsPage();
  return renderHome();
}

function renderApp() {
  const [eyebrow, title] = getPageHeading();
  document.documentElement.dataset.theme = state.theme;
  app.innerHTML = `
    <div class="planner-layout">
      ${renderSidebar()}
      <div class="main-column">
        <header class="topbar">
          <span class="topbar-date">${escapeHtml(formatLongDate(today))}</span>
          <div class="topbar-actions">
            <button type="button" class="theme-toggle" data-action="toggle-theme" aria-label="Ativar tema ${state.theme === "dark" ? "claro" : "escuro"}" aria-pressed="${state.theme === "dark"}">${state.theme === "dark" ? "☀" : "☾"}</button>
            <span class="topbar-profile"><span class="profile-avatar">I</span> Isabelly</span>
          </div>
        </header>
        <main class="main-content">
          ${renderHeader()}
          ${activePage === "home" ? renderHome() : `<section class="page-content" aria-label="${escapeHtml(title)}">${renderContent()}</section>`}
          ${storageNotice ? `<p class="global-notice is-error" role="alert">${escapeHtml(storageNotice)}</p>` : ""}
          <footer class="page-footer">Uma vida mais organizada, um passo de cada vez. <span aria-hidden="true">🌿</span></footer>
        </main>
      </div>
    </div>
  `;
  renderTaskItems();
  renderChallengeCategories();
}

function updateTimerDisplay() {
  const focus = state.focus;
  const time = document.querySelector("#focus-time");
  const ring = document.querySelector(".timer-ring");
  const duration = focus.mode === "focus" ? FOCUS_SECONDS : BREAK_SECONDS;
  if (time) time.textContent = formatTimer(focus.remaining);
  if (ring) ring.style.setProperty("--timer-progress", `${Math.max(0, Math.min(100, (focus.remaining / duration) * 100))}%`);
}

function finishTimerPhase() {
  if (state.focus.mode === "focus") {
    state.focus.sessions += 1;
    state.focus.mode = "break";
    state.focus.remaining = BREAK_SECONDS;
  } else {
    state.focus.mode = "focus";
    state.focus.remaining = FOCUS_SECONDS;
  }
  state.focus.running = false;
  state.focus.endsAt = null;
  saveState();
  renderApp();
}

function startTimer() {
  if (state.focus.remaining <= 0) {
    state.focus.remaining = state.focus.mode === "focus" ? FOCUS_SECONDS : BREAK_SECONDS;
  }
  state.focus.running = true;
  state.focus.endsAt = Date.now() + state.focus.remaining * 1000;
  saveState();
  renderApp();
}

function pauseTimer() {
  state.focus.remaining = Math.max(0, Math.ceil((state.focus.endsAt - Date.now()) / 1000));
  state.focus.running = false;
  state.focus.endsAt = null;
  saveState();
  renderApp();
}

function tickTimer() {
  if (!state.focus.running) return;
  state.focus.remaining = Math.max(0, Math.ceil((state.focus.endsAt - Date.now()) / 1000));
  if (state.focus.remaining === 0) {
    finishTimerPhase();
    return;
  }
  updateTimerDisplay();
}

async function loadSharedTasks() {
  try {
    const { data, error } = await supabase
      .from("tasks")
      .select("id, title, created_at")
      .order("created_at", { ascending: false });
    if (error) throw error;
    sharedTasks = data ?? [];
    sharedStatus = sharedTasks.length ? "" : "A lista compartilhada está vazia.";
  } catch (error) {
    sharedStatus = `Não foi possível carregar a lista compartilhada: ${error.message}`;
  }
  if (activePage === "tasks") renderApp();
}

function setActivePage(page) {
  if (!NAV_ITEMS.some((item) => item.id === page)) return;
  activePage = page;
  renderApp();
  if (page === "tasks") loadSharedTasks();
}

app.addEventListener("input", (event) => {
  if (event.target.id === "task-search") {
    taskSearch = event.target.value;
    renderTaskItems();
  }
  if (event.target.id === "challenge-search") {
    challengeSearch = event.target.value;
    renderChallengeCategories();
  }
});

app.addEventListener("change", (event) => {
  if (event.target.id === "task-filter") {
    taskFilter = event.target.value;
    renderTaskItems();
  }
  if (event.target.id === "journal-date") {
    journalDate = isDateKey(event.target.value) ? event.target.value : today;
    renderApp();
  }
  if (event.target.matches('[data-action="toggle-challenge"]')) {
    const { id } = event.target.dataset;
    if (event.target.checked && !state.challenges.includes(id)) {
      state.challenges.push(id);
      const dailyMissions = new Set(missionIdsForDate(today));
      dailyMissions.add("daily-challenge");
      state.missionsByDate[today] = [...dailyMissions];
    } else {
      state.challenges = state.challenges.filter((challengeId) => challengeId !== id);
    }
    saveState();
    renderApp();
  }
});

app.addEventListener("click", (event) => {
  const pageButton = event.target.closest("[data-page]");
  if (pageButton) {
    event.preventDefault();
    setActivePage(pageButton.dataset.page);
    return;
  }

  const button = event.target.closest("[data-action]");
  if (!button) return;
  const { action, id } = button.dataset;

  if (action === "toggle-mission") {
    toggleMission(id);
  } else if (action === "toggle-task") {
    const task = state.tasks.find((item) => item.id === id);
    if (task) {
      task.completed = !task.completed;
      task.completedAt = task.completed ? new Date().toISOString() : "";
    }
    saveState();
    renderApp();
  } else if (action === "edit-task") {
    editingTaskId = id;
    renderApp();
    document.querySelector("#personal-task-title")?.focus();
  } else if (action === "cancel-task-edit") {
    editingTaskId = null;
    renderApp();
  } else if (action === "delete-task") {
    if (confirm("Excluir esta tarefa pessoal?")) {
      state.tasks = state.tasks.filter((task) => task.id !== id);
      if (editingTaskId === id) editingTaskId = null;
      saveState();
      renderApp();
    }
  } else if (action === "select-date") {
    selectedDate = button.dataset.date;
    const date = parseDate(selectedDate);
    visibleMonth = new Date(date.getFullYear(), date.getMonth(), 1);
    visibleWeekStart = startOfWeek(selectedDate);
    editingEventId = null;
    renderApp();
  } else if (action === "calendar-prev" || action === "calendar-next") {
    visibleMonth.setMonth(visibleMonth.getMonth() + (action === "calendar-prev" ? -1 : 1));
    renderApp();
  } else if (action === "calendar-view") {
    calendarView = button.dataset.view;
    renderApp();
  } else if (action === "week-prev" || action === "week-next") {
    const direction = action === "week-prev" ? -7 : 7;
    visibleWeekStart = addDays(visibleWeekStart, direction);
    selectedDate = addDays(selectedDate, direction);
    const date = parseDate(selectedDate);
    visibleMonth = new Date(date.getFullYear(), date.getMonth(), 1);
    renderApp();
  } else if (action === "day-prev" || action === "day-next") {
    selectedDate = addDays(selectedDate, action === "day-prev" ? -1 : 1);
    visibleWeekStart = startOfWeek(selectedDate);
    const date = parseDate(selectedDate);
    visibleMonth = new Date(date.getFullYear(), date.getMonth(), 1);
    renderApp();
  } else if (action === "calendar-today") {
    selectedDate = today;
    visibleMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    visibleWeekStart = startOfWeek(today);
    renderApp();
  } else if (action === "delete-event") {
    if (confirm("Excluir este compromisso da agenda?")) {
      state.events = state.events.filter((item) => item.id !== id);
      saveState();
      renderApp();
    }
  } else if (action === "edit-event") {
    editingEventId = id;
    renderApp();
    document.querySelector("#event-title")?.focus();
  } else if (action === "cancel-event-edit") {
    editingEventId = null;
    renderApp();
  } else if (action === "toggle-habit") {
    const habit = state.habits.find((item) => item.id === id);
    if (habit) {
      const key = button.dataset.date;
      habit.logs = habit.logs.includes(key)
        ? habit.logs.filter((logDate) => logDate !== key)
        : [...habit.logs, key].sort();
      saveState();
      renderApp();
    }
  } else if (action === "journal-date") {
    journalDate = button.dataset.date;
    renderApp();
    document.querySelector("#journal-entry")?.focus();
  } else if (action === "toggle-theme") {
    state.theme = state.theme === "dark" ? "light" : "dark";
    saveState();
    renderApp();
  } else if (action === "delete-habit") {
    if (confirm("Excluir este hábito e seus registros?")) {
      state.habits = state.habits.filter((habit) => habit.id !== id);
      saveState();
      renderApp();
    }
  } else if (action === "toggle-timer") {
    if (state.focus.running) pauseTimer();
    else startTimer();
  } else if (action === "reset-timer") {
    state.focus.running = false;
    state.focus.endsAt = null;
    state.focus.remaining = state.focus.mode === "focus" ? FOCUS_SECONDS : BREAK_SECONDS;
    saveState();
    renderApp();
  }
});

app.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.target;

  if (form.id === "personal-task-form") {
    const data = new FormData(form);
    const title = String(data.get("title") ?? "").trim();
    if (!title) return;
    const dueDate = String(data.get("dueDate") ?? "");
    const dueTime = String(data.get("dueTime") ?? "");
    if (dueTime && !dueDate) {
      const dateInput = form.elements.namedItem("dueDate");
      dateInput.setCustomValidity("Informe uma data para associar o horário.");
      dateInput.reportValidity();
      dateInput.setCustomValidity("");
      return;
    }
    if (editingTaskId) {
      const task = state.tasks.find((item) => item.id === editingTaskId);
      if (task) Object.assign(task, { title, dueDate, dueTime });
    } else {
      state.tasks.unshift({ id: makeId(), title, dueDate, dueTime, completed: false, createdAt: new Date().toISOString(), completedAt: "" });
    }
    editingTaskId = null;
    taskSearch = "";
    taskFilter = "all";
    saveState();
    renderApp();
  } else if (form.id === "event-form") {
    const data = new FormData(form);
    const title = String(data.get("title") ?? "").trim();
    const date = String(data.get("date") ?? "");
    const time = String(data.get("time") ?? "");
    const type = String(data.get("type") ?? "compromisso");
    if (!title || !isDateKey(date)) return;
    if (editingEventId) {
      const item = state.events.find((eventItem) => eventItem.id === editingEventId);
      if (item) Object.assign(item, { title, date, time, type });
    } else {
      state.events.push({ id: makeId(), title, date, time, type });
    }
    selectedDate = date;
    visibleMonth = new Date(parseDate(date).getFullYear(), parseDate(date).getMonth(), 1);
    editingEventId = null;
    saveState();
    renderApp();
  } else if (form.id === "journal-form") {
    const data = new FormData(form);
    const date = String(data.get("date") ?? "");
    const entry = String(data.get("entry") ?? "").slice(0, 10000);
    if (!isDateKey(date)) return;
    journalDate = date;
    if (entry.trim()) {
      state.journalByDate[date] = entry;
    } else {
      delete state.journalByDate[date];
    }
    saveState();
    renderApp();
  } else if (form.id === "habit-form") {
    const data = new FormData(form);
    const title = String(data.get("title") ?? "").trim();
    if (!title) return;
    state.habits.push({ id: makeId(), title, logs: [] });
    saveState();
    renderApp();
  } else if (form.id === "shared-task-form") {
    const data = new FormData(form);
    const title = String(data.get("title") ?? "").trim();
    if (!title) return;
    sharedBusy = true;
    sharedStatus = "Salvando tarefa compartilhada...";
    renderApp();
    try {
      const { error } = await supabase.from("tasks").insert({ title });
      if (error) throw error;
      sharedStatus = "Tarefa adicionada à lista compartilhada.";
      await loadSharedTasks();
    } catch (error) {
      sharedStatus = `Não foi possível salvar a tarefa: ${error.message}`;
    } finally {
      sharedBusy = false;
      if (activePage === "tasks") renderApp();
    }
  }
});

renderApp();
loadSharedTasks();
if (state.focus.running && state.focus.remaining === 0) {
  finishTimerPhase();
}
window.setInterval(() => {
  refreshToday();
  tickTimer();
}, 1000);
