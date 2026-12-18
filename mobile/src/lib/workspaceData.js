// LIVE WORKSPACE DATA FOR STUDENT & MENTOR MOBILE MODULES
// Everything here is read from and written to the MongoDB backend API.
// The in-memory arrays only cache the last server response so screens can render synchronously.

import { MONGO_API_BASE_URL, safeFetch, getCurrentUserSession } from "./api";

let coursesState = [];
let menteesState = [];
let reviewsState = [];

const sessionUser = () => getCurrentUserSession()?.user || null;
const sessionEmail = () => (sessionUser()?.email || "").toLowerCase();
const jsonHeaders = { "Content-Type": "application/json" };

export function timeAgo(date) {
  if (!date) return "";
  const diff = Math.max(0, Date.now() - new Date(date).getTime());
  const m = Math.floor(diff / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m} min${m === 1 ? "" : "s"} ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.floor(h / 24);
  return `${d} day${d === 1 ? "" : "s"} ago`;
}

// ==================== COURSES ====================

function mapCourse(c) {
  const lessons = (c.lessons || []).map((l, i) => ({
    id: String(l.id || l._id || `l_${i}`),
    title: l.title || `Lesson ${i + 1}`,
    duration: l.duration || (l.durationMin ? `${l.durationMin}:00` : "Video"),
    completed: !!l.completed,
    videoUrl: l.videoUrl || c.videoUrl || "",
  }));
  return {
    id: String(c.id || c._id),
    title: c.title,
    slug: c.slug || String(c.title || "").toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    level: c.level ? c.level.charAt(0).toUpperCase() + c.level.slice(1) : "Core",
    summary: c.summary || "",
    mentor: typeof c.mentor === "string" ? c.mentor : c.mentor?.name || "",
    mentorEmail: c.mentorEmail || "",
    enrolledCount: c.enrolledCount || 0,
    videoUrl: c.videoUrl || lessons[0]?.videoUrl || "",
    isEnrolled: !!c.isEnrolled,
    certificateEarned: !!c.certificateEarned,
    progress: c.progress || 0,
    lessons,
  };
}

const upsertCourse = (course) => {
  coursesState = coursesState.some((c) => c.id === course.id)
    ? coursesState.map((c) => (c.id === course.id ? course : c))
    : [course, ...coursesState];
  return course;
};

export function getCourses() {
  return [...coursesState];
}

// fetchCourses()                    -> all courses, with the logged-in user's progress
// fetchCourses({ mentorOnly: true }) -> only courses authored by the logged-in mentor
export async function fetchCourses(opts = {}) {
  const params = new URLSearchParams();
  if (sessionEmail()) params.set("email", sessionEmail());
  if (opts.mentorOnly && sessionEmail()) params.set("mentorEmail", sessionEmail());
  const json = await safeFetch(`${MONGO_API_BASE_URL}/courses?${params.toString()}`);
  if (json && Array.isArray(json.data)) {
    coursesState = json.data.map(mapCourse);
  }
  return [...coursesState];
}

export async function createCourse(data) {
  const user = sessionUser();
  const videoUrl = (data.videoUrl || "").trim();
  const lessons = Array.isArray(data.lessons) && data.lessons.length
    ? data.lessons
    : [{ title: `01. ${data.title}`, duration: "Video", videoUrl }];
  const json = await safeFetch(`${MONGO_API_BASE_URL}/courses`, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({
      title: data.title,
      level: data.level || "Core",
      summary: data.summary || "",
      videoUrl,
      mentor: user?.name || data.mentor || "",
      mentorEmail: user?.email || "",
      email: user?.email || "",
      lessons,
    }),
  });
  if (json && json.data) return upsertCourse(mapCourse(json.data));
  return null;
}

export async function updateCourse(courseId, patch) {
  const json = await safeFetch(`${MONGO_API_BASE_URL}/courses/${courseId}?email=${encodeURIComponent(sessionEmail())}`, {
    method: "PUT",
    headers: jsonHeaders,
    body: JSON.stringify(patch),
  });
  if (json && json.data) return upsertCourse(mapCourse(json.data));
  return null;
}

export async function deleteCourse(courseId) {
  await safeFetch(`${MONGO_API_BASE_URL}/courses/${courseId}`, { method: "DELETE" });
  coursesState = coursesState.filter((c) => c.id !== courseId);
}

// Optimistic: returns the updated course immediately, then saves it for the logged-in user.
export function toggleLessonCompleted(courseId, lessonId) {
  coursesState = coursesState.map((course) => {
    if (course.id !== courseId) return course;
    const lessons = course.lessons.map((l) => (l.id === lessonId ? { ...l, completed: !l.completed } : l));
    const doneCount = lessons.filter((l) => l.completed).length;
    return {
      ...course,
      lessons,
      isEnrolled: true,
      progress: lessons.length ? Math.round((doneCount / lessons.length) * 100) : 0,
      certificateEarned: lessons.length > 0 && doneCount === lessons.length,
    };
  });
  const user = sessionUser();
  if (user?.email) {
    safeFetch(`${MONGO_API_BASE_URL}/courses/${courseId}/lessons/${lessonId}/toggle`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ email: user.email, name: user.name }),
    }).then((json) => json?.data && upsertCourse(mapCourse(json.data)));
  }
  return coursesState.find((c) => c.id === courseId);
}

