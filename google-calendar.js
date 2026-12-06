
const CLIENT_ID =
  "399802268425-c2sgs2kbkr143f7klfjvjpmptj8t2vrr.apps.googleusercontent.com";

const CALENDAR_SCOPE =
  "https://www.googleapis.com/auth/calendar.events.readonly";

const TOKEN_STORAGE_KEY = "skyNotesGoogleCalendarToken";

const monthLabel = document.getElementById("monthName");
const calendarGrid = document.getElementById("calendarGrid");
const eventList = document.getElementById("calendarEvents");
const connectButton = document.getElementById("connectCalendar");
const calendarStatus = document.getElementById("calendarStatus");

const today = new Date();
today.setHours(12, 0, 0, 0);

let visibleMonth = new Date(
  today.getFullYear(),
  today.getMonth(),
  1
);
let selectedDate = new Date(today);
let events = [];
let accessToken = null;
let tokenClient = null;
let requestNumber = 0;

function saveAccessToken(token, expiresInSeconds) {
  const expiresAt = Date.now() + (Number(expiresInSeconds) || 3600) * 1000;
  // localStorage survives page switches and tab reopens (until token expires).
  localStorage.setItem(
    TOKEN_STORAGE_KEY,
    JSON.stringify({ token, expiresAt })
  );
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
}

function clearAccessToken() {
  accessToken = null;
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
}

function restoreAccessToken() {
  try {
    const raw =
      localStorage.getItem(TOKEN_STORAGE_KEY) ||
      sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (!raw) return null;

    const saved = JSON.parse(raw);
    if (!saved?.token || !saved?.expiresAt) {
      clearAccessToken();
      return null;
    }

    // Refresh a minute early so we don't use an almost-expired token.
    if (Date.now() >= saved.expiresAt - 60_000) {
      clearAccessToken();
      return null;
    }

    // Migrate older sessionStorage saves into localStorage.
    localStorage.setItem(TOKEN_STORAGE_KEY, raw);
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);

    return saved.token;
  } catch {
    clearAccessToken();
    return null;
  }
}

function markCalendarConnected() {
  if (connectButton) connectButton.hidden = true;
  if (calendarStatus) {
    calendarStatus.textContent = "Connected to Google Calendar";
  }
}

const dateKey = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const eventDateKey = (event) => {
  if (event.start?.date) return event.start.date;
  if (event.start?.dateTime) {
    return dateKey(new Date(event.start.dateTime));
  }
  return null;
};

function renderEvents() {
  eventList.replaceChildren();

  const title = document.createElement("div");
  title.className = "calendar-events-title";
  title.textContent = selectedDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric"
  });
  eventList.appendChild(title);

  if (!accessToken) {
    const message = document.createElement("p");
    message.className = "calendar-status";
    message.textContent = "Connect Google Calendar to see events.";
    eventList.appendChild(message);
    return;
  }

  const selectedKey = dateKey(selectedDate);
  const dailyEvents = events.filter((event) => {
    const startKey = eventDateKey(event);
    if (!startKey) return false;

    // Include multi-day and all-day events.
    const endKey = event.end?.date
      ? event.end.date
      : event.end?.dateTime
        ? dateKey(new Date(event.end.dateTime))
        : startKey;

    return startKey <= selectedKey &&
      (event.end?.date
        ? selectedKey < endKey
        : selectedKey <= endKey);
  });

  if (!dailyEvents.length) {
    const message = document.createElement("p");
    message.className = "calendar-status";
    message.textContent = "No events scheduled.";
    eventList.appendChild(message);
    return;
  }

  dailyEvents.forEach((event) => {
    const item = document.createElement("div");
    item.className = "event-item";

    const name = document.createElement("strong");
    name.textContent = event.summary || "Untitled event";
    item.appendChild(name);

    const time = document.createElement("small");
    time.textContent = event.start?.date
      ? "All day"
      : new Date(event.start.dateTime).toLocaleTimeString(
          "en-US",
          { hour: "numeric", minute: "2-digit" }
        );
    item.appendChild(time);

    eventList.appendChild(item);
  });
}

function renderCalendar() {
  if (!monthLabel || !calendarGrid) return;

  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();

  monthLabel.textContent = visibleMonth.toLocaleDateString(
    "en-US",
    { month: "long", year: "numeric" }
  );

  calendarGrid.replaceChildren();

  ["S", "M", "T", "W", "T", "F", "S"].forEach((day) => {
    const heading = document.createElement("span");
    heading.className = "weekday";
    heading.textContent = day;
    calendarGrid.appendChild(heading);
  });

  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let i = 0; i < firstWeekday; i++) {
    const blank = document.createElement("span");
    blank.setAttribute("aria-hidden", "true");
    calendarGrid.appendChild(blank);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day, 12);
    const key = dateKey(date);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "calendar-day";
    button.textContent = day;
    button.setAttribute("aria-label", date.toDateString());

    if (key === dateKey(today)) {
      button.classList.add("today");
    }

    if (key === dateKey(selectedDate)) {
      button.classList.add("selected");
    }

    if (events.some((event) => {
      const startKey = eventDateKey(event);
      if (!startKey) return false;
      const endKey = event.end?.date
        ? event.end.date
        : event.end?.dateTime
          ? dateKey(new Date(event.end.dateTime))
          : startKey;

      return startKey <= key &&
        (event.end?.date ? key < endKey : key <= endKey);
    })) {
      button.classList.add("has-events");
    }

    button.addEventListener("click", () => {
      selectedDate = date;
      renderCalendar();
    });

    calendarGrid.appendChild(button);
  }

  renderEvents();
}

