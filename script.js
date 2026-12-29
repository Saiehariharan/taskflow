// TASKFLOW - SMART TO-DO LIST

const STORAGE_KEY = "taskflow_tasks";

let tasks = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let currentFilter = "all";
let editingTaskId = null;

const taskList = document.getElementById("taskList");
const taskModal = document.getElementById("taskModal");
const taskForm = document.getElementById("taskForm");
const taskTitle = document.getElementById("taskTitle");
const taskDescription = document.getElementById("taskDescription");
const taskPriority = document.getElementById("taskPriority");
const taskDate = document.getElementById("taskDate");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const toast = document.getElementById("toast");

// Save tasks
function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// Escape HTML for safe display
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

// Local date in YYYY-MM-DD format
function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Format date
function formatDate(dateString) {
  if (!dateString) return "No deadline";

  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

// Show toast notification
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

// Update today's date
document.getElementById("todayDate").textContent =
  new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric"
  });

// Dashboard statistics
function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter(task => task.completed).length;
  const pending = total - completed;

  document.getElementById("totalTasks").textContent = total;
  document.getElementById("completedTasks").textContent = completed;
  document.getElementById("pendingTasks").textContent = pending;
  document.getElementById("allCount").textContent = total;

  const percentage = total === 0
    ? 0
    : Math.round((completed / total) * 100);

  document.getElementById("progressPercent").textContent =
    percentage + "%";

  document.getElementById("progressFill").style.width =
    percentage + "%";

  let message = "Let's get started. Every task counts!";

  if (percentage === 100 && total > 0) {
    message = "Amazing! You completed all your tasks. 🎉";
  } else if (percentage >= 70) {
    message = "Almost there! Keep up the great work.";
  } else if (percentage >= 30) {
    message = "Great progress! Keep moving forward.";
  }

  document.getElementById("progressCaption").textContent = message;
}

// Create a task card
function createTaskCard(task) {
  const card = document.createElement("article");

  card.className = `task-item ${task.completed ? "completed" : ""}`;

  const today = getToday();
  const overdue = task.dueDate &&
    task.dueDate < today &&
    !task.completed;

  const deadlineText = task.dueDate
    ? formatDate(task.dueDate)
    : "No deadline";

  card.innerHTML = `
    <input
      type="checkbox"
      class="task-check"
      aria-label="Mark ${escapeHTML(task.title)} as completed"
      ${task.completed ? "checked" : ""}
    >

    <div class="task-info">
      <h3>${escapeHTML(task.title)}</h3>
      ${task.description
        ? `<p>${escapeHTML(task.description)}</p>`
        : ""}
    </div>

    <div class="task-meta">
      <span class="priority-badge ${task.priority}">
        ${task.priority}
      </span>

      <span class="due-date ${overdue ? "overdue" : ""}">
        ${overdue ? "Overdue · " : ""}${deadlineText}
      </span>

      <div class="task-actions">
        <button class="edit-btn" title="Edit task" aria-label="Edit task">✎</button>
        <button class="delete-btn" title="Delete task" aria-label="Delete task">×</button>
      </div>
    </div>
  `;

  card.querySelector(".task-check").addEventListener("change", () => {
    toggleComplete(task.id);
  });

  card.querySelector(".edit-btn").addEventListener("click", () => {
    editTask(task.id);
  });

  card.querySelector(".delete-btn").addEventListener("click", () => {
    deleteTask(task.id);
  });

  return card;
}

// Render tasks
function renderTasks() {
  taskList.innerHTML = "";

  const searchTerm = searchInput.value.toLowerCase().trim();

  let filteredTasks = [...tasks];

  // Filters
  if (currentFilter === "pending") {
    filteredTasks = filteredTasks.filter(task => !task.completed);
  } else if (currentFilter === "completed") {
    filteredTasks = filteredTasks.filter(task => task.completed);
  } else if (currentFilter === "today") {
    filteredTasks = filteredTasks.filter(task =>
      task.dueDate === getToday()
    );
  } else if (["high", "medium", "low"].includes(currentFilter)) {
    filteredTasks = filteredTasks.filter(task =>
      task.priority === currentFilter
    );
  }

  // Search
  if (searchTerm) {
    filteredTasks = filteredTasks.filter(task =>
      task.title.toLowerCase().includes(searchTerm) ||
      (task.description || "").toLowerCase().includes(searchTerm)
    );
  }

  // Sorting
  if (sortSelect.value === "newest") {
    filteredTasks.sort((a, b) => b.createdAt - a.createdAt);
  } else if (sortSelect.value === "oldest") {
    filteredTasks.sort((a, b) => a.createdAt - b.createdAt);
  } else if (sortSelect.value === "deadline") {
    filteredTasks.sort((a, b) => {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    });
  }

  filteredTasks.forEach(task => {
    taskList.appendChild(createTaskCard(task));
  });

  document.getElementById("taskCount").textContent =
    filteredTasks.length;

  document.getElementById("emptyState").style.display =
    filteredTasks.length === 0 ? "block" : "none";

  updateStats();
}

