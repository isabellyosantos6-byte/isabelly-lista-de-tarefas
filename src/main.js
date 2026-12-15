import "./style.css";
import { supabase } from "./supabaseClient.js";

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

const PROGRESS_STORAGE_KEY = "isabelly-lista:progress:v1";
const allChallengeIds = new Set(
  CHALLENGE_CATEGORIES.flatMap((category) =>
    category.challenges.map((_, index) => `${category.id}-${index}`),
  ),
);
const manualMissionIds = new Set(
  MISSIONS.filter((mission) => mission.id !== "daily-challenge").map((mission) => mission.id),
);

const form = document.querySelector("#task-form");
const titleInput = document.querySelector("#task-title");
const taskList = document.querySelector("#task-list");
const taskCount = document.querySelector("#task-count");
const statusMessage = document.querySelector("#status-message");
const submitButton = form.querySelector('button[type="submit"]');
const missionCount = document.querySelector("#mission-count");
const missionProgress = document.querySelector("#mission-progress");
const missionProgressFill = document.querySelector("#mission-progress-fill");
const xpTotal = document.querySelector("#xp-total");
const challengeProgress = document.querySelector("#challenge-progress");
const progressStatus = document.querySelector("#progress-status");
const missionList = document.querySelector("#mission-list");
const challengeTotal = document.querySelector("#challenge-total");
const challengeCategories = document.querySelector("#challenge-categories");

function setProgressStatus(message = "", isError = false) {
  progressStatus.textContent = message;
  progressStatus.dataset.error = String(isError);
}

function loadProgress() {
  try {
    const savedProgress = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!savedProgress) {
      return { challenges: new Set(), missions: new Set() };
    }

    const parsedProgress = JSON.parse(savedProgress);
    if (
      !parsedProgress ||
      typeof parsedProgress !== "object" ||
      Array.isArray(parsedProgress) ||
      !Array.isArray(parsedProgress.challenges) ||
      !Array.isArray(parsedProgress.missions)
    ) {
      throw new TypeError("O formato salvo não é válido.");
    }

    return {
      challenges: new Set(parsedProgress.challenges.filter((id) => allChallengeIds.has(id))),
      missions: new Set(parsedProgress.missions.filter((id) => manualMissionIds.has(id))),
    };
  } catch (error) {
    setProgressStatus(`Não foi possível carregar seu progresso: ${error.message}`, true);
    return { challenges: new Set(), missions: new Set() };
  }
}

const progress = loadProgress();

function saveProgress() {
  try {
    localStorage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        challenges: [...progress.challenges],
        missions: [...progress.missions],
      }),
    );
    setProgressStatus("Seu progresso foi salvo neste navegador.");
  } catch (error) {
    setProgressStatus(`Não foi possível salvar seu progresso: ${error.message}`, true);
  }
}

function renderProgress() {
  const completedMissions = new Set(progress.missions);
  if (progress.challenges.size > 0) {
    completedMissions.add("daily-challenge");
  }

  const completedCount = completedMissions.size;
  const completedXp = MISSIONS.reduce(
    (total, mission) => total + (completedMissions.has(mission.id) ? mission.xp : 0),
    0,
  );
  const percentComplete = (completedCount / MISSIONS.length) * 100;

  missionCount.textContent = `${completedCount}/${MISSIONS.length}`;
  missionProgress.setAttribute("aria-valuenow", String(completedCount));
  missionProgressFill.style.width = `${percentComplete}%`;
  xpTotal.textContent = `${completedXp} XP conquistados`;
  challengeProgress.textContent = `${progress.challenges.size} desafios concluídos`;
  missionList.replaceChildren();

  for (const mission of MISSIONS) {
    const isDailyChallenge = mission.id === "daily-challenge";
    const isCompleted = completedMissions.has(mission.id);
    const item = document.createElement("li");
    item.className = "mission-item";

    const button = document.createElement("button");
    button.type = "button";
    button.className = `mission-toggle${isCompleted ? " is-completed" : ""}`;
    button.setAttribute("aria-pressed", String(isCompleted));
    button.setAttribute(
      "aria-label",
      isDailyChallenge
        ? `${mission.title}: ${isCompleted ? "concluída" : "conclua um desafio do catálogo"}`
        : `${isCompleted ? "Desmarcar" : "Marcar"} missão: ${mission.title}`,
    );
    button.disabled = isDailyChallenge;

    const marker = document.createElement("span");
    marker.className = "mission-marker";
    marker.setAttribute("aria-hidden", "true");
    marker.textContent = isCompleted ? "✓" : "";

    const title = document.createElement("span");
    title.className = "mission-title";
    title.textContent = mission.title;

    const xp = document.createElement("span");
    xp.className = "mission-xp";
    xp.textContent = `+${mission.xp} XP`;

    button.append(marker, title, xp);
    item.append(button);

    if (isDailyChallenge && !isCompleted) {
      const hint = document.createElement("span");
      hint.className = "mission-hint";
      hint.textContent = "Conclua qualquer desafio do catálogo para liberar esta missão.";
      item.append(hint);
    }

    if (!isDailyChallenge) {
      button.addEventListener("click", () => {
        if (progress.missions.has(mission.id)) {
          progress.missions.delete(mission.id);
        } else {
          progress.missions.add(mission.id);
        }

        saveProgress();
        renderProgress();
      });
    }

    missionList.append(item);
  }
}

