
import { auth } from "./firebaseConfig.js";
import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const greetingElement = document.getElementById("greeting");
const authNavLink = document.getElementById("authNavLink");

function getPacificHour() {
  const pacificTime = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    hour: "numeric",
    hourCycle: "h23"
  });

  return Number(pacificTime.format(new Date()));
}

function getGreeting() {
  const hour = getPacificHour();

  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 21) return "Good evening";
  return "Good night";
}

let currentUser = null;

function updateGreeting() {
  if (!greetingElement) return;

  const name = currentUser?.displayName?.trim()?.split(/\s+/)[0]
    || "there";

  greetingElement.textContent = `${getGreeting()}, ${name}!`;
}

function updateAuthNav() {
  if (!authNavLink) return;

  if (currentUser) {
    authNavLink.href = "#";
    authNavLink.innerHTML = "<span>↩</span> Sign out";
    authNavLink.onclick = async (event) => {
      event.preventDefault();
      localStorage.removeItem("skyNotesGoogleCalendarToken");
      sessionStorage.removeItem("skyNotesGoogleCalendarToken");
      await signOut(auth);
      window.location.href = "login.html";
    };
  } else {
    authNavLink.href = "login.html";
    authNavLink.innerHTML = "<span>↪</span> Sign in";
    authNavLink.onclick = null;
  }
}

onAuthStateChanged(auth, (user) => {
  currentUser = user;
  updateGreeting();
  updateAuthNav();
});

setInterval(updateGreeting, 60 * 1000);

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) updateGreeting();
});


function updateDashboardDate() {
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  }).format(new Date());

  const dateElement = document.getElementById("dashboardDate");
  const topDate = document.getElementById("todayDate");

  if (dateElement) dateElement.textContent = formattedDate;
  if (topDate) topDate.textContent = formattedDate;
}

updateDashboardDate();
setInterval(updateDashboardDate, 60000);

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) updateDashboardDate();
});
