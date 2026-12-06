

(() => {
  "use strict";

  const CLIENT_ID =
    "399802268425-c2sgs2kbkr143f7klfjvjpmptj8t2vrr.apps.googleusercontent.com";

  const SCOPE =
    "https://www.googleapis.com/auth/calendar.events.readonly";

  const STORAGE_KEY = "skyNotesGoogleCalendarToken";

  const container = document.getElementById(
    "upcomingGoogleEvents"
  );

  if (!container) return;

  let accessToken = null;
  let tokenClient = null;
  let loading = false;

  // ----------------------------------------
  // 1. Restore a previously saved token
  // ----------------------------------------

  function getSavedToken() {
    try {
      const raw =
        localStorage.getItem(STORAGE_KEY) ||
        sessionStorage.getItem(STORAGE_KEY);

      if (!raw) return null;

      const saved = JSON.parse(raw);

      if (
        !saved.token ||
        !saved.expiresAt ||
        Date.now() >= saved.expiresAt - 60000
      ) {
        return null;
      }

      return saved.token;
    } catch (error) {
      console.error("Token restore failed:", error);
      return null;
    }
  }


  function saveToken(token, expiresIn) {
    accessToken = token;

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          token,
          expiresAt:
            Date.now() +
            (Number(expiresIn) || 3600) * 1000
        })
      );
    } catch (error) {
      console.warn("Could not save token:", error);
    }
  }

  function clearToken() {
    accessToken = null;

    try {
      localStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.warn("Could not clear token:", error);
    }
  }

  
  function showMessage(message, showButton = false) {
    container.replaceChildren();

    const paragraph = document.createElement("p");
    paragraph.className = "micro-copy";
    paragraph.textContent = message;

    container.append(paragraph);

    if (showButton) {
      const button = document.createElement("button");

      button.type = "button";
      button.className = "btn btn-outline";
      button.textContent = "Connect Google Calendar";

      button.style.marginTop = "12px";
      button.style.fontSize = "11px";

      button.addEventListener(
        "click",
        connectGoogleCalendar
      );

      container.append(button);
    }
  }

 
  function getEventStart(event) {
    if (event.start?.dateTime) {
      return new Date(event.start.dateTime);
    }

    if (event.start?.date) {
      return new Date(
        event.start.date + "T12:00:00"
      );
    }

    return new Date(NaN);
  }

  
  function renderEvents(events) {
    container.replaceChildren();

    if (events.length === 0) {
      showMessage(
        "No upcoming Google Calendar events in the next 30 days."
      );
      return;
    }

    for (const event of events) {
      const row = document.createElement("div");
      row.className = "event-row";

      const icon = document.createElement("span");
      icon.className = "event-icon";
      icon.textContent = "📅";

      const details = document.createElement("div");
      details.style.minWidth = "0";

      const title = document.createElement("strong");
      title.textContent =
        event.summary || "Untitled event";
      title.style.overflowWrap = "anywhere";

      const date = getEventStart(event);

      const dateText = date.toLocaleDateString(
        "en-US",
        {
          weekday: "short",
          month: "short",
          day: "numeric"
        }
      );

      const timeText = event.start?.date
        ? "All day"
        : date.toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit"
          });

      const subtitle = document.createElement("small");

      subtitle.textContent =
        dateText + " · " + timeText;

      details.append(title, subtitle);

      row.append(icon, details);
      container.append(row);
    }
  }


  async function loadUpcomingEvents() {
    if (loading) return;

    accessToken = accessToken || getSavedToken();

    if (!accessToken) {
      showMessage(
        "Connect Google Calendar to see your upcoming events.",
        true
      );
      return;
    }

    loading = true;

    showMessage("Loading upcoming events...");

    const now = new Date();

    const endDate = new Date(
      now.getTime() + 30 * 24 * 60 * 60 * 1000
    );

    const params = new URLSearchParams({
      timeMin: now.toISOString(),
      timeMax: endDate.toISOString(),
      singleEvents: "true",
      orderBy: "startTime",
      maxResults: "250"
    });

    try {
      const url =
        "https://www.googleapis.com/calendar/v3/" +
        "calendars/primary/events?" +
        params.toString();

      const response = await fetch(url, {
        headers: {
          Authorization: "Bearer " + accessToken
        }
      });

      // Expired or invalid login
      if (response.status === 401) {
        clearToken();

        showMessage(
          "Google Calendar session expired. Please reconnect.",
          true
        );

        return;
      }

      if (response.status === 403) {
        showMessage(
          "Google Calendar access was denied. Please check your Google permissions.",
          true
        );

        return;
      }

      if (!response.ok) {
        throw new Error(
          "Calendar API error: " + response.status
        );
      }

      const data = await response.json();

      const upcomingEvents = (data.items || [])
        .filter((event) => {
          return (
            event.status !== "cancelled" &&
            !Number.isNaN(
              getEventStart(event).getTime()
            )
          );
        })
        .sort((a, b) => {
          return getEventStart(a) - getEventStart(b);
        })
        .slice(0, 5);

      renderEvents(upcomingEvents);

    } catch (error) {
      console.error(
        "Failed to load Google Calendar:",
        error
      );

      showMessage(
        "Could not load Google Calendar events. Please try again.",
        true
      );

    } finally {
      loading = false;
    }
  }



  function connectGoogleCalendar() {
    if (!window.google?.accounts?.oauth2) {
      showMessage(
        "Google sign-in is still loading. Refresh and try again.",
        true
      );
      return;
    }

    if (!tokenClient) {
      tokenClient =
        google.accounts.oauth2.initTokenClient({
          client_id: CLIENT_ID,

          scope: SCOPE,

          callback: (response) => {
            if (
              response.error ||
              !response.access_token
            ) {
              showMessage(
                "Google Calendar authorization failed.",
                true
              );
              return;
            }

            saveToken(
              response.access_token,
              response.expires_in
            );

            loadUpcomingEvents();
          },

          error_callback: (error) => {
            console.error(
              "Google authorization error:",
              error
            );

            showMessage(
              "Google sign-in was cancelled or could not start.",
              true
            );
          }
        });
    }

    tokenClient.requestAccessToken({
      prompt: ""
    });
  }

  loadUpcomingEvents();

  // Refresh when the user comes back to the tab.
  document.addEventListener(
    "visibilitychange",
    () => {
      if (!document.hidden) {
        loadUpcomingEvents();
      }
    }
  );

})();
