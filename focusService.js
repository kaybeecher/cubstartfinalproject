// Firestore persistence for completed Sky Notes Pomodoro focus sessions.
import { auth, db } from "./firebaseConfig.js";
import {
  addDoc, collection, getDocs, query, serverTimestamp, where
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const COLLECTION = "focusSessions";

/** A completed focus session is stored once, never for breaks or resets. */
export async function saveFocusSession({
  startedAt,
  endedAt,
  durationMinutes,
  durationSeconds
}) {
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in before recording a focus session.");
  if (!(startedAt instanceof Date) || !(endedAt instanceof Date)) {
    throw new Error("Focus session timestamps must be Date objects.");
  }
  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0 || durationMinutes > 180) {
    throw new Error("Invalid focus session duration.");
  }

const recordedSeconds = Number.isFinite(durationSeconds)
  ? Math.round(durationSeconds)
  : Math.round(durationMinutes * 60);

if (recordedSeconds <= 0 || recordedSeconds > 180 * 60) {
  throw new Error("Invalid focus session duration.");
}
  const result = await addDoc(collection(db, COLLECTION), {
   userId: user.uid,
mode: "focus",
startedAt,
endedAt,
durationMinutes: recordedSeconds / 60,
createdAt: serverTimestamp(),
  });
  return result.id;
}

/** Only return documents belonging to the currently signed-in user. */
export async function getFocusSessions() {
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in to see focus sessions.");
  const snapshot = await getDocs(query(
    collection(db, COLLECTION),
    where("userId", "==", user.uid)
  ));
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}
