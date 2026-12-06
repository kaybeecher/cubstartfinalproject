// Live Sky Notes Analytics + dashboard focus visualizations.
// Works with the unmodified progress.html and dashboard.html DOM.
import { auth } from "./firebaseConfig.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getAssignments } from "./assignmentService.js";
import { getFocusSessions } from "./focusService.js";

const analyticsPage = !!document.getElementById("analytics");
const dashboardPage = !!document.getElementById("dashboard");
let currentAssignments = [];
let currentSessions = [];
let loadNumber = 0;

function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value.toDate === "function") return value.toDate();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function dayKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function addDays(date, count) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + count);
  return next;
}

function mondayOf(date) {
  const midnight = addDays(date, 0);
  return addDays(midnight, -((midnight.getDay() + 6) % 7));
}

function minutesByDay(sessions) {
  const totals = new Map();
  for (const session of sessions) {
    if (session.mode !== "focus") continue;
    const ended = toDate(session.endedAt);
    const minutes = Number(session.durationMinutes);
    if (!ended || !Number.isFinite(minutes) || minutes <= 0) continue;
    const key = dayKey(ended);
    totals.set(key, (totals.get(key) || 0) + minutes);
  }
  return totals;
}

function formatMinutes(minutes) {
  return minutes >= 60 ? `${(minutes / 60).toFixed(1)}h` : `${Math.round(minutes)}m`;
}

function createBars(container, dates, dailyTotals) {
  if (!container) return;
  container.replaceChildren();
  const values = dates.map((date) => dailyTotals.get(dayKey(date)) || 0);
  const max = Math.max(1, ...values);
  for (let index = 0; index < dates.length; index++) {
    const bar = document.createElement("div");
    const minutes = values[index];
    bar.className = "bar";
    bar.style.height = `${minutes === 0 ? 2 : Math.max(5, (minutes / max) * 92)}%`;
    bar.style.background = minutes === 0 ? "#eee8e7" : "linear-gradient(180deg,#8dd9a5,#61c68d)";
    bar.title = `${dates[index].toLocaleDateString(undefined, {weekday:"short", month:"short", day:"numeric"})}: ${minutes} min`;
    bar.setAttribute("aria-label", bar.title);
    container.append(bar);
  }
}

function createTrendChart(dailyTotals) {
  const parent = document.querySelector(".line-chart");
  if (!parent) return;
  parent.replaceChildren();
  const days = Array.from({length: 7}, (_, i) => addDays(new Date(), i - 6));
  const values = days.map((date) => dailyTotals.get(dayKey(date)) || 0);
  if (values.every((value) => value === 0)) {
    const empty = document.createElement("p");
    empty.className = "micro-copy";
    empty.textContent = "No focus sessions in the last 7 days. Complete a focus timer to see your trend.";
    parent.append(empty);
    return;
  }
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 320 175");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Daily completed focus minutes, last seven days");
  const max = Math.max(1, ...values);
  const points = values.map((minutes, i) => [10 + i * 50, 150 - (minutes / max) * 125]);
  const path = document.createElementNS(ns, "polygon");
  path.setAttribute("points", `10,160 ${points.map((pair) => pair.join(",")).join(" ")} 310,160`);
  path.setAttribute("fill", "#ffebe4");
  svg.append(path);
  const line = document.createElementNS(ns, "polyline");
  line.setAttribute("points", points.map((pair) => pair.join(",")).join(" "));
  line.setAttribute("fill", "none");
  line.setAttribute("stroke", "#f99174");
  line.setAttribute("stroke-width", "4");
  line.setAttribute("stroke-linecap", "round");
  line.setAttribute("stroke-linejoin", "round");
  svg.append(line);
  for (let i = 0; i < points.length; i++) {
    const circle = document.createElementNS(ns, "circle");
    circle.setAttribute("cx", points[i][0]);
    circle.setAttribute("cy", points[i][1]);
    circle.setAttribute("r", "5");
    circle.setAttribute("fill", "white");
    circle.setAttribute("stroke", "#f99174");
    circle.setAttribute("stroke-width", "3");
    const title = document.createElementNS(ns, "title");
    title.textContent = `${days[i].toLocaleDateString()}: ${values[i]} min`;
    circle.append(title);
    svg.append(circle);
  }
  parent.append(svg);
  const description = parent.nextElementSibling;
  if (description && description.classList.contains("micro-copy")) {
    description.textContent = "Completed focus minutes per day (last 7 days)";
  }
}

