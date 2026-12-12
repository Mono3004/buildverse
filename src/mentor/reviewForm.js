// Shared validation for the "queue code review" forms (overview + reviews tabs).
export function validateReviewForm({ student, pr, project = "", query = "" }) {
  const e = {};
  if (!student) e.student = "Student name is required.";
  else if (student.length > 60) e.student = "Max 60 characters.";
  if (!pr) e.pr = "Pull request title is required.";
  else if (pr.length > 120) e.pr = "Max 120 characters.";
  if (project.length > 80) e.project = "Max 80 characters.";
  if (query.length > 500) e.query = "Max 500 characters.";
  return e;
}

export const SAVE_FAILED =
  "Couldn't reach the mentorship server. Nothing was saved; please try again.";