// Open modal
function openModal() {
  taskModal.classList.add("show");
  document.body.style.overflow = "hidden";

  setTimeout(() => taskTitle.focus(), 100);
}

// Close modal
function closeModal() {
  taskModal.classList.remove("show");
  document.body.style.overflow = "";

  taskForm.reset();
  editingTaskId = null;
}

// Create task
function createTask() {
  editingTaskId = null;
  taskForm.reset();

  document.getElementById("modalTitle").textContent =
    "Create a Task";

  document.getElementById("saveTaskBtn").textContent =
    "Save Task ✦";

  openModal();
}

// Edit task
function editTask(id) {
  const task = tasks.find(item => item.id === id);

  if (!task) return;

  editingTaskId = id;

  document.getElementById("modalTitle").textContent =
    "Edit Your Task";

  document.getElementById("saveTaskBtn").textContent =
    "Update Task ✦";

  taskTitle.value = task.title;
  taskDescription.value = task.description || "";
  taskPriority.value = task.priority;
  taskDate.value = task.dueDate || "";

  openModal();
}

// Save task
taskForm.addEventListener("submit", event => {
  event.preventDefault();

  const title = taskTitle.value.trim();
  const description = taskDescription.value.trim();

  if (!title) {
    showToast("Please enter a task name.");
    return;
  }

  const taskData = {
    title,
    description,
    priority: taskPriority.value,
    dueDate: taskDate.value
  };

  if (editingTaskId) {
    const task = tasks.find(item => item.id === editingTaskId);

    if (!task) return;

    Object.assign(task, taskData);

    showToast("Task updated successfully! ✨");
  } else {
    tasks.unshift({
      id: Date.now().toString() + Math.random().toString(16).slice(2),
      ...taskData,
      completed: false,
      createdAt: Date.now()
    });

    showToast("New task added successfully! ✨");
  }

  saveTasks();
  closeModal();
  renderTasks();
});

// Complete / uncomplete task
function toggleComplete(id) {
  const task = tasks.find(item => item.id === id);

  if (!task) return;

  task.completed = !task.completed;

  saveTasks();
  renderTasks();

  showToast(
    task.completed
      ? "Great job! Task completed. 🎉"
      : "Task marked as pending."
  );
}

// Delete task
function deleteTask(id) {
  const confirmed = confirm("Are you sure you want to delete this task?");

  if (!confirmed) return;

  tasks = tasks.filter(task => task.id !== id);

  saveTasks();
  renderTasks();

  showToast("Task deleted successfully.");
}

// Sidebar filters
document.querySelectorAll(".nav-link").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-link").forEach(item => {
      item.classList.remove("active");
    });

    button.classList.add("active");

    currentFilter = button.dataset.filter;

    const titles = {
      all: "All Tasks",
      pending: "Pending Tasks",
      completed: "Completed Tasks",
      today: "Due Today",
      high: "High Priority",
      medium: "Medium Priority",
      low: "Low Priority"
    };

    document.getElementById("pageTitle").textContent =
      titles[currentFilter];

    document.getElementById("taskHeading").childNodes[0].textContent =
      titles[currentFilter] + " ";

    renderTasks();
  });
});

// Search and sorting
searchInput.addEventListener("input", renderTasks);
sortSelect.addEventListener("change", renderTasks);

// Buttons
document.getElementById("addTaskBtn")
  .addEventListener("click", createTask);

document.getElementById("emptyAddBtn")
  .addEventListener("click", createTask);

document.getElementById("closeModal")
  .addEventListener("click", closeModal);

document.getElementById("cancelModal")
  .addEventListener("click", closeModal);

// Close modal by clicking outside
taskModal.addEventListener("click", event => {
  if (event.target === taskModal) {
    closeModal();
  }
});

// Keyboard shortcuts
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && taskModal.classList.contains("show")) {
    closeModal();
  }

  if (
    event.key === "/" &&
    !taskModal.classList.contains("show") &&
    !["INPUT", "TEXTAREA", "SELECT"].includes(
      document.activeElement.tagName
    )
  ) {
    event.preventDefault();
    searchInput.focus();
  }

  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "n"
  ) {
    event.preventDefault();
    createTask();
  }
});

// Initial display
renderTasks();