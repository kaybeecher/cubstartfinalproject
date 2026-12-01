import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { auth, db } from "./firebaseConfig.js";

const ASSIGNMENTS_COLLECTION = "assignments";

/**
 * @typedef {"low" | "medium" | "high"} Importance
 * @typedef {"todo" | "progress" | "done"} AssignmentStatus
 *
 * @typedef {Object} AssignmentInput
 * @property {string} title
 * @property {string} [course] - optional; matches #taskCourse (not required in HTML)
 * @property {Date | string} deadline - Date object or ISO date string
 * @property {number} estimatedHours
 * @property {Importance} importance
 * @property {AssignmentStatus} [status]
 *
 * @typedef {Object} Assignment
 * @property {string} id
 * @property {string} title
 * @property {string} course
 * @property {import("firebase/firestore").Timestamp | Date | string} deadline
 * @property {number} estimatedHours
 * @property {Importance} importance
 * @property {AssignmentStatus} status
 * @property {string} userId
 * @property {import("firebase/firestore").Timestamp} [createdAt]
 * @property {import("firebase/firestore").Timestamp} [updatedAt]
 */

const VALID_STATUSES = new Set(["todo", "progress", "done"]);

function normalizeStatus(status) {
  if (status === undefined || status === null) {
    return "todo";
  }
  if (!VALID_STATUSES.has(status)) {
    throw new Error('status must be "todo", "progress", or "done".');
  }
  return status;
}

/** Coerce optional #taskCourse to a string (empty allowed). */
function normalizeCourse(course) {
  if (course === undefined || course === null) {
    return "";
  }
  return String(course);
}

/** Coerce #taskHours to a non-negative number. */
function normalizeEstimatedHours(estimatedHours) {
  const value = Number(estimatedHours);
  if (!Number.isFinite(value) || value < 0) {
    throw new Error("estimatedHours must be a non-negative number.");
  }
  return value;
}

function requireCurrentUser() {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("You must be signed in to manage assignments.");
  }
  return user;
}

function toDeadlineDate(deadline) {
  if (deadline instanceof Date) {
    return deadline;
  }
  const parsed = new Date(deadline);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error("deadline must be a valid Date or ISO date string.");
  }
  return parsed;
}

/**
 * Retrieve all assignments for the signed-in user.
 * @returns {Promise<Assignment[]>}
 */
export async function getAssignments() {
  const user = requireCurrentUser();
  const assignmentsQuery = query(
    collection(db, ASSIGNMENTS_COLLECTION),
    where("userId", "==", user.uid)
  );
  const snapshot = await getDocs(assignmentsQuery);

  return snapshot.docs.map((assignmentDoc) => ({
    id: assignmentDoc.id,
    ...assignmentDoc.data(),
  }));
}

/**
 * Add a new assignment for the signed-in user.
 * @param {AssignmentInput} assignmentData
 * @returns {Promise<string>} New document ID
 */
export async function addAssignment(assignmentData) {
  const user = requireCurrentUser();
  const {
    title,
    course,
    deadline,
    estimatedHours,
    importance,
    status = "todo",
  } = assignmentData;

  const docRef = await addDoc(collection(db, ASSIGNMENTS_COLLECTION), {
    title: String(title ?? "").trim(),
    course: normalizeCourse(course),
    deadline: toDeadlineDate(deadline),
    estimatedHours: normalizeEstimatedHours(estimatedHours),
    importance,
    status: normalizeStatus(status),
    userId: user.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}

/**
 * Update an existing assignment.
 * @param {string} assignmentId
 * @param {Partial<AssignmentInput>} updates
 * @returns {Promise<void>}
 */
export async function updateAssignment(assignmentId, updates) {
  requireCurrentUser();

  if (!assignmentId) {
    throw new Error("assignmentId is required.");
  }

  const payload = { ...updates, updatedAt: serverTimestamp() };

  if (updates.deadline !== undefined) {
    payload.deadline = toDeadlineDate(updates.deadline);
  }

  if (updates.status !== undefined) {
    payload.status = normalizeStatus(updates.status);
  }

  if (updates.course !== undefined) {
    payload.course = normalizeCourse(updates.course);
  }

  if (updates.estimatedHours !== undefined) {
    payload.estimatedHours = normalizeEstimatedHours(updates.estimatedHours);
  }

  if (updates.title !== undefined) {
    payload.title = String(updates.title ?? "").trim();
  }

  // Never allow clients to reassign ownership through this helper.
  delete payload.userId;
  delete payload.createdAt;
  delete payload.completed;

  await updateDoc(doc(db, ASSIGNMENTS_COLLECTION, assignmentId), payload);
}

/**
 * Delete an assignment by ID.
 * @param {string} assignmentId
 * @returns {Promise<void>}
 */
export async function deleteAssignment(assignmentId) {
  requireCurrentUser();

  if (!assignmentId) {
    throw new Error("assignmentId is required.");
  }

  await deleteDoc(doc(db, ASSIGNMENTS_COLLECTION, assignmentId));
}
