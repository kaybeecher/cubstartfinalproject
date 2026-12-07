
// priority.js
// Calculates assignment urgency and overall priority.

// Convert a Firestore Timestamp, Date, or date string into a Date.
function toDeadlineDate(deadline) {
  if (!deadline) return null;

  let date;

  if (typeof deadline.toDate === "function") {
    date = deadline.toDate();
  } else if (deadline instanceof Date) {
    date = deadline;
  } else if (typeof deadline === "string") {
    // Treat YYYY-MM-DD as a local calendar date.
    const match = deadline.match(/^(\d{4})-(\d{2})-(\d{2})$/);

    if (match) {
      date = new Date(
        Number(match[1]),
        Number(match[2]) - 1,
        Number(match[3]),
        12
      );
    } else {
      date = new Date(deadline);
    }
  } else {
    return null;
  }

  return Number.isNaN(date.getTime()) ? null : date;
}

// Calculate whole calendar days between today and the deadline.
// Today = 0, tomorrow = 1, yesterday = -1.
export function getDaysRemaining(deadline, today = new Date()) {
  const dueDate = toDeadlineDate(deadline);

  if (!dueDate) return null;

  const todayStart = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  const dueStart = Date.UTC(
    dueDate.getFullYear(),
    dueDate.getMonth(),
    dueDate.getDate()
  );

  return Math.round((dueStart - todayStart) / 86400000);
}

// Assign a color based on deadline urgency.
export function getUrgencyColor(daysRemaining) {
  if (daysRemaining === null) return "green";

  if (daysRemaining <= 2) return "red";
  if (daysRemaining <= 7) return "yellow";

  return "green";
}

// Convert importance into points.
function getImportancePoints(importance) {
  const points = {
    high: 30,
    medium: 20,
    low: 10
  };

  return points[importance] ?? 0;
}

// Calculate an overall priority score.
// Higher scores should be recommended first.
export function getAssignmentPriority(assignment, today = new Date()) {
  const daysRemaining = getDaysRemaining(assignment.deadline, today);

  let deadlinePoints = 0;

  if (daysRemaining === null) {
    deadlinePoints = 0;
  } else if (daysRemaining < 0) {
    deadlinePoints = 110; // overdue
  } else if (daysRemaining === 0) {
    deadlinePoints = 100; // due today
  } else if (daysRemaining <= 2) {
    deadlinePoints = 90;
  } else if (daysRemaining <= 7) {
    deadlinePoints = 70;
  } else if (daysRemaining <= 14) {
    deadlinePoints = 45;
  } else {
    deadlinePoints = 20;
  }

  const importancePoints = getImportancePoints(
    assignment.importance
  );

  const hours = Math.max(0, Number(assignment.estimatedHours) || 0);

  // Longer assignments receive extra points so they are not
  // continually pushed aside until the last minute.
  const timePoints = Math.min(hours * 2, 20);

  const priorityScore =
    deadlinePoints + importancePoints + timePoints;

  return {
    daysRemaining,
    urgency: getUrgencyColor(daysRemaining),
    priorityScore
  };
}

// Rank unfinished assignments from highest to lowest priority.
export function rankAssignments(assignments, today = new Date()) {
  return assignments
    .filter((assignment) => assignment.status !== "done")
    .map((assignment) => ({
      ...assignment,
      ...getAssignmentPriority(assignment, today)
    }))
    .sort((a, b) => {
      // First: highest overall score.
      if (b.priorityScore !== a.priorityScore) {
        return b.priorityScore - a.priorityScore;
      }

      // Tie-breaker: sooner deadline first.
      if (a.daysRemaining !== b.daysRemaining) {
        if (a.daysRemaining === null) return 1;
        if (b.daysRemaining === null) return -1;

        return a.daysRemaining - b.daysRemaining;
      }

      // Final tie-breaker: longer assignments first.
      return Number(b.estimatedHours || 0) -
        Number(a.estimatedHours || 0);
    });
}