export function toggleCourseEnrollment(courseId) {
  const current = coursesState.find((c) => c.id === courseId);
  const enrolled = !current?.isEnrolled;
  coursesState = coursesState.map((c) =>
    c.id === courseId
      ? { ...c, isEnrolled: enrolled, enrolledCount: Math.max(0, (c.enrolledCount || 0) + (enrolled ? 1 : -1)) }
      : c
  );
  const user = sessionUser();
  if (user?.email) {
    safeFetch(`${MONGO_API_BASE_URL}/courses/${courseId}/enroll`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ email: user.email, name: user.name, enrolled }),
    }).then((json) => json?.data && upsertCourse(mapCourse(json.data)));
  }
  return coursesState.find((c) => c.id === courseId);
}

// ==================== MENTEES ====================

export function getMentees() {
  return [...menteesState];
}

// A mentor sees the students on projects they're assigned to; others see all students.
export async function fetchMentees() {
  const user = sessionUser();
  const q = user?.role === "mentor" && user.email ? `?mentorEmail=${encodeURIComponent(user.email)}` : "";
  const json = await safeFetch(`${MONGO_API_BASE_URL}/mentorship/mentees${q}`);
  if (json && json.success && Array.isArray(json.data)) {
    menteesState = json.data.map((m) => ({
      ...m,
      id: String(m.id || m._id),
      commitTime: m.commitTime ? timeAgo(m.commitTime) : "",
      project: m.project
        ? {
            ...m.project,
            id: String(m.project.id || m.project._id),
            commits: (m.project.commits || []).map((c) => ({
              ...c,
              id: c.hash || c._id,
              time: timeAgo(c.timestamp),
            })),
          }
        : { id: `none_${m.id}`, name: "No project yet", description: "", progress: 0, files: [], commits: [], members: [] },
    }));
  }
  return [...menteesState];
}

// ==================== REVIEWS ====================

const mapReview = (r) => ({
  ...r,
  id: String(r.id || r._id),
  time: timeAgo(r.createdAt),
  comments: r.comments || [],
});

export function getReviews() {
  return [...reviewsState];
}

// Mentors get their review queue; students get reviews of their own PRs.
export async function fetchReviews() {
  const user = sessionUser();
  let q = "";
  if (user?.email) {
    q = user.role === "mentor"
      ? `?mentorEmail=${encodeURIComponent(user.email)}`
      : `?studentEmail=${encodeURIComponent(user.email)}`;
  }
  const json = await safeFetch(`${MONGO_API_BASE_URL}/mentorship/reviews${q}`);
  if (json && json.success && Array.isArray(json.data)) {
    reviewsState = json.data.map(mapReview);
  }
  return [...reviewsState];
}

export function approveReview(reviewId) {
  reviewsState = reviewsState.map((r) => (r.id === reviewId ? { ...r, status: "Approved" } : r));
  safeFetch(`${MONGO_API_BASE_URL}/mentorship/reviews/${reviewId}/status`, {
    method: "PATCH",
    headers: jsonHeaders,
    body: JSON.stringify({ status: "Approved" }),
  });
  return [...reviewsState];
}

export function setReviewStatus(reviewId, status) {
  reviewsState = reviewsState.map((r) => (r.id === reviewId ? { ...r, status } : r));
  safeFetch(`${MONGO_API_BASE_URL}/mentorship/reviews/${reviewId}/status`, {
    method: "PATCH",
    headers: jsonHeaders,
    body: JSON.stringify({ status }),
  });
  return [...reviewsState];
}

export function rateReview(reviewId, stars) {
  reviewsState = reviewsState.map((r) => (r.id === reviewId ? { ...r, rating: stars } : r));
  safeFetch(`${MONGO_API_BASE_URL}/mentorship/reviews/${reviewId}/rate`, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({ rating: stars }),
  });
  return [...reviewsState];
}

export async function addReviewComment(reviewId, text) {
  const user = sessionUser();
  const json = await safeFetch(`${MONGO_API_BASE_URL}/mentorship/reviews/${reviewId}/comments`, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({ author: user?.name || "Member", text, isMentor: user?.role === "mentor" }),
  });
  if (json && json.data) {
    reviewsState = reviewsState.map((r) => (r.id === reviewId ? { ...r, comments: json.data.comments } : r));
  }
  return [...reviewsState];
}

export async function createReview(data) {
  const user = sessionUser();
  const isMentor = user?.role === "mentor";
  const json = await safeFetch(`${MONGO_API_BASE_URL}/mentorship/reviews`, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({
      ...data,
      // The mentor submitting the review is the logged-in user, not a placeholder name.
      mentor: isMentor ? user.name : data.mentor,
      mentorEmail: isMentor ? user.email : data.mentorEmail,
      studentEmail: data.studentEmail || (!isMentor ? user?.email : undefined),
    }),
  });
  if (json && json.data) {
    const review = mapReview(json.data);
    reviewsState = [review, ...reviewsState];
    return review;
  }
  return null;
}
