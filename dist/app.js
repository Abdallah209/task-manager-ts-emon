"use strict";
const STORAGE_KEY = "kanban_tasks_ts";
let tasks = loadTasks();
let editingTaskId = null;
// DOM Elements
const openModalBtn = document.getElementById("open-modal-btn");
const closeModalBtn = document.getElementById("close-modal-btn");
const cancelModalBtn = document.getElementById("cancel-modal-btn");
const clearAllBtn = document.getElementById("clear-all-btn");
const modalOverlay = document.getElementById("task-modal");
const modalTitle = document.getElementById("modal-title");
const submitBtn = document.getElementById("submit-task-btn");
const taskForm = document.getElementById("task-form");
const titleInput = document.getElementById("task-title");
const prioritySelect = document.getElementById("task-priority");
const dueDateInput = document.getElementById("task-due-date");
const descriptionInput = document.getElementById("task-description");
const charCountSpan = document.getElementById("char-count");
function loadTasks() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw)
        return [];
    try {
        return JSON.parse(raw);
    }
    catch {
        return [];
    }
}
function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}
function getNextId() {
    if (tasks.length === 0)
        return 1;
    return Math.max(...tasks.map((t) => t.id)) + 1;
}
function formatTaskCode(id) {
    return `#${String(id).padStart(3, "0")}`;
}
function formatShortDate(dateStr) {
    if (!dateStr)
        return "No date";
    const date = new Date(dateStr + "T00:00:00");
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
function isTaskOverdue(task) {
    if (!task.dueDate || task.status === "completed")
        return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(task.dueDate + "T00:00:00");
    return due <= today;
}
function openModal(taskToEdit) {
    modalOverlay.classList.remove("hidden");
    if (taskToEdit) {
        editingTaskId = taskToEdit.id;
        modalTitle.textContent = "Edit Task";
        submitBtn.innerHTML = `<i class="fa-solid fa-floppy-disk"></i> Save Changes`;
        titleInput.value = taskToEdit.title;
        prioritySelect.value = taskToEdit.priority;
        dueDateInput.value = taskToEdit.dueDate;
        descriptionInput.value = taskToEdit.description;
    }
    else {
        editingTaskId = null;
        modalTitle.textContent = "Create New Task";
        submitBtn.innerHTML = `<i class="fa-solid fa-plus"></i> Add Task`;
        taskForm.reset();
        prioritySelect.value = "medium";
    }
    charCountSpan.textContent = String(descriptionInput.value.length);
    titleInput.focus();
}
function closeModal() {
    modalOverlay.classList.add("hidden");
    editingTaskId = null;
    taskForm.reset();
    charCountSpan.textContent = "0";
}
function createEmptyState() {
    return `
    <div class="empty-state">
      <i class="fa-regular fa-folder-open"></i>
      <p>No tasks yet</p>
      <span>Click + to add one</span>
    </div>
  `;
}
function createTaskCard(task) {
    const card = document.createElement("div");
    const overdue = isTaskOverdue(task);
    card.className = `task-card${overdue ? " overdue" : ""}`;
    const priorityBadgeClass = `badge-${task.priority}`;
    const statusDotClass = `dot-${task.status}`;
    let statusBadgeHtml = "";
    if (task.status === "completed") {
        statusBadgeHtml = `<span class="badge badge-done"><i class="fa-solid fa-check"></i> DONE</span>`;
    }
    else if (overdue) {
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
    }
    else if (task.status === "in-progress") {
        actionsHtml = `
      <button class="action-btn btn-todo" data-move="todo">
        <i class="fa-solid fa-rotate-left"></i> To Do
      </button>
      <button class="action-btn btn-complete" data-move="completed">
        <i class="fa-solid fa-check"></i> Complete
      </button>
    `;
    }
    else {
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
    card.querySelectorAll("[data-move]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const nextStatus = btn.dataset.move;
            task.status = nextStatus;
            saveTasks();
            renderBoard();
        });
    });
    return card;
}
function renderBoard() {
    const statuses = ["todo", "in-progress", "completed"];
    statuses.forEach((status) => {
        const listEl = document.getElementById(`list-${status}`);
        const countEl = document.getElementById(`count-${status}`);
        const filtered = tasks.filter((t) => t.status === status);
        countEl.textContent = `${filtered.length} ${filtered.length === 1 ? "task" : "tasks"}`;
        listEl.innerHTML = "";
        if (filtered.length === 0) {
            listEl.innerHTML = createEmptyState();
        }
        else {
            filtered.forEach((task) => listEl.appendChild(createTaskCard(task)));
        }
    });
}
// Events
openModalBtn.addEventListener("click", () => openModal());
closeModalBtn.addEventListener("click", closeModal);
cancelModalBtn.addEventListener("click", closeModal);
modalOverlay.addEventListener("click", (e) => {
    if (e.target === modalOverlay)
        closeModal();
});
descriptionInput.addEventListener("input", () => {
    charCountSpan.textContent = String(descriptionInput.value.length);
});
taskForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = titleInput.value.trim();
    if (!title)
        return;
    const priority = prioritySelect.value;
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
    }
    else {
        const newTask = {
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
    if (tasks.length === 0)
        return;
    if (confirm("Are you sure you want to delete all tasks?")) {
        tasks = [];
        saveTasks();
        renderBoard();
    }
});
// Initial render
renderBoard();
