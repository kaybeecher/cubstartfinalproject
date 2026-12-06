// assignments board + dashboard tasks
// data goes through assignmentService.js (firebase), user needs to be logged in

import {
  getAssignments,
  addAssignment,
  updateAssignment,
  deleteAssignment
} from "./assignmentService.js";
import { auth } from "./firebaseConfig.js";
import { onAuthStateChanged } from
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// wait for firebase to know who's logged in (null if nobody)
function waitForUser() {
  return new Promise((resolve) => {
    const stop = onAuthStateChanged(auth, (user) => {
      stop();
      resolve(user);
    });
  });
}

const user = await waitForUser();

// elements
const lists = {
  todo: document.getElementById("todoList"),
  progress: document.getElementById("progressList"),
  done: document.getElementById("doneList")
};

const counts = {
  todo: document.getElementById("todoCount"),
  progress: document.getElementById("progressCount"),
  done: document.getElementById("doneCount")
};

const dialog = document.getElementById("taskDialog");
const form = document.getElementById("taskForm");

// script.js is loaded on every page, only run the board stuff on assignments.html
const isAssignmentsPage = lists.todo !== null;

// helpers
// firebase returns a Timestamp, turn it into a normal Date
function toDate(deadline) {
  if (!deadline) return null;
  if (typeof deadline.toDate === "function") return deadline.toDate();
  return new Date(deadline + "T12:00:00");
}

function formatDate(deadline) {
  const date = toDate(deadline);
  if (!date) return "";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// today as YYYY-MM-DD
function todayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

// one card for one assignment
function createCard(assignment) {
  const card = document.createElement("div");
  card.className = "task-card";

  const title = document.createElement("strong");
  title.textContent = assignment.title;

  const course = document.createElement("small");
  course.textContent = assignment.course;

  const meta = document.createElement("div");
  meta.className = "task-meta";

  const due = document.createElement("span");
  due.textContent = "Due " + formatDate(assignment.deadline);

  const hours = document.createElement("span");
  hours.textContent = assignment.estimatedHours + " hr";

  const importance = document.createElement("span");
  importance.className = "importance-" + assignment.importance;
  importance.textContent = assignment.importance + " priority";

  meta.append(due, hours, importance);

  // changing the status moves the card to another column
  const select = document.createElement("select");
  const options = [
    ["todo", "To do"],
    ["progress", "In progress"],
    ["done", "Completed"]
  ];
  for (const [value, label] of options) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    select.append(option);
  }
  select.value = assignment.status;

  select.addEventListener("change", async () => {
    await updateAssignment(assignment.id, { status: select.value });
    await render();
  });

  const remove = document.createElement("button");
  remove.type = "button";
  remove.textContent = "Delete";
  remove.style.cssText =
    "margin-top:8px;border:0;background:none;color:#c0807a;font-size:10px;cursor:pointer;";

  remove.addEventListener("click", async () => {
    await deleteAssignment(assignment.id);
    await render();
  });

  card.append(title, course, meta, select, remove);
  return card;
}

// redraw the whole board
async function render() {
  const assignments = await getAssignments();

  for (const list of Object.values(lists)) {
    list.replaceChildren();
  }

  for (const assignment of assignments) {
    const list = lists[assignment.status];
    if (list) {
      list.append(createCard(assignment));
    }
  }

  // counters
  const todo = assignments.filter((a) => a.status === "todo").length;
  const progress = assignments.filter((a) => a.status === "progress").length;
  const done = assignments.filter((a) => a.status === "done").length;

  counts.todo.textContent = todo;
  counts.progress.textContent = progress;
  counts.done.textContent = done;

  document.getElementById("todoStat").textContent = todo;
  document.getElementById("progressStat").textContent = progress;
  document.getElementById("completeStat").textContent = done;
  document.getElementById("activeStat").textContent = todo + progress;
}

// form
function openForm(status = "todo") {
  form.reset();
  document.getElementById("taskStatus").value = status;
  dialog.showModal();
}