function renderCourseProgress(assignments) {
  const root = document.getElementById("courseProgress");
  if (!root) return;
  root.replaceChildren();
  const courses = new Map();
  for (const task of assignments) {
    const course = String(task.course || "Uncategorized").trim() || "Uncategorized";
    if (!courses.has(course)) courses.set(course, {total: 0, done: 0});
    const item = courses.get(course);
    item.total += 1;
    if (task.status === "done") item.done += 1;
  }
  if (!courses.size) {
    const msg = document.createElement("p");
    msg.className = "micro-copy";
    msg.textContent = "Add assignments with course names to see progress here.";
    root.append(msg);
    return;
  }
  for (const [course, {total, done}] of [...courses].sort((a, b) => a[0].localeCompare(b[0]))) {
    const percent = Math.round((done / total) * 100);
    const row = document.createElement("div");
    row.className = "course-row";
    const top = document.createElement("div");
    top.className = "course-row-top";
    const name = document.createElement("strong");
    name.textContent = course;
    const count = document.createElement("span");
    count.textContent = `${done}/${total} complete · ${percent}%`;
    top.append(name, count);
    const track = document.createElement("div");
    track.className = "progress-track";
    const fill = document.createElement("div");
    fill.className = "progress-fill";
    fill.style.width = `${percent}%`;
    track.append(fill);
    row.append(top, track);
    root.append(row);
  }
}

function renderPie(assignments) {
  const totals = {done: 0, progress: 0, todo: 0};
  for (const task of assignments) if (task.status in totals) totals[task.status]++;
  const total = totals.done + totals.progress + totals.todo;
  document.getElementById("pieDone").textContent = totals.done;
  document.getElementById("pieProgress").textContent = totals.progress;
  document.getElementById("pieTodo").textContent = totals.todo;
  const pie = document.getElementById("taskPie");
  if (!total) {
    pie.style.background = "#f1ece9";
    return;
  }
  const done = (totals.done / total) * 100;
  const progress = ((totals.done + totals.progress) / total) * 100;
  pie.style.background = `conic-gradient(#6ac894 0 ${done}%, #f5a268 ${done}% ${progress}%, #ffb6aa ${progress}% 100%)`;
}

function renderAnalytics(assignments, sessions) {
  const today = new Date();
  const monday = mondayOf(today);
  const daily = minutesByDay(sessions);
  const weekDates = Array.from({length: 7}, (_, i) => addDays(monday, i));
  const weekMinutes = weekDates.reduce((sum, date) => sum + (daily.get(dayKey(date)) || 0), 0);
  const focusSessions = sessions.filter((session) => session.mode === "focus" && Number(session.durationMinutes) > 0);
  const average = focusSessions.length ? focusSessions.reduce((sum, s) => sum + Number(s.durationMinutes), 0) / focusSessions.length : 0;
  const elapsedDays = ((today.getDay() + 6) % 7) + 1;
  const activeDays = weekDates.slice(0, elapsedDays).filter((date) => (daily.get(dayKey(date)) || 0) > 0).length;
  const consistency = Math.round((activeDays / elapsedDays) * 100);
  const cards = document.querySelectorAll(".stat-grid .stat-card");
  const values = [`${(weekMinutes / 60).toFixed(1)}h`, String(assignments.filter((a) => a.status === "done").length), formatMinutes(average), `${consistency}%`];
  const descriptions = ["Completed focus time this week", "Currently marked completed", "Per completed focus session", "Days focused / days elapsed this week"];
  cards.forEach((card, index) => {
    const value = card.querySelector("strong");
    const caption = card.querySelector("small");
    if (value) value.textContent = values[index] ?? "—";
    if (caption) caption.textContent = descriptions[index] ?? "";
  });
  createBars(document.getElementById("studyBars"), weekDates, daily);
  createTrendChart(daily);
  renderCourseProgress(assignments);
  renderPie(assignments);
}

