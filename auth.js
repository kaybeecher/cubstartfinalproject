
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';

const firebaseConfig = {
  apiKey: 'PASTE_API_KEY',
  authDomain: 'PASTE_PROJECT_ID.firebaseapp.com',
  projectId: 'PASTE_PROJECT_ID',
  appId: 'PASTE_APP_ID'
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

const googleButton = document.getElementById('googleSignIn');
const errorText = document.getElementById('loginError');

googleButton.addEventListener('click', async () => {
  googleButton.disabled = true;
  errorText.textContent = '';

  try {
    await signInWithPopup(auth, provider);
    window.location.href = 'dashboard.html';
  } catch (error) {
    console.error('Sign-in failed:', error);
    errorText.textContent =
      error.code === 'auth/popup-closed-by-user'
        ? 'Sign-in was cancelled. Try again whenever you’re ready.'
        : 'Something went wrong signing in. Please try again.';
    googleButton.disabled = false;
  }
});
