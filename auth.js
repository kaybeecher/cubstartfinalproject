
import { auth } from './firebaseConfig.js';
import {
  GoogleAuthProvider,
  signInWithPopup
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';

const provider = new GoogleAuthProvider();

const googleButton = document.getElementById('googleSignIn');
const errorText = document.getElementById('loginError');

googleButton.addEventListener('click', async () => {
  googleButton.disabled = true;
  errorText.textContent = '';

  try {
    // Already signed in — go to the app instead of opening Google again.
    await auth.authStateReady();
    if (auth.currentUser) {
      window.location.href = 'dashboard.html';
      return;
    }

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
