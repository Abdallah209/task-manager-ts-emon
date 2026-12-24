type TaskStatus = "todo" | "in-progress" | "completed";
type KanbanPriority = "low" | "medium" | "high";

interface Task {
  id: number;
  title: string;
  description: string;
  priority: TaskPriority;
  dueDate: string;
  status: TaskStatus;
  createdAt: string;
}

const STORAGE_KEY = "kanban_tasks_ts";

let tasks: Task[] = loadTasks();
let editingTaskId: number | null = null;

// DOM Elements
const openModalBtn = document.getElementById("open-modal-btn") as HTMLButtonElement;
const closeModalBtn = document.getElementById("close-modal-btn") as HTMLButtonElement;
const cancelModalBtn = document.getElementById("cancel-modal-btn") as HTMLButtonElement;
const clearAllBtn = document.getElementById("clear-all-btn") as HTMLButtonElement;
const modalOverlay = document.getElementById("task-modal") as HTMLDivElement;
const modalTitle = document.getElementById("modal-title") as HTMLHeadingElement;
const submitBtn = document.getElementById("submit-task-btn") as HTMLButtonElement;

const taskForm = document.getElementById("task-form") as HTMLFormElement;
const titleInput = document.getElementById("task-title") as HTMLInputElement;
const prioritySelect = document.getElementById("task-priority") as HTMLSelectElement;
const dueDateInput = document.getElementById("task-due-date") as HTMLInputElement;
const descriptionInput = document.getElementById("task-description") as HTMLTextAreaElement;
const charCountSpan = document.getElementById("char-count") as HTMLSpanElement;

function loadTasks(): Task[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as Task[];
  } catch {
    return [];
  }
}

function saveTasks(): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function getNextId(): number {
  if (tasks.length === 0) return 1;
  return Math.max(...tasks.map((t) => t.id)) + 1;
}

function formatTaskCode(id: number): string {
  return `#${String(id).padStart(3, "0")}`;
}

function formatShortDate(dateStr: string): string {
  if (!dateStr) return "No date";
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function isTaskOverdue(task: Task): boolean {
  if (!task.dueDate || task.status === "completed") return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(task.dueDate + "T00:00:00");
  return due <= today;
}

function openModal(taskToEdit?: Task): void {
  modalOverlay.classList.remove("hidden");

  if (taskToEdit) {
    editingTaskId = taskToEdit.id;
    modalTitle.textContent = "Edit Task";
    submitBtn.innerHTML = `<i class="fa-solid fa-floppy-disk"></i> Save Changes`;
    titleInput.value = taskToEdit.title;
    prioritySelect.value = taskToEdit.priority;
    dueDateInput.value = taskToEdit.dueDate;
    descriptionInput.value = taskToEdit.description;
  } else {
    editingTaskId = null;
    modalTitle.textContent = "Create New Task";
    submitBtn.innerHTML = `<i class="fa-solid fa-plus"></i> Add Task`;
    taskForm.reset();
    prioritySelect.value = "medium";
  }

  charCountSpan.textContent = String(descriptionInput.value.length);
  titleInput.focus();
}

function closeModal(): void {
  modalOverlay.classList.add("hidden");
  editingTaskId = null;
  taskForm.reset();
  charCountSpan.textContent = "0";
}

function createEmptyState(): string {
  return `
    <div class="empty-state">
      <i class="fa-regular fa-folder-open"></i>
      <p>No tasks yet</p>
      <span>Click + to add one</span>
    </div>
  `;
}

function createTaskCard(task: Task): HTMLDivElement {
  const card = document.createElement("div");
  const overdue = isTaskOverdue(task);
  card.className = `task-card${overdue ? " overdue" : ""}`;

  const priorityBadgeClass = `badge-${task.priority}`;
  const statusDotClass = `dot-${task.status}`;

  let statusBadgeHtml = "";
  if (task.status === "completed") {
    statusBadgeHtml = `<span class="badge badge-done"><i class="fa-solid fa-check"></i> DONE</span>`;
  } else if (overdue) {
    statusBadgeHtml = `<span class="badge badge-overdue"><i class="fa-solid fa-triangle-exclamation"></i> OVERDUE</span>`;
  }

  let actionsHtml = "";
  if (task.status === "todo") {
    actionsHtml = `
      <button class="action-btn btn-start" data-move="in-progress">
        <i class="fa-solid fa-play"></i> Start
      </button>
      <button class="action-btn btn-complete" data-move="completed">
        <i class="fa-solid fa-check"></i> Complete
      </button>
    `;
  } else if (task.status === "in-progress") {
    actionsHtml = `
      <button class="action-btn btn-todo" data-move="todo">
        <i class="fa-solid fa-rotate-left"></i> To Do
      </button>
      <button class="action-btn btn-complete" data-move="completed">
        <i class="fa-solid fa-check"></i> Complete
      </button>
    `;
  } else {
    actionsHtml = `
      <button class="action-btn btn-todo" data-move="todo">
        <i class="fa-solid fa-rotate-left"></i> To Do
      </button>
      <button class="action-btn btn-start" data-move="in-progress">
        <i class="fa-solid fa-play"></i> Start
      </button>
    `;
  }

  card.innerHTML = `
    <div class="card-top">
      <div class="task-id">
        <span class="status-dot ${statusDotClass}"></span>
        <span>${formatTaskCode(task.id)}</span>
      </div>
      <div class="card-tools">
        <button class="tool-btn edit" title="Edit task">
          <i class="fa-solid fa-pen"></i>
        </button>
        <button class="tool-btn delete" title="Delete task">
          <i class="fa-regular fa-trash-can"></i>
        </button>
      </div>
    </div>

    <h4 class="task-title${task.status === "completed" ? " completed" : ""}">${task.title}</h4>
    <p class="task-desc">${task.description || "No description provided"}</p>

    <div class="badges">
      <span class="badge ${priorityBadgeClass}">
        <i class="fa-solid fa-circle" style="font-size: 6px;"></i> ${task.priority}
      </span>
      ${statusBadgeHtml}
    </div>

    <div class="card-meta">
      <span class="meta-item ${overdue ? "meta-overdue" : ""}">
        <i class="fa-regular fa-calendar"></i> ${formatShortDate(task.dueDate)}
      </span>
      <span class="meta-item">
        <i class="fa-regular fa-clock"></i> Just now
      </span>
    </div>

    <div class="card-actions">
      ${actionsHtml}
    </div>
  `;

  // Edit
  card.querySelector(".edit")?.addEventListener("click", () => {
    openModal(task);
  });

  // Delete single task
  card.querySelector(".delete")?.addEventListener("click", () => {
    tasks = tasks.filter((t) => t.id !== task.id);
    saveTasks();
    renderBoard();
  });

  // Move status
  card.querySelectorAll<HTMLButtonElement>("[data-move]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextStatus = btn.dataset.move as TaskStatus;
      task.status = nextStatus;
      saveTasks();
      renderBoard();
    });
  });

  return card;
}

