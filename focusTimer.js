// Powers timer.html and writes completed focus sessions to Firestore.
// Requires existing #timerStart, #timerReset, #timerNumbers, #timerRing,
// #timerSubtitle and [data-minutes] controls.
import { auth } from "./firebaseConfig.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { saveFocusSession } from "./focusService.js";

const startButton = document.getElementById("timerStart");
const resetButton = document.getElementById("timerReset");
const numbers = document.getElementById("timerNumbers");
const ring = document.getElementById("timerRing");
const subtitle = document.getElementById("timerSubtitle");
const modeButtons = [...document.querySelectorAll(".mode[data-minutes]")];

if (!startButton || !resetButton || !numbers || !ring || !subtitle) {
  throw new Error("Sky Notes timer elements are missing from timer.html.");
}

let durationMinutes = 25;
let remainingSeconds = durationMinutes * 60;
let isFocus = true;
let running = false;
let intervalId = null;
let finishAtMs = 0;
let startedAt = null;
let isSaving = false;
let pendingSession = null;
let finished = false;
let accumulatedFocusMs = 0;
let focusSegmentStartedAt = null;

function stopInterval() {
  if (intervalId !== null) clearInterval(intervalId);
  intervalId = null;
  running = false;
}

function startFocusTracking() {
  if (isFocus) {
    focusSegmentStartedAt = Date.now();
  }
}

function stopFocusTracking() {
  if (focusSegmentStartedAt !== null) {
    accumulatedFocusMs +=
      Date.now() - focusSegmentStartedAt;

    focusSegmentStartedAt = null;
  }
}

function render() {
  const totalSeconds = durationMinutes * 60;
  const mm = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
  const ss = String(remainingSeconds % 60).padStart(2, "0");
  numbers.textContent = `${mm}:${ss}`;
  const degrees = 360 * (1 - remainingSeconds / totalSeconds);
  ring.style.background = `conic-gradient(#ffad9f 0deg ${degrees}deg, #f7e9e6 ${degrees}deg 360deg)`;
  startButton.textContent = isSaving ? "Saving…" : pendingSession ? "↻ Retry save" :
    running ? "Ⅱ Pause" : (remainingSeconds === totalSeconds || finished) ? "▶ Start" : "▶ Resume";
  startButton.disabled = isSaving;
  resetButton.disabled = isSaving;
}

function reset(message = "Ready to begin?") {
  stopInterval();

  // Clear accumulated study time.
  accumulatedFocusMs = 0;
  focusSegmentStartedAt = null;

  remainingSeconds = durationMinutes * 60;
  startedAt = null;
  pendingSession = null;
  finished = false;

  subtitle.textContent = message;
  render();
}

async function savePending() {
  if (!pendingSession || isSaving) return;
  isSaving = true;
  subtitle.textContent = "Focus complete! Saving your session…";
  render();
  try {
    await saveFocusSession(pendingSession);
    pendingSession = null;
    subtitle.textContent = "Focus session saved! Check Analytics ✨";
  } catch (error) {
    console.error("Could not save focus session:", error);
    subtitle.textContent = "Could not save. Sign in and deploy Firestore rules, then retry.";
  } finally {
    isSaving = false;
    render();
  }
}

async function completeSession() {
  // Stop tracking active study time.
  stopFocusTracking();

  stopInterval();

  remainingSeconds = 0;
  finished = true;

  if (isFocus) {
    const endedAt = new Date();

    // Calculate actual active study time.
    const durationSeconds = Math.round(
      accumulatedFocusMs / 1000
    );

    const durationMinutes = durationSeconds / 60;

    if (durationSeconds <= 0) {
  subtitle.textContent = "No focus time was recorded.";
  render();
  return;
}

    pendingSession = {
      startedAt,
      endedAt,
      durationMinutes,
      durationSeconds
    };

  

    await savePending();

  } else {
    subtitle.textContent =
      "Break complete! Ready to focus?";

    render();
  }
}

function tick() {
  if (!running) return;
  // Wall-clock calculation handles background-tab throttling without stretching time.
  remainingSeconds = Math.max(0, Math.ceil((finishAtMs - Date.now()) / 1000));
  if (remainingSeconds === 0) {
    void completeSession();
  } else {
    render();
  }
}

startButton.addEventListener("click", () => {
  if (isSaving) return;
  if (pendingSession) {
    void savePending();
    return;
  }
  if (running) {
  // Update the remaining countdown.
  remainingSeconds = Math.max(
    0,
    Math.ceil((finishAtMs - Date.now()) / 1000)
  );

  // Save active study time before pausing.
  stopFocusTracking();

  stopInterval();

  subtitle.textContent =
    "Paused — resume whenever you're ready.";

  render();
  return;
}
  if (isFocus && !auth.currentUser) {
    subtitle.textContent = "Sign in first so your focus time can be saved.";
    return;
  }
  if (finished || remainingSeconds === 0) {
    remainingSeconds = durationMinutes * 60;
    startedAt = null;
    finished = false;
  }
  if (!startedAt) startedAt = new Date();

// Start tracking active study time.
startFocusTracking();

finishAtMs = Date.now() + remainingSeconds * 1000;
running = true;
  subtitle.textContent = isFocus ? "You've got this — stay focused!" : "Enjoy your break!";
  intervalId = window.setInterval(tick, 250);
  render();
});

resetButton.addEventListener("click", () => {
  if (pendingSession) {
    subtitle.textContent = "Please retry saving this completed session first.";
    return;
  }
  if (!isSaving) reset("Timer reset. Ready to begin?");
});

for (const button of modeButtons) {
  button.addEventListener("click", () => {
    if (isSaving) return;
    if (pendingSession) {
      subtitle.textContent = "Please retry saving this completed session first.";
      return;
    }
    durationMinutes = Number(button.dataset.minutes);
    isFocus = durationMinutes === 25;
    for (const candidate of modeButtons) candidate.classList.toggle("active", candidate === button);
    reset(isFocus ? "Ready to focus?" : "Take a well-deserved break.");
  });
}

onAuthStateChanged(auth, (user) => {
  if (!user && isFocus && !running && !pendingSession) {
    subtitle.textContent = "Sign in to save completed focus sessions.";
  }
});
render();
