// =========================================
// SKY NOTES — ASSIGNMENTS + DASHBOARD TASKS (Daniel)
// =========================================
// Connects assignments.html (task board) and dashboard.html (today's
// tasks, task performance) to the assignment functions.
// Data is saved in Firebase through Travis's assignmentService.js.
// The user must be signed in (Google sign-in on login.html).

import {
  getAssignments,
  addAssignment,
  updateAssignment,
  deleteAssignment
} from "./assignmentService.js";
import { auth } from "./firebaseConfig.js";
import { onAuthStateChanged } from
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// Firebase needs a moment to remember who is signed in when a page opens.
// This waits for that answer: it gives back the user, or null if nobody is signed in.
function waitForUser() {
  return new Promise((resolve) => {
    const stop = onAuthStateChanged(auth, (user) => {
      stop();
      resolve(user);
    });
  });
}

const user = await waitForUser();

// ---------- 1. Find the HTML elements we need ----------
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

// This file is also loaded on other pages. If the task board is not
// on this page, we stop here so nothing crashes.
const isAssignmentsPage = lists.todo !== null;

// ---------- 2. Small helpers ----------

// Firebase gives back a Timestamp, the fake service gives back a string.
// This turns both into a normal JavaScript Date.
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

// Today's date as "YYYY-MM-DD" (the format of <input type="date">)
function todayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

// ---------- 3. Build one task card ----------
function createCard(assignment) {
  const card = document.createElement("div");
  card.className = "task-card";

  // Title
  const title = document.createElement("strong");
  title.textContent = assignment.title;

  // Course
  const course = document.createElement("small");
  course.textContent = assignment.course;

  // Little tags: deadline, hours, importance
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

  // Status menu: changing it moves the card to another column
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

  // Delete button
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

// ---------- 4. Show every assignment in the right column ----------
async function render() {
  const assignments = await getAssignments();

  // Empty the three columns first
  for (const list of Object.values(lists)) {
    list.replaceChildren();
  }

  // Put each assignment in its column
  for (const assignment of assignments) {
    const list = lists[assignment.status];
    if (list) {
      list.append(createCard(assignment));
    }
  }

  // Update the numbers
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

// ---------- 5. Open and close the "New assignment" form ----------
function openForm(status = "todo") {
  form.reset();
  document.getElementById("taskStatus").value = status;
  dialog.showModal();
}

function closeForm() {
  dialog.close();
}

// ---------- 6. Save a new assignment from the form ----------
async function handleSubmit(event) {
  event.preventDefault(); // stop the page from reloading

  await addAssignment({
    title: document.getElementById("taskTitle").value,
    course: document.getElementById("taskCourse").value,
    deadline: new Date(document.getElementById("taskDeadline").value + "T12:00:00"),
    estimatedHours: document.getElementById("taskHours").value, // taskHours -> estimatedHours
    importance: document.getElementById("taskImportance").value,
    status: document.getElementById("taskStatus").value
  });

  closeForm();
  await render();
}

// ---------- 7. Quick add (sidebar box) ----------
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

// ---------- 8. Connect the buttons ----------
if (isAssignmentsPage && !user) {
  // Nobody is signed in: the task board can't load, so go to the login page
  window.location.href = "login.html";
}

if (isAssignmentsPage && user) {
  document.getElementById("assignmentAdd").addEventListener("click", () => openForm());

  // The three "+ Add a task" buttons, one per column
  for (const button of document.querySelectorAll("[data-add]")) {
    button.addEventListener("click", () => openForm(button.dataset.add));
  }

  document.getElementById("closeDialog").addEventListener("click", closeForm);
  document.getElementById("cancelDialog").addEventListener("click", closeForm);
  form.addEventListener("submit", handleSubmit);

  document.getElementById("quickAdd").addEventListener("click", handleQuickAdd);

  // "New task" links from other pages arrive as assignments.html#new
  if (window.location.hash === "#new") {
    openForm();
  }

  render();
}

// =========================================
// DASHBOARD: today's tasks + task performance
// =========================================

const todayList = document.getElementById("todayTasks");
const isDashboardPage = todayList !== null;

// Same day? (compares year, month and day, ignores the hour)
function isSameDay(a, b) {
  return a.toDateString() === b.toDateString();
}

async function renderDashboard() {
  const assignments = await getAssignments();
  const now = new Date();

  // ---------- Today's tasks ----------
  // Tasks not finished yet, earliest deadline first
  const notDone = assignments
    .filter((a) => a.status !== "done")
    .sort((a, b) => toDate(a.deadline) - toDate(b.deadline));

  // Tasks due today (or already late). If there are none,
  // show the next upcoming ones so the panel is never empty.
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

    // Ticking the box marks the assignment as completed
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

  // ---------- Task performance (donut) ----------
  const total = assignments.length;
  const done = assignments.filter((a) => a.status === "done").length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  document.getElementById("doneRate").textContent = percent + "%";

  // The donut is a CSS conic-gradient: green part = percent completed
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