function renderChallenges() {
  const totalChallenges = allChallengeIds.size;
  challengeTotal.textContent = `${totalChallenges} desafios`;
  challengeCategories.replaceChildren();

  CHALLENGE_CATEGORIES.forEach((category) => {
    const card = document.createElement("section");
    card.className = "category-card";
    card.setAttribute("aria-labelledby", `category-${category.id}`);

    const heading = document.createElement("div");
    heading.className = "category-heading";

    const title = document.createElement("h3");
    title.id = `category-${category.id}`;
    title.textContent = category.title;

    const completedInCategory = category.challenges.reduce(
      (count, _, index) => count + (progress.challenges.has(`${category.id}-${index}`) ? 1 : 0),
      0,
    );
    const count = document.createElement("span");
    count.className = "category-count";
    count.textContent = `${completedInCategory}/${category.challenges.length}`;
    heading.append(title, count);

    const list = document.createElement("ul");
    list.className = "challenge-list";

    category.challenges.forEach((challenge, index) => {
      const challengeId = `${category.id}-${index}`;
      const item = document.createElement("li");
      const label = document.createElement("label");
      const isCompleted = progress.challenges.has(challengeId);
      label.className = `challenge-item${isCompleted ? " is-completed" : ""}`;

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = isCompleted;
      checkbox.setAttribute("aria-label", challenge);
      checkbox.addEventListener("change", () => {
        if (checkbox.checked) {
          progress.challenges.add(challengeId);
        } else {
          progress.challenges.delete(challengeId);
        }

        saveProgress();
        renderChallenges();
        renderProgress();
      });

      const text = document.createElement("span");
      text.textContent = challenge;
      label.append(checkbox, text);
      item.append(label);
      list.append(item);
    });

    card.append(heading, list);
    challengeCategories.append(card);
  });
}

function setStatus(message = "", isError = false) {
  statusMessage.textContent = message;
  statusMessage.dataset.error = String(isError);
}

function renderTasks(tasks) {
  taskList.replaceChildren();

  for (const task of tasks) {
    const item = document.createElement("li");
    item.className = "task-item";

    const marker = document.createElement("span");
    marker.className = "task-marker";
    marker.setAttribute("aria-hidden", "true");

    const title = document.createElement("span");
    title.textContent = task.title;

    const date = document.createElement("time");
    date.dateTime = task.created_at;
    date.textContent = new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "short",
    }).format(new Date(task.created_at));

    item.append(marker, title, date);
    taskList.append(item);
  }

  taskCount.textContent = `${tasks.length} ${tasks.length === 1 ? "tarefa" : "tarefas"}`;
  if (tasks.length === 0) {
    setStatus("Sua lista está vazia. Adicione a primeira tarefa!");
  } else {
    setStatus();
  }
}

async function loadTasks() {
  setStatus("Carregando suas tarefas...");
  const { data, error } = await supabase
    .from("tasks")
    .select("id, title, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    setStatus(`Não foi possível carregar as tarefas: ${error.message}`, true);
    return;
  }

  renderTasks(data);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = titleInput.value.trim();

  if (!title) {
    titleInput.focus();
    return;
  }

  submitButton.disabled = true;
  setStatus("Salvando tarefa...");

  const { error } = await supabase.from("tasks").insert({ title });
  submitButton.disabled = false;

  if (error) {
    setStatus(`Não foi possível salvar a tarefa: ${error.message}`, true);
    return;
  }

  form.reset();
  titleInput.focus();
  await loadTasks();
});

renderChallenges();
renderProgress();
loadTasks();
