import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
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
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db, firebaseConfig };
