const service = require("../services/course.service");
const Course = require("../models/course.model");
const User = require("../models/user.model");
const asyncHandler = require("../utils/asyncHandler");

const isObjectId = (v) => typeof v === "string" && /^[0-9a-fA-F]{24}$/.test(v);
const findCourse = (idOrSlug) =>
  isObjectId(idOrSlug) ? Course.findById(idOrSlug) : Course.findOne({ slug: idOrSlug });

const viewerEmail = (req) =>
  String(req.query.email || req.body?.email || req.body?.userEmail || req.user?.email || "")
    .toLowerCase()
    .trim();

// Shapes a course for clients. When an email is given, adds that user's enrollment and lesson progress.
function present(course, email) {
  const c = course.toObject ? course.toObject() : course;
  const enrollments = c.enrollments || [];
  const mine = email ? enrollments.find((e) => e.email === email) : null;
  const done = new Set(mine?.completedLessons || []);
  const lessons = (c.lessons || []).map((l) => ({
    ...l,
    id: String(l._id),
    completed: email ? done.has(String(l._id)) : !!l.completed,
  }));
  const { enrollments: _omit, ...rest } = c;
  return {
    ...rest,
    id: String(c._id),
    lessons,
    enrolledCount: enrollments.length,
    isEnrolled: !!mine,
    progress: lessons.length ? Math.round((done.size / lessons.length) * 100) : 0,
    certificateEarned: !!mine && lessons.length > 0 && lessons.every((l) => l.completed),
  };
}

// GET /courses?email=&mentorEmail=
exports.list = asyncHandler(async (req, res) => {
  const email = viewerEmail(req);
  const filter = {};
  if (req.query.mentorEmail) filter.mentorEmail = String(req.query.mentorEmail).toLowerCase().trim();
  const courses = await Course.find(filter).sort({ createdAt: -1 }).lean();
  const data = courses.map((c) => present(c, email));
  res.json({ success: true, count: data.length, data });
});

// GET /courses/:slug (slug or id)
exports.getBySlug = asyncHandler(async (req, res) => {
  const course = await findCourse(req.params.slug);
  if (!course) return res.status(404).json({ success: false, message: "Course not found" });
  res.json({ success: true, data: present(course, viewerEmail(req)) });
});

// POST /courses
exports.create = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  if (payload.mentorEmail) {
    payload.mentorEmail = String(payload.mentorEmail).toLowerCase().trim();
    const mentor = await User.findOne({ email: payload.mentorEmail });
    if (mentor) {
      payload.mentorId = mentor._id;
      if (!payload.mentor) payload.mentor = mentor.name;
    }
  }
  if (!Array.isArray(payload.lessons) || payload.lessons.length === 0) {
    payload.lessons = [
      { title: `01. ${payload.title}`, duration: "15:00", videoUrl: payload.videoUrl || "" },
    ];
  }
  // Slugs must be unique: suffix when the title is reused.
  const base = (payload.slug || payload.title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  let slug = base;
  for (let i = 2; await Course.exists({ slug }); i++) slug = `${base}-${i}`;
  payload.slug = slug;
  const course = await service.create(payload);
  res.status(201).json({ success: true, data: present(course, viewerEmail(req)) });
});

// PUT/PATCH /courses/:id
exports.update = asyncHandler(async (req, res) => {
  const course = await findCourse(req.params.id);
  if (!course) return res.status(404).json({ success: false, message: "Course not found" });
  const allowed = ["title", "level", "summary", "videoUrl", "mentor", "lessons"];
  for (const k of allowed) if (req.body[k] !== undefined) course[k] = req.body[k];
  await course.save();
  await service.invalidate();
  res.json({ success: true, data: present(course, viewerEmail(req)) });
});

// DELETE /courses/:id
exports.delete = asyncHandler(async (req, res) => {
  const deleted = await service.delete(req.params.id);
  if (!deleted) return res.status(404).json({ success: false, message: "Course not found" });
  res.json({ success: true, message: "Course deleted successfully" });
});

// POST /courses/:id/enroll { email, name } — toggles enrollment unless `enrolled` is given
exports.enroll = asyncHandler(async (req, res) => {
  const email = viewerEmail(req);
  if (!email) return res.status(400).json({ success: false, message: "email is required" });
  const course = await findCourse(req.params.id);
  if (!course) return res.status(404).json({ success: false, message: "Course not found" });
  const idx = course.enrollments.findIndex((e) => e.email === email);
  const want = req.body.enrolled !== undefined ? !!req.body.enrolled : idx === -1;
  if (want && idx === -1) course.enrollments.push({ email, name: req.body.name || "", completedLessons: [] });
  if (!want && idx !== -1) course.enrollments.splice(idx, 1);
  await course.save();
  await service.invalidate();
  res.json({ success: true, data: present(course, email) });
});

// POST /courses/:id/lessons/:lessonId/toggle { email } — marks a lesson done/undone for that user
exports.toggleLesson = asyncHandler(async (req, res) => {
  const email = viewerEmail(req);
  if (!email) return res.status(400).json({ success: false, message: "email is required" });
  const course = await findCourse(req.params.id);
  if (!course) return res.status(404).json({ success: false, message: "Course not found" });
  if (!course.lessons.id(req.params.lessonId)) {
    return res.status(404).json({ success: false, message: "Lesson not found" });
  }
  let enrollment = course.enrollments.find((e) => e.email === email);
  if (!enrollment) {
    course.enrollments.push({ email, name: req.body.name || "", completedLessons: [] });
    enrollment = course.enrollments[course.enrollments.length - 1];
  }
  const lid = String(req.params.lessonId);
  const done = enrollment.completedLessons.includes(lid);
  enrollment.completedLessons = done
    ? enrollment.completedLessons.filter((x) => x !== lid)
    : [...enrollment.completedLessons, lid];
  await course.save();
  await service.invalidate();
  res.json({ success: true, data: present(course, email) });
});