function renderBoard(): void {
  const statuses: TaskStatus[] = ["todo", "in-progress", "completed"];

  statuses.forEach((status) => {
    const listEl = document.getElementById(`list-${status}`) as HTMLDivElement;
    const countEl = document.getElementById(`count-${status}`) as HTMLParagraphElement;
    const filtered = tasks.filter((t) => t.status === status);

    countEl.textContent = `${filtered.length} ${filtered.length === 1 ? "task" : "tasks"}`;
    listEl.innerHTML = "";

    if (filtered.length === 0) {
      listEl.innerHTML = createEmptyState();
    } else {
      filtered.forEach((task) => listEl.appendChild(createTaskCard(task)));
    }
  });
}

// Events
openModalBtn.addEventListener("click", () => openModal());
closeModalBtn.addEventListener("click", closeModal);
cancelModalBtn.addEventListener("click", closeModal);

modalOverlay.addEventListener("click", (e: MouseEvent) => {
  if (e.target === modalOverlay) closeModal();
});

descriptionInput.addEventListener("input", () => {
  charCountSpan.textContent = String(descriptionInput.value.length);
});

taskForm.addEventListener("submit", (e: SubmitEvent) => {
  e.preventDefault();
  const title = titleInput.value.trim();
  if (!title) return;

  const priority = prioritySelect.value as TaskPriority;
  const dueDate = dueDateInput.value;
  const description = descriptionInput.value.trim();

  if (editingTaskId !== null) {
    const target = tasks.find((t) => t.id === editingTaskId);
    if (target) {
      target.title = title;
      target.priority = priority;
      target.dueDate = dueDate;
      target.description = description;
    }
  } else {
    const newTask: Task = {
      id: getNextId(),
      title,
      description,
      priority,
      dueDate,
      status: "todo",
      createdAt: new Date().toISOString(),
    };
    tasks.push(newTask);
  }

  saveTasks();
  renderBoard();
  closeModal();
});

clearAllBtn.addEventListener("click", () => {
  if (tasks.length === 0) return;
  if (confirm("Are you sure you want to delete all tasks?")) {
    tasks = [];
    saveTasks();
    renderBoard();
  }
});

// Initial render
renderBoard();