function renderDashboardFocus(sessions) {
  const today = new Date();
  const daily = minutesByDay(sessions);
  const week = mondayOf(today);
  createBars(document.getElementById("weeklyBars"), Array.from({length: 7}, (_, i) => addDays(week, i)), daily);
  const history = document.getElementById("historyDots");
  if (!history) return;
  history.replaceChildren();
  for (let i = 29; i >= 0; i--) {
    const date = addDays(today, -i);
    const minutes = daily.get(dayKey(date)) || 0;
    const dot = document.createElement("span");
    dot.style.background = minutes >= 120 ? "#6ac894" : minutes >= 60 ? "#a8d3ef" : minutes > 0 ? "#d6d0f1" : "#ece9ef";
    dot.title = `${date.toLocaleDateString()}: ${minutes} focus minutes`;
    history.append(dot);
  }
}

function csvCell(value) {
  let str = String(value ?? "");
  // Prevent spreadsheet formulas from executing when CSV is opened.
  if (/^[\s]*[=+@\-]/.test(str)) str = "'" + str;
  return `"${str.replace(/"/g, '""')}"`;
}

function exportReport() {
  const rows = [["Record type", "Title", "Course", "Status", "Due date", "Estimated hours", "Completed focus date", "Focus minutes"]];
  for (const task of currentAssignments) {
    const deadline = toDate(task.deadline);
    rows.push(["assignment", task.title, task.course, task.status, deadline ? dayKey(deadline) : "", task.estimatedHours, "", ""]);
  }
  for (const session of currentSessions) {
    const ended = toDate(session.endedAt);
    rows.push(["focus session", "Focus timer", "", "completed", "", "", ended ? ended.toISOString() : "", session.durationMinutes]);
  }
  const content = rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
  const blob = new Blob([content], {type: "text/csv;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `sky-notes-analytics-${dayKey(new Date())}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function setStatus(message) {
  const intro = document.querySelector("#analytics .page-intro .muted");
  if (intro) intro.textContent = message;
}

async function refresh() {
  const version = ++loadNumber;
  if (!auth.currentUser) {
    if (analyticsPage) {
      setStatus("Sign in to load your actual analytics.");
      document.querySelectorAll(".stat-grid .stat-card strong").forEach((el) => el.textContent = "—");
      document.querySelector(".line-chart")?.replaceChildren();
      document.getElementById("studyBars")?.replaceChildren();
      document.getElementById("courseProgress")?.replaceChildren();
      const pie = document.getElementById("taskPie");
      if (pie) pie.style.background = "#f1ece9";
    }
    if (dashboardPage) {
      const bars = document.getElementById("weeklyBars");
      if (bars) bars.textContent = "Sign in to see your focus history.";
    }
    const exportButton = document.getElementById("exportCsv");
    if (exportButton) exportButton.disabled = true;
    return;
  }
  try {
    const [assignments, sessions] = await Promise.all([getAssignments(), getFocusSessions()]);
    if (version !== loadNumber) return;
    currentAssignments = assignments;
    currentSessions = sessions;
    if (analyticsPage) {
      renderAnalytics(assignments, sessions);
      setStatus("Your actual progress, based on completed tasks and focus sessions.");
      const exportButton = document.getElementById("exportCsv");
      if (exportButton) exportButton.disabled = false;
    }
    if (dashboardPage) renderDashboardFocus(sessions);
  } catch (error) {
    console.error("Sky Notes analytics failed to load:", error);
    if (analyticsPage) {
      setStatus("Could not load your analytics. Check Firebase rules and your browser console.");
      document.querySelectorAll(".stat-grid .stat-card strong").forEach((el) => el.textContent = "—");
      document.querySelector(".line-chart")?.replaceChildren();
      document.getElementById("studyBars")?.replaceChildren();
    }
    if (dashboardPage) {
      const bars = document.getElementById("weeklyBars");
      if (bars) bars.textContent = "Could not load focus history. Check Firebase rules.";
    }
    const exportButton = document.getElementById("exportCsv");
    if (exportButton) exportButton.disabled = true;
  }
}

const exportButton = document.getElementById("exportCsv");
if (exportButton) {
  exportButton.disabled = true;
  exportButton.addEventListener("click", exportReport);
}
onAuthStateChanged(auth, () => { void refresh(); });
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) void refresh();
});
