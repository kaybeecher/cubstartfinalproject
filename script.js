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
import { getAssignmentPriority, rankAssignments } from "./priority.js";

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
let editingAssignmentId = null;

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

function formatDaysRemaining(days) {
  if (days === null) return "No deadline";

  if (days < 0) {
    const overdueDays = Math.abs(days);
    return `Overdue by ${overdueDays} day${overdueDays === 1 ? "" : "s"}`;
  }

  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";

  return `${days} days remaining`;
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

  const urgency = getAssignmentPriority(assignment).urgency;
  const urgencyIndicator = document.createElement("span");
  urgencyIndicator.className = `urgency-indicator urgency-${urgency}`;
  urgencyIndicator.textContent = {
    red: "High urgency",
    yellow: "Approaching deadline",
    green: "On track"
  }[urgency];
  urgencyIndicator.setAttribute("aria-label", `Assignment urgency: ${urgency}`);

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

  const edit = document.createElement("button");
  edit.type = "button";
  edit.textContent = "Edit";
  edit.style.cssText =
    "margin-top:8px;margin-right:10px;border:0;background:none;color:#8b7778;font-size:10px;cursor:pointer;";
  edit.addEventListener("click", () => openForm(assignment.status, assignment));

  const remove = document.createElement("button");
  remove.type = "button";
  remove.textContent = "Delete";
  remove.style.cssText =
    "margin-top:8px;border:0;background:none;color:#c0807a;font-size:10px;cursor:pointer;";

  remove.addEventListener("click", async () => {
    await deleteAssignment(assignment.id);
    await render();
  });

  card.append(title, course, meta, urgencyIndicator, select, edit, remove);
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
function openForm(status = "todo", assignment = null) {
  form.reset();
  editingAssignmentId = assignment?.id ?? null;
  document.getElementById("taskDialogTitle").textContent =
    editingAssignmentId ? "Edit assignment." : "New assignment.";
  document.getElementById("saveTask").textContent =
    editingAssignmentId ? "Save changes" : "Save task";

  if (assignment) {
    const deadline = toDate(assignment.deadline);
    document.getElementById("taskTitle").value = assignment.title ?? "";
    document.getElementById("taskCourse").value = assignment.course ?? "";
    document.getElementById("taskDeadline").value = deadline
      ? `${deadline.getFullYear()}-${String(deadline.getMonth() + 1).padStart(2, "0")}-${String(deadline.getDate()).padStart(2, "0")}`
      : "";
    document.getElementById("taskHours").value = assignment.estimatedHours ?? "";
    document.getElementById("taskImportance").value = assignment.importance;
    document.getElementById("taskStatus").value = assignment.status;
  } else {
    document.getElementById("taskStatus").value = status;
  }

  dialog.showModal();
}

function closeForm() {
  dialog.close();
  editingAssignmentId = null;
}

async function handleSubmit(event) {
  event.preventDefault();

  const assignmentData = {
    title: document.getElementById("taskTitle").value,
    course: document.getElementById("taskCourse").value,
    deadline: new Date(document.getElementById("taskDeadline").value + "T12:00:00"),
    estimatedHours: document.getElementById("taskHours").value,
    importance: document.getElementById("taskImportance").value,
    status: document.getElementById("taskStatus").value
  };

 if (editingAssignmentId !== null) {
  await updateAssignment(editingAssignmentId, assignmentData);
} else {
  await addAssignment(assignmentData);
}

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

  // Rank all unfinished assignments using priority.js.
  const rankedAssignments = rankAssignments(assignments);

  // Helper to describe how many days remain.
  function formatDaysRemaining(days) {
    if (days === null) return "No deadline";

    if (days < 0) {
      const overdueDays = Math.abs(days);
      return `Overdue by ${overdueDays} day${overdueDays === 1 ? "" : "s"}`;
    }

    if (days === 0) return "Due today";
    if (days === 1) return "Due tomorrow";

    return `${days} days remaining`;
  }

  // =====================================
  // RECOMMENDED NEXT TASK
  // =====================================

  const recommendedTask = document.getElementById("recommendedTask");

  if (recommendedTask) {
    recommendedTask.replaceChildren();

    if (rankedAssignments.length === 0) {
      const message = document.createElement("p");
      message.className = "recommended-details";
      message.textContent =
        "No unfinished assignments. You're all caught up!";

      recommendedTask.append(message);
    } else {
      // The first assignment has the highest priority score.
      const assignment = rankedAssignments[0];

      const heading = document.createElement("p");
      heading.className = "recommended-heading";
      heading.textContent = "✦ Recommended next task";

      const title = document.createElement("p");
      title.className = "recommended-title";
      title.textContent = assignment.title;

      const details = document.createElement("p");
      details.className = "recommended-details";

      details.textContent =
        `${formatDaysRemaining(assignment.daysRemaining)} · ` +
        `${assignment.importance} importance · ` +
        `${assignment.estimatedHours} estimated hours`;

      const urgency = document.createElement("span");
      urgency.className =
        `urgency-indicator urgency-${assignment.urgency}`;

      const urgencyLabels = {
        red: "High urgency",
        yellow: "Approaching deadline",
        green: "On track"
      };

      urgency.textContent =
        urgencyLabels[assignment.urgency] || "No urgency information";

      recommendedTask.append(
        heading,
        title,
        details,
        urgency
      );
    }
  }

  // =====================================
  // TODAY'S TASKS
  // =====================================

  // Reuse the priority ranking instead of sorting by deadline again.
  const notDone = rankedAssignments;

  // Show all unfinished assignments in the to-do list.
const toShow = notDone;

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
      await updateAssignment(assignment.id, {
        status: "done"
      });

      // Refresh the dashboard and recommendation.
      await renderDashboard();
    });

    const text = document.createElement("span");

    text.textContent =
      assignment.title +
      " · due " +
      formatDate(assignment.deadline);

    row.append(checkbox, text);
    todayList.append(row);
  }

  // =====================================
  // COMPLETION PERCENTAGE AND DONUT CHART
  // =====================================

  const total = assignments.length;

  const done = assignments.filter(
    (assignment) => assignment.status === "done"
  ).length;

  const percent = total === 0
    ? 0
    : Math.round((done / total) * 100);

  document.getElementById("doneRate").textContent =
    percent + "%";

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

