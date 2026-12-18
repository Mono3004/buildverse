const User = require("../models/user.model");
const Project = require("../models/project.model");
const Review = require("../models/review.model");

// GET /api/v1/mentorship/mentees?mentorEmail=
// With mentorEmail: only students whose projects that mentor is assigned to.
exports.getMentees = async (req, res, next) => {
  try {
    const mentorEmail = String(req.query.mentorEmail || "").toLowerCase().trim();
    const projectFilter = mentorEmail ? { mentorEmail } : {};
    const projects = await Project.find(projectFilter).sort({ createdAt: -1 });

    let students;
    if (mentorEmail) {
      const emails = new Set();
      projects.forEach((p) => {
        if (p.ownerEmail) emails.add(p.ownerEmail);
        (p.members || []).forEach((m) => m.email && emails.add(m.email));
      });
      students = await User.find({ role: "student", email: { $in: [...emails] } }).sort({ createdAt: -1 });
    } else {
      students = await User.find({ role: "student" }).sort({ createdAt: -1 });
    }

    const pendingByStudent = {};
    const pending = await Review.find({ status: { $in: ["Pending", "Under Review"] } }).select("studentEmail student");
    pending.forEach((r) => {
      const k = r.studentEmail || r.student;
      pendingByStudent[k] = (pendingByStudent[k] || 0) + 1;
    });

    const mentees = students.map((s) => {
      const owned = projects.filter(
        (p) =>
          p.ownerEmail === s.email ||
          String(p.userId) === String(s._id) ||
          (p.members || []).some((m) => m.email === s.email)
      );
      const p = owned.find((op) => op.ownerEmail === s.email) || owned[0] || null;
      const lastCommit = p?.commits?.[0];
      const pendingCount = pendingByStudent[s.email] || pendingByStudent[s.name] || 0;
      return {
        id: s._id,
        name: s.name,
        email: s.email,
        bio: s.bio || "",
        avatar: s.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(s.name)}`,
        gitPoints: s.gitPoints || 0,
        buildverseScore: s.buildverseScore || s.gitPoints || 0,
        skills: s.skills || [],
        github: s.github || "",
        track: (p?.stack || []).slice(0, 2).join(" · ") || "Full Stack",
        status: pendingCount ? "Review Needed" : "Active",
        progress: p ? p.progress : 0,
        pendingReviews: pendingCount,
        lastCommit: lastCommit?.message || "",
        commitTime: lastCommit?.timestamp || null,
        projects: owned.map((op) => ({ id: op._id, name: op.name, progress: op.progress, repoUrl: op.repoUrl })),
        project: p
          ? {
              id: p._id,
              name: p.name,
              description: p.description,
              progress: p.progress,
              branch: p.branch || "main",
              repoUrl: p.repoUrl || "",
              status: p.progress === 100 ? "Completed" : "Active Building",
              files: p.files || [],
              commits: p.commits || [],
              members: p.members || [],
              mentorName: p.mentorName,
            }
          : null,
      };
    });

    res.json({ success: true, count: mentees.length, data: mentees });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/mentorship/reviews
exports.getReviews = async (req, res, next) => {
  try {
    const { userId, studentName } = req.query;
    const mentorEmail = String(req.query.mentorEmail || "").toLowerCase().trim();
    const studentEmail = String(req.query.studentEmail || "").toLowerCase().trim();

    let query = {};
    if (mentorEmail) query = { mentorEmail };
    else if (studentEmail) query = { studentEmail };

    if (!mentorEmail && !studentEmail && userId) {
      // Find user to get their name for name-based matching
      let studentId = null;
      let namePattern = null;
      try {
        const user = await User.findById(userId);
        if (user) {
          studentId = user._id;
          namePattern = new RegExp(user.name, "i");
        }
      } catch { /* ignore bad id */ }

      if (studentId || namePattern) {
        const conditions = [];
        if (studentId) conditions.push({ studentId });
        if (namePattern) conditions.push({ student: namePattern });
        query = { $or: conditions };
      }
    } else if (!mentorEmail && !studentEmail && studentName) {
      query = { student: new RegExp(studentName, "i") };
    }

    const reviews = await Review.find(query).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: reviews.length,
      data: reviews.map((r) => ({
        id: r._id,
        student: r.student,
        studentId: r.studentId,
        project: r.project,
        projectId: r.projectId,
        PR: r.PR,
        status: r.status,
        query: r.query,
        rating: r.rating || 0,
        gitPoints: r.gitPoints || 0,
        comments: r.comments || [],
        mentor: r.mentor || "",
        mentorEmail: r.mentorEmail || "",
        studentEmail: r.studentEmail || "",
        prUrl: r.prUrl || "",
        createdAt: r.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/mentorship/reviews
exports.createReview = async (req, res, next) => {
  try {
    const { student, project, PR, query, studentEmail, mentor, mentorEmail, prUrl, projectId, status, rating, comment } = req.body;
    const validStatus = ["Pending", "Approved", "Changes Requested", "Under Review"].includes(status) ? status : "Pending";
    const stars = Math.min(5, Math.max(0, Number(rating) || 0));
    if (!student || !PR) {
      return res.status(400).json({ success: false, message: "Student and PR title are required" });
    }

    // Try finding matching student user
    const escapeRe = (v) => String(v).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const studentUser = studentEmail
      ? await User.findOne({ email: String(studentEmail).toLowerCase().trim() })
      : await User.findOne({
          $or: [{ name: new RegExp(`^${escapeRe(student)}$`, "i") }, { email: String(student).toLowerCase() }],
        });
    let mentorUser = mentorEmail ? await User.findOne({ email: String(mentorEmail).toLowerCase().trim() }) : null;
    let linkedProject = projectId && /^[0-9a-fA-F]{24}$/.test(projectId) ? await Project.findById(projectId) : null;
    if (!linkedProject && studentUser) linkedProject = await Project.findOne({ ownerEmail: studentUser.email });
    if (!mentorUser && linkedProject?.mentorEmail) mentorUser = await User.findOne({ email: linkedProject.mentorEmail });

    const newReview = await Review.create({
      student: student.trim(),
      studentId: studentUser ? studentUser._id : undefined,
      studentEmail: studentUser?.email || String(studentEmail || "").toLowerCase(),
      project: project?.trim() || linkedProject?.name || "Workspace Project",
      projectId: linkedProject?._id,
      prUrl: prUrl || "",
      PR: PR.trim(),
      status: validStatus,
      query: query || "",
      rating: stars,
      gitPoints: (validStatus === "Approved" ? 50 : 0) + stars * 20,
      comments: query
        ? [{ author: studentUser?.name || student, text: query, isMentor: false, createdAt: new Date() }]
        : [],
      mentor: mentorUser?.name || mentor || "",
      mentorEmail: mentorUser?.email || String(mentorEmail || "").toLowerCase(),
      mentorId: mentorUser?._id,
    });

    if (comment && String(comment).trim()) {
      newReview.comments.push({ author: mentorUser?.name || mentor || "Mentor", text: String(comment).trim(), isMentor: true });
      await newReview.save();
    }
    if (studentUser && newReview.gitPoints > 0) {
      await User.findByIdAndUpdate(studentUser._id, { $inc: { gitPoints: newReview.gitPoints, buildverseScore: newReview.gitPoints } });
    }

    res.status(201).json({
      success: true,
      data: {
        id: newReview._id,
        student: newReview.student,
        studentId: newReview.studentId,
        project: newReview.project,
        PR: newReview.PR,
        status: newReview.status,
        query: newReview.query,
        rating: newReview.rating,
        gitPoints: newReview.gitPoints,
        comments: newReview.comments,
        mentor: newReview.mentor,
        mentorEmail: newReview.mentorEmail,
        studentEmail: newReview.studentEmail,
        prUrl: newReview.prUrl,
        createdAt: newReview.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/mentorship/reviews/:id/status
exports.updateReviewStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ["Pending", "Approved", "Changes Requested", "Under Review"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({ success: false, message: "Review not found" });
    }

    const prevStatus = review.status;
    review.status = status;

    // If approving for the first time, award +50 GitPoints to student
    let awardedPoints = 0;
    if (status === "Approved" && prevStatus !== "Approved") {
      awardedPoints = 50;
      review.gitPoints = (review.gitPoints || 0) + awardedPoints;

      if (review.studentId) {
        await User.findByIdAndUpdate(review.studentId, {
          $inc: { gitPoints: awardedPoints, buildverseScore: awardedPoints },
        });
      } else {
        // Find by name match
        await User.findOneAndUpdate(
          { name: new RegExp(review.student, "i") },
          { $inc: { gitPoints: awardedPoints, buildverseScore: awardedPoints } }
        );
      }
    }

    await review.save();

    res.json({
      success: true,
      message: `Review status updated to ${status}`,
      data: {
        id: review._id,
        status: review.status,
        gitPoints: review.gitPoints,
        awardedPoints,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/mentorship/reviews/:id/comments
exports.addReviewComment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { author, text, isMentor } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, message: "Comment text is required" });
    }

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({ success: false, message: "Review not found" });
    }

    const comment = {
      author: author || (isMentor ? "Mentor" : "Student"),
      text: text.trim(),
      isMentor: Boolean(isMentor),
      createdAt: new Date(),
    };

    review.comments.push(comment);

    // Review engagement bonus: +10 GitPoints
    const bonus = 10;
    review.gitPoints = (review.gitPoints || 0) + bonus;

    if (review.studentId) {
      await User.findByIdAndUpdate(review.studentId, {
        $inc: { gitPoints: bonus, buildverseScore: bonus },
      });
    } else {
      await User.findOneAndUpdate(
        { name: new RegExp(review.student, "i") },
        { $inc: { gitPoints: bonus, buildverseScore: bonus } }
      );
    }

    await review.save();

    res.status(201).json({
      success: true,
      message: "Comment added successfully (+10 GitPoints awarded)",
      data: {
        id: review._id,
        comments: review.comments,
        gitPoints: review.gitPoints,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/mentorship/reviews/:id/rate
exports.rateReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rating } = req.body;

    const stars = Number(rating);
    if (isNaN(stars) || stars < 1 || stars > 5) {
      return res.status(400).json({ success: false, message: "Rating must be between 1 and 5" });
    }

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({ success: false, message: "Review not found" });
    }

    const oldRating = review.rating || 0;
    review.rating = stars;

    // GitPoints formula: 20 points per star
    const pointDelta = (stars - oldRating) * 20;
    if (pointDelta > 0) {
      review.gitPoints = (review.gitPoints || 0) + pointDelta;

      if (review.studentId) {
        await User.findByIdAndUpdate(review.studentId, {
          $inc: { gitPoints: pointDelta, buildverseScore: pointDelta },
        });
      } else {
        await User.findOneAndUpdate(
          { name: new RegExp(review.student, "i") },
          { $inc: { gitPoints: pointDelta, buildverseScore: pointDelta } }
        );
      }
    }

    await review.save();

    res.json({
      success: true,
      message: `Rated ${stars} stars! Added ${pointDelta > 0 ? pointDelta : 0} GitPoints to student score.`,
      data: {
        id: review._id,
        rating: review.rating,
        gitPoints: review.gitPoints,
        pointsAwarded: pointDelta > 0 ? pointDelta : 0,
      },
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/mentorship/reviews/:id/query
exports.setReviewQuery = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { query } = req.body;

    const review = await Review.findByIdAndUpdate(
      id,
      { query: query ? query.trim() : "" },
      { new: true }
    );

    if (!review) {
      return res.status(404).json({ success: false, message: "Review not found" });
    }

    res.json({
      success: true,
      message: "Query note updated",
      data: { id: review._id, query: review.query },
    });
  } catch (err) {
    next(err);
  }
};

const Notification = require("../models/notification.model");

// POST /api/v1/mentorship/rate-mentor
exports.rateMentor = async (req, res, next) => {
  try {
    const { mentorId, mentorEmail, rating, feedback, studentName } = req.body;
    const stars = Number(rating);
    if (!stars || stars < 1 || stars > 5) {
      return res.status(400).json({ success: false, message: "Rating must be between 1 and 5" });
    }

    let mentor = null;
    if (mentorId) mentor = await User.findById(mentorId);
    if (!mentor && mentorEmail) mentor = await User.findOne({ email: mentorEmail.toLowerCase().trim() });
    if (!mentor) mentor = await User.findOne({ role: "mentor" });

    if (!mentor) {
      return res.status(404).json({ success: false, message: "Mentor not found" });
    }

    const currentRating = mentor.rating || 5.0;
    const newRating = Number(((currentRating * 4 + stars) / 5).toFixed(2));
    mentor.rating = newRating;
    await mentor.save();

    await Notification.create({
      userId: mentor._id,
      userEmail: mentor.email,
      type: "mentor_rating",
      title: "New Student Rating Received",
      message: `${studentName || "A student"} rated your mentorship ${stars}★: "${feedback || "Great guidance!"}"`,
      link: "/mentor/reviews",
      metadata: { rating: stars, feedback },
    });

    res.json({
      success: true,
      message: `Rated mentor ${mentor.name} ${stars} stars!`,
      data: {
        mentorId: mentor._id,
        mentorName: mentor.name,
        newRating: mentor.rating,
      },
    });
  } catch (err) {
    next(err);
  }
};

