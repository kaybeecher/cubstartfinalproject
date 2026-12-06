# ✦ Sky Notes

### A little more clarity. A lot more progress.

**Sky Notes — A Student Productivity Dashboard**

Welcome to **Sky Notes** — a cozy, all-in-one digital study space created to help students stay organized, build focused study habits, and appreciate their progress along the way.

Rather than treating productivity as a race to finish everything, Sky Notes is designed around a gentler idea: **small steps, taken consistently, can lead to meaningful growth.**

The website brings together assignment planning, a focus timer, study analytics, and an optional Google Calendar view in one welcoming workspace.

🌐 **Live Website:**  
https://lisaliu060306-art.github.io/cubstartfinalproject/

💻 **GitHub Repository:**  
https://github.com/lisaliu060306-art/cubstartfinalproject

---

## ✦ About This Project

Sky Notes was developed as a **Cubstart Final Project**, combining frontend web development, Firebase services, data visualization, and Google API integration.

The idea came from a familiar student experience: assignments live in one place, schedules in another, and study time often goes untracked. Moving among different tools can make even simple planning feel overwhelming.

Sky Notes brings these parts of student life into a single, thoughtfully designed environment. Its interface uses soft colors, friendly messages, and visual progress indicators to make managing schoolwork feel less intimidating and more rewarding.

It is more than a to-do list. **It is a space to plan, focus, and reflect.**

---

## ☁️ What You'll Find

### 🏡 Personal Dashboard

The Dashboard serves as the home of Sky Notes — a quick snapshot of what matters today.

It brings together:

- A personalized welcome message
- Today's assignments and upcoming responsibilities
- A monthly mini calendar
- Weekly productivity activity
- Task completion progress
- A preview of recent focus habits
- Shortcuts to the rest of the study workspace

The goal is to give students a calm starting point before a busy day.

### 📚 Assignment Management

The Assignments page transforms a traditional task list into an easy-to-understand workflow.

Students can:

- Create and organize assignments by course
- Add deadlines and estimated work hours
- Set task importance
- Move assignments through **To Do**, **In Progress**, and **Done**
- Update or delete tasks as plans change
- See completed work reflected in progress statistics

By making each task visible and manageable, Sky Notes helps turn a long list of responsibilities into smaller next steps.

### ⏳ Focus Timer

Sometimes the hardest part of studying is simply getting started.

Sky Notes includes a Pomodoro-inspired timer with:

- **25-minute focus sessions**
- **5-minute short breaks**
- **15-minute long breaks**
- Start, pause, resume, and reset controls
- Automatic saving of completed focus sessions to Firebase

Instead of measuring productivity only by the number of completed tasks, the timer encourages students to give their full attention to the process of learning.

### 📈 Analytics & Study Activity

The Analytics page turns everyday work into a visual story of progress.

It includes:

- Estimated study effort from completed assignments
- Completed-task counts
- Actual focus time recorded by the timer
- Average focus-session duration
- Weekly study activity
- A recent progress trend
- Course-by-course completion progress
- A breakdown of **Done**, **In Progress**, and **To Do** tasks
- A downloadable CSV report

**A small but important distinction:** estimated assignment hours and actual timer-recorded study time are shown separately. Completed-task activity currently uses the task's last-updated date as an approximation when an exact completion timestamp is unavailable.

The intention is not to turn studying into a competition, but to make effort visible — even when progress happens one small task at a time.

### 🗓️ Google Calendar Integration

Sky Notes also offers an optional Google Calendar connection on the Dashboard.

With permission, students can view their Google Calendar events alongside their assignments and other study tools. The integration requests **read-only calendar event access**; it does not create, edit, or delete Google Calendar events.

The current browser-based connection uses temporary Google access tokens, so reconnecting may sometimes be necessary. Improving connection persistence across navigation is an ongoing development priority.

### 🔐 Google Sign-In & Cloud Data

Sky Notes uses **Firebase Authentication** for Google sign-in and **Cloud Firestore** to store assignment and completed focus-session data.

This makes it possible to build a personalized study workspace with data linked to each signed-in account. Firestore security rules are designed to restrict access to a user's own records.

---

## ✦ Interactive Features

The project includes several small interactions intended to make the experience natural and enjoyable:

- ✦ Personalized dashboard greetings
- 📋 Editable assignment cards and status controls
- 📅 Clickable calendar dates and event previews
- ⏱️ Interactive Pomodoro countdown
- 🌿 Weekly study activity bars
- 📊 Course progress indicators and task breakdown charts
- 💾 Firebase-backed task and focus-session records
- 📤 CSV analytics export
- 📱 Layouts that adapt to different screen sizes

Every interaction is meant to support the same idea: **make the next step easier to see.**

---

## 🛠️ Built With

Sky Notes is built using:

- **HTML5** — page structure and content
- **CSS3** — layout, responsive styling, and visual design
- **JavaScript (ES Modules)** — interactive functionality and data rendering
- **Firebase Authentication** — Google account sign-in
- **Cloud Firestore** — assignment and focus-session persistence
- **Google Identity Services** — authorization for Google Calendar
- **Google Calendar API** — read-only event retrieval
- **GitHub Pages** — static website deployment

The project uses **vanilla JavaScript** for its frontend interactions rather than a large UI framework.

---

## 🎨 Design Philosophy

The visual identity of Sky Notes is inspired by a peaceful study corner: a warm desk, a fresh notebook, and a little space to think.

Its design language combines:

- 🍑 Soft peach and coral accents
- 🤍 Cream and warm neutral backgrounds
- 🌿 Gentle green progress indicators
- ☁️ Rounded cards and approachable layouts
- ✨ Friendly typography and encouraging microcopy
- 📖 Clear structure without unnecessary visual clutter

I wanted the experience to feel inviting rather than demanding — a place where planning and productivity can coexist with kindness toward yourself.

**Productivity should help you learn, not make you feel rushed.**

---

## 💻 Run Sky Notes Locally

**1. Clone the repository:**

```bash
git clone https://github.com/lisaliu060306-art/cubstartfinalproject.git
cd cubstartfinalproject
```

**2. Start a local server:**

```bash
python3 -m http.server 5500
```

**3. Open the app:**

Visit `http://localhost:5500` in your browser.

The project uses browser JavaScript modules, so opening the HTML files through a local server is recommended.

**Firebase setup:** To run your own independent deployment, create a Firebase project, enable Google sign-in and Cloud Firestore, and replace the configuration in `firebaseConfig.js` with your own web app credentials. Deploy the rules in `firestore.rules` to the matching Firebase project. Google Calendar integration additionally requires a Google Cloud OAuth web client, the Google Calendar API, and an authorized JavaScript origin for your development or hosted site.

Never put OAuth client secrets or other private credentials into the public repository.

---

## 🗂️ Project Structure

The main files are organized around the core parts of the experience:

```text
cubstartfinalproject/
├── index.html                # Entry-point redirect
├── login.html                # Google sign-in page
├── dashboard.html            # Main student dashboard
├── assignments.html          # Assignment board
├── progress.html             # Analytics and study activity
├── timer.html                # Pomodoro timer
├── style.css                 # Shared visual styling
├── google-calendar.css       # Calendar styling
├── script.js                 # Assignment and dashboard interactions
├── assignmentService.js      # Firestore assignment operations
├── analytics.js              # Analytics charts and CSV export
├── focusTimer.js             # Timer controls
├── focusService.js           # Focus-session storage
├── google-calendar.js        # Calendar connection and events
├── auth.js                   # Google sign-in logic
├── firebaseConfig.js         # Firebase initialization
├── firestore.rules           # Database security rules
└── README.md                 # Project documentation
```

---

## 🌱 What's Next

Sky Notes is an evolving project. Ideas for future improvements include:

- Making Google Calendar stay connected more reliably when navigating between pages
- Recording exact task-completion timestamps for more precise analytics
- Adding richer study trends and personal insights
- Improving the experience on smaller screens
- Expanding accessibility and usability testing
- Adding more ways to celebrate milestones and maintain healthy study routines

Each new feature should make the workspace more helpful without making it more complicated.

---

## 👩🏻‍💻 About the Creator

**Qingyang (Lisa) Liu**  
UC Berkeley · Applied Mathematics & Physics  
Interests in education, software development, data, and design

Sky Notes grew out of an interest in combining technology with the everyday experience of learning. It is an opportunity to explore how small design decisions and useful software tools can make studying feel more organized, accessible, and encouraging.

---

## ✦ Version

**Sky Notes — Cubstart Final Project**  
**December 2026**

Sky Notes is a work in progress, built to grow alongside the students who use it.

It is not just a place to keep track of assignments.  
**It is a little space to make progress, one day at a time. ☁️**