async function loadCalendarEvents() {
  if (!accessToken) return;

  const thisRequest = ++requestNumber;
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();

  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 1);

  calendarStatus.textContent = "Loading events...";

  const params = new URLSearchParams({
    timeMin: start.toISOString(),
    timeMax: end.toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "250"
  });

  try {
    let allEvents = [];
    let nextPageToken = "";

    do {
      if (nextPageToken) {
        params.set("pageToken", nextPageToken);
      } else {
        params.delete("pageToken");
      }

      const response = await fetch(
        "https://www.googleapis.com/calendar/v3/calendars/primary/events?" +
        params.toString(),
        {
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      );

      if (!response.ok) {
        if (response.status === 401) {
          clearAccessToken();
          if (connectButton) {
            connectButton.hidden = false;
            connectButton.textContent = "Reconnect Google Calendar";
          }
          throw new Error("Your session expired. Please reconnect.");
        }
        if (response.status === 403) {
          throw new Error(
            "Calendar API blocked. Enable Google Calendar API and add this site as an Authorized JavaScript origin for the OAuth client."
          );
        }
        throw new Error("Calendar request failed: " + response.status);
      }

      const data = await response.json();
      allEvents.push(...(data.items || []));
      nextPageToken = data.nextPageToken || "";
    } while (nextPageToken && allEvents.length < 1000);

    if (thisRequest !== requestNumber) return;

    events = allEvents;
    calendarStatus.textContent = "Connected to Google Calendar";
    renderCalendar();
  } catch (error) {
    if (thisRequest !== requestNumber) return;
    events = [];
    calendarStatus.textContent = error.message;
    renderCalendar();
  }
}

function connectGoogleCalendar() {
  if (!tokenClient) {
    calendarStatus.textContent =
      "Google sign-in is still loading. Try again.";
    return;
  }

  // Empty prompt reuses prior consent when possible instead of forcing
  // Google sign-in every time.
  tokenClient.requestAccessToken({ prompt: "" });
}

function restoreSavedCalendarSession() {
  if (accessToken) return;

  const savedToken = restoreAccessToken();
  if (!savedToken) return;

  accessToken = savedToken;
  markCalendarConnected();
  loadCalendarEvents();
}

function initializeGoogleCalendar() {
  restoreSavedCalendarSession();

  if (tokenClient) return;

  if (!window.google?.accounts?.oauth2) {
    if (calendarStatus && !accessToken) {
      calendarStatus.textContent =
        "Google authorization could not load. Refresh the page.";
    }
    return;
  }

  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: CLIENT_ID,
    scope: CALENDAR_SCOPE,
    callback: (response) => {
      if (response.error) {
        calendarStatus.textContent =
          "Authorization failed: " + response.error;
        return;
      }

      accessToken = response.access_token;
      saveAccessToken(response.access_token, response.expires_in);
      markCalendarConnected();
      loadCalendarEvents();
    },
    error_callback: (error) => {
      const detail = error?.type || error?.message || "";
      calendarStatus.textContent = detail
        ? "Google authorization failed: " + detail
        : "Google authorization was closed or could not start.";
    }
  });

  if (
    calendarStatus &&
    !accessToken &&
    calendarStatus.textContent.includes("could not load")
  ) {
    calendarStatus.textContent = "Connect to view your events.";
  }
}

document.getElementById("prevMonth")?.addEventListener(
  "click",
  () => {
    visibleMonth = new Date(
      visibleMonth.getFullYear(),
      visibleMonth.getMonth() - 1,
      1
    );
    selectedDate = new Date(
      visibleMonth.getFullYear(),
      visibleMonth.getMonth(),
      1,
      12
    );
    events = [];
    renderCalendar();
    if (accessToken) loadCalendarEvents();
  }
);

document.getElementById("nextMonth")?.addEventListener(
  "click",
  () => {
    visibleMonth = new Date(
      visibleMonth.getFullYear(),
      visibleMonth.getMonth() + 1,
      1
    );
    selectedDate = new Date(
      visibleMonth.getFullYear(),
      visibleMonth.getMonth(),
      1,
      12
    );
    events = [];
    renderCalendar();
    if (accessToken) loadCalendarEvents();
  }
);

connectButton?.addEventListener(
  "click",
  connectGoogleCalendar
);

renderCalendar();

window.initializeGoogleCalendar = initializeGoogleCalendar;
initializeGoogleCalendar();