function closeForm() {
  dialog.close();
}

async function handleSubmit(event) {
  event.preventDefault();

  await addAssignment({
    title: document.getElementById("taskTitle").value,
    course: document.getElementById("taskCourse").value,
    deadline: new Date(document.getElementById("taskDeadline").value + "T12:00:00"),
    estimatedHours: document.getElementById("taskHours").value,
    importance: document.getElementById("taskImportance").value,
    status: document.getElementById("taskStatus").value
  });

  closeForm();
  await render();
}

// quick add box
async function handleQuickAdd() {
  const input = document.getElementById("quickTask");
  const title = input.value.trim();
  if (title === "") return;

  await addAssignment({
    title: title,
    course: "",
    deadline: new Date(todayString() + "T12:00:00"),
    estimatedHours: 1,
    importance: "medium",
    status: "todo"
  });

  input.value = "";
  await render();
}

if (isAssignmentsPage && !user) {
  // not logged in -> login page
  window.location.href = "login.html";
}

if (isAssignmentsPage && user) {
  document.getElementById("assignmentAdd").addEventListener("click", () => openForm());

  // "+ Add a task" under each column
  for (const button of document.querySelectorAll("[data-add]")) {
    button.addEventListener("click", () => openForm(button.dataset.add));
  }

  document.getElementById("closeDialog").addEventListener("click", closeForm);
  document.getElementById("cancelDialog").addEventListener("click", closeForm);
  form.addEventListener("submit", handleSubmit);

  document.getElementById("quickAdd").addEventListener("click", handleQuickAdd);

  // links from other pages go to assignments.html#new
  if (window.location.hash === "#new") {
    openForm();
  }

  render();
}

// ===== dashboard =====

const todayList = document.getElementById("todayTasks");
const isDashboardPage = todayList !== null;

function isSameDay(a, b) {
  return a.toDateString() === b.toDateString();
}

async function renderDashboard() {
  const assignments = await getAssignments();
  const now = new Date();

  // today's tasks: not done yet, sorted by deadline
  const notDone = assignments
    .filter((a) => a.status !== "done")
    .sort((a, b) => toDate(a.deadline) - toDate(b.deadline));

  // due today or late, otherwise just show the next ones
  const dueToday = notDone.filter((a) => {
    const date = toDate(a.deadline);
    return isSameDay(date, now) || date < now;
  });
  const toShow = (dueToday.length > 0 ? dueToday : notDone).slice(0, 5);

  todayList.replaceChildren();

  if (toShow.length === 0) {
    const empty = document.createElement("p");
    empty.className = "micro-copy";
    empty.textContent = "Nothing to do. Enjoy your day!";
    todayList.append(empty);
  }

  for (const assignment of toShow) {
    const row = document.createElement("label");
    row.className = "today-task";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.addEventListener("change", async () => {
      await updateAssignment(assignment.id, { status: "done" });
      await renderDashboard();
    });

    const text = document.createElement("span");
    text.textContent = assignment.title + " · due " + formatDate(assignment.deadline);

    row.append(checkbox, text);
    todayList.append(row);
  }

  // % done for the donut
  const total = assignments.length;
  const done = assignments.filter((a) => a.status === "done").length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  document.getElementById("doneRate").textContent = percent + "%";

  document.getElementById("taskDonut").style.background =
    `conic-gradient(var(--green) 0 ${percent}%, #f7eae5 0 100%)`;
}

if (isDashboardPage && user) {
  renderDashboard();
}

if (isDashboardPage && !user) {
  const message = document.createElement("p");
  message.className = "micro-copy";
  message.innerHTML = '<a href="login.html">Sign in</a> to see your tasks.';
  todayList.replaceChildren(message);
}
if (document.getElementById("analytics") || document.getElementById("dashboard")) {
  import("./analytics.js").catch((error) => console.error("Analytics failed to load:", error));
}
if (document.getElementById("focus")) {
  import("./focusTimer.js").catch((error) => console.error("Focus timer failed to load:", error));
}

