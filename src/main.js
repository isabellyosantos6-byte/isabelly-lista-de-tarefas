import "./style.css";
import { supabase } from "./supabaseClient.js";

const form = document.querySelector("#task-form");
const titleInput = document.querySelector("#task-title");
const taskList = document.querySelector("#task-list");
const taskCount = document.querySelector("#task-count");
const statusMessage = document.querySelector("#status-message");
const submitButton = form.querySelector('button[type="submit"]');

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

loadTasks();
