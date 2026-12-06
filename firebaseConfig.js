import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  browserLocalPersistence,
  getAuth,
  indexedDBLocalPersistence,
  initializeAuth,
  setPersistence,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Sky Notes web app — cubstart-final-project-d3ea6
const firebaseConfig = {
  apiKey: "AIzaSyCmX6yc5L2R2ffmv0fkUbaaVUr3wrdqnSM",
  authDomain: "cubstart-final-project-d3ea6.firebaseapp.com",
  projectId: "cubstart-final-project-d3ea6",
  storageBucket: "cubstart-final-project-d3ea6.firebasestorage.app",
  messagingSenderId: "399802268425",
  appId: "1:399802268425:web:56c20286888762611531d8",
  measurementId: "G-WNGMVNZF2V",
};

const app = initializeApp(firebaseConfig);

let auth;
try {
  // Prefer durable browser storage so login survives page switches.
  auth = initializeAuth(app, {
    persistence: [indexedDBLocalPersistence, browserLocalPersistence],
  });
} catch {
  auth = getAuth(app);
}

// Reinforce local persistence even if Auth was already initialized.
setPersistence(auth, browserLocalPersistence).catch(() => {
  // Ignore if persistence cannot be changed in this browser context.
});

const db = getFirestore(app);

export { app, auth, db, firebaseConfig };
