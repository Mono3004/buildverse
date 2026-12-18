const Project = require("../models/project.model");
const User = require("../models/user.model");
const Notification = require("../models/notification.model");
const Issue = require("../models/issue.model");
const crypto = require("crypto");

const randomHash = () => crypto.randomBytes(4).toString("hex").slice(0, 7);

// GET /api/v1/projects
exports.getProjects = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.userId) {
      filter.userId = req.query.userId;
    }
    if (req.query.mentorEmail) {
      filter.mentorEmail = String(req.query.mentorEmail).toLowerCase().trim();
    }
    // Projects a user owns or is a team member of
    if (req.query.memberEmail) {
      const email = String(req.query.memberEmail).toLowerCase().trim();
      filter.$or = [{ ownerEmail: email }, { "members.email": email }];
    }
    const projects = await Project.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, count: projects.length, data: projects });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/projects
exports.createProject = async (req, res, next) => {
  try {
    const { name, description, tag, progress, status, userId, userEmail, repoUrl, stack, files } = req.body;

    let targetUserId = userId || req.user?._id;
    let owner = null;
    if (userEmail) owner = await User.findOne({ email: userEmail.toLowerCase().trim() });
    else if (targetUserId && /^[0-9a-fA-F]{24}$/.test(String(targetUserId))) owner = await User.findById(targetUserId);
    if (owner) targetUserId = owner._id;
    if (targetUserId && !/^[0-9a-fA-F]{24}$/.test(String(targetUserId))) targetUserId = undefined;

    const cleanName = name?.trim() || "New Project";
    const authorName = owner?.name || "Developer";
    const starterFiles = Array.isArray(files) && files.length
      ? files
      : [
          { path: "README.md", content: `# ${cleanName}\n\n${description?.trim() || "BuildVerse project repository."}\n` },
          { path: "src/index.js", content: `// ${cleanName} entrypoint\nconsole.log("${cleanName} ready");\n` },
        ];

    const project = await Project.create({
      name: cleanName,
      description: description?.trim() || "",
      tag: tag || "Active",
      progress: progress || 0,
      status: status || "active",
      userId: targetUserId,
      ownerName: owner?.name || "",
      ownerEmail: owner?.email || (userEmail || "").toLowerCase().trim(),
      members: owner ? [{ name: owner.name, email: owner.email, role: "Owner" }] : [],
      repoUrl: repoUrl || "",
      stack: Array.isArray(stack) ? stack : tag ? [tag] : [],
      files: starterFiles,
      commits: [
        { hash: randomHash(), author: authorName, message: "Initial commit: repository scaffold", additions: starterFiles.length * 3, deletions: 0 },
      ],
    });

    res.status(201).json({ success: true, data: project });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/projects/:id
exports.getProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: "Project not found" });
    res.json({ success: true, data: project });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/projects/:id/commit { message, author, files: [{ path, content }], deletePaths: [] }
// Writes/overwrites the given files and records one commit.
exports.commitToProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: "Project not found" });
    const { message, author, files = [], deletePaths = [] } = req.body;
    let additions = 0;
    let deletions = 0;
    for (const f of files) {
      if (!f || !f.path) continue;
      const lines = String(f.content || "").split("\n").length;
      const existing = project.files.find((x) => x.path === f.path);
      if (existing) {
        deletions += String(existing.content || "").split("\n").length;
        existing.content = f.content || "";
      } else {
        project.files.push({ path: f.path, content: f.content || "" });
      }
      additions += lines;
    }
    for (const p of deletePaths) {
      const existing = project.files.find((x) => x.path === p);
      if (existing) {
        deletions += String(existing.content || "").split("\n").length;
        project.files.pull(existing._id);
      }
    }
    const commit = {
      hash: randomHash(),
      author: author || project.ownerName || "Developer",
      message: (message || `Update ${files.map((f) => f.path).join(", ") || "files"}`).trim(),
      additions,
      deletions,
      timestamp: new Date(),
    };
    project.commits.unshift(commit);
    await project.save();
    res.status(201).json({ success: true, data: project });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/projects/:id/members { name, email, role }
exports.addMember = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: "Project not found" });
    const email = String(req.body.email || "").toLowerCase().trim();
    if (!email) return res.status(400).json({ success: false, message: "email is required" });
    const user = await User.findOne({ email });
    if (!project.members.some((m) => m.email === email)) {
      project.members.push({ name: req.body.name || user?.name || email.split("@")[0], email, role: req.body.role || "Collaborator" });
      await project.save();
    }
    res.json({ success: true, data: project });
  } catch (err) {
    next(err);
  }
};

// PUT /api/v1/projects/:id
exports.updateProject = async (req, res, next) => {
  try {
    const project = await Project.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!project) return res.status(404).json({ success: false, message: "Project not found" });
    res.json({ success: true, data: project });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/v1/projects/:id
exports.deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: "Project not found" });
    await Issue.deleteMany({ projectId: project._id });
    res.json({ success: true, message: "Project deleted successfully" });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/projects/:id/assign-mentor
exports.assignMentor = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { mentorId, mentorName, mentorEmail } = req.body;

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    let resolvedMentor = null;
    if (mentorId) {
      resolvedMentor = await User.findById(mentorId);
    } else if (mentorEmail) {
      resolvedMentor = await User.findOne({ email: mentorEmail.toLowerCase().trim() });
    }

    project.mentorId = resolvedMentor ? resolvedMentor._id : mentorId;
    project.mentorName = resolvedMentor ? resolvedMentor.name : mentorName || "Assigned Mentor";
    project.mentorEmail = resolvedMentor ? resolvedMentor.email : mentorEmail || "";

    await project.save();

    // 1. Notify Student
    if (project.userId) {
      await Notification.create({
        userId: project.userId,
        type: "mentor_assigned",
        title: "Mentor Assigned to Your Project",
        message: `Admin assigned mentor ${project.mentorName} to your repository "${project.name}".`,
        link: "/dashboard",
        metadata: { projectId: project._id, mentorName: project.mentorName },
      });
    }

    // 2. Notify Mentor
    if (resolvedMentor) {
      await Notification.create({
        userId: resolvedMentor._id,
        userEmail: resolvedMentor.email,
        type: "mentor_assigned",
        title: "New Mentee Project Assigned",
        message: `You were assigned as lead mentor for project "${project.name}".`,
        link: "/mentor/mentees",
        metadata: { projectId: project._id, studentId: project.userId },
      });

      await User.findByIdAndUpdate(resolvedMentor._id, { $inc: { activeProjectsCount: 1 } });
    }

    res.json({
      success: true,
      message: `Mentor ${project.mentorName} assigned to ${project.name}`,
      data: project,
    });
  } catch (err) {
    next(err);
  }
};
