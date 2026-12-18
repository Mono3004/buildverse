// Seeds the BuildVerse team workspace: 4 team accounts (password "pass123"), courses with
// YouTube lessons, GitHub-linked projects with real code from this repo, issues, PR reviews,
// squads (groups), community posts, chat, portfolios and notifications.
//
// Run: npm run db:seed   (from backend/)
// Re-running is safe: it replaces only the records this script owns (matched by the team's
// emails, project/course/group slugs and post titles) and leaves all other data alone.
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const env = require("../config/env");

const User = require("../models/user.model");
const Course = require("../models/course.model");
const Project = require("../models/project.model");
const Issue = require("../models/issue.model");
const Review = require("../models/review.model");
const Group = require("../models/group.model");
const CommunityPost = require("../models/community.model");
const ChatMessage = require("../models/chat.model");
const Portfolio = require("../models/portfolio.model");
const Notification = require("../models/notification.model");

const REPO = "https://github.com/Mono3004/buildverse";
const ROOT = path.resolve(__dirname, "../../.."); // repo root
const PASSWORD = "pass123";
const ago = (days, hours = 0) => new Date(Date.now() - days * 86400000 - hours * 3600000);
const yt = (id) => `https://www.youtube.com/watch?v=${id}`;
const avatar = (name) => `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`;
const hash = (i) => (0x1a2b3c0 + i * 7919).toString(16).slice(-7);

// Real code from this repository, trimmed so documents stay small.
function repoFile(rel, maxLines = 60) {
  try {
    const text = fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
    const lines = text.split("\n");
    return lines.length > maxLines ? lines.slice(0, maxLines).join("\n") + "\n// …" : text;
  } catch {
    return `// ${rel}\n`;
  }
}

const TEAM = [
  {
    key: "moksh", name: "Moksh Shah", email: "moksh@gmail.com", role: "student",
    bio: "Mobile-first full-stack developer building the BuildVerse Expo app.",
    skills: ["React Native", "Expo", "JavaScript", "Socket.io", "UI Design"],
    gitPoints: 1840,
  },
  {
    key: "sunny", name: "Sunny Uchadiya", email: "sunny@gmail.com", role: "student",
    bio: "Backend & platform engineer working on the BuildVerse API and admin console.",
    skills: ["Node.js", "Express", "MongoDB", "React", "Docker"],
    gitPoints: 2120,
  },
  {
    key: "crown", name: "Crown Kanzariya", email: "crown@gmail.com", role: "mentor",
    bio: "Lead mentor for backend architecture, databases and DevOps.",
    skills: ["System Design", "Node.js", "MongoDB", "Docker", "Kafka"],
    gitPoints: 5200, rating: 4.9,
  },
  {
    key: "kenil", name: "Kenil Lad", email: "kenil@gmail.com", role: "mentor",
    bio: "Mentor for frontend, React Native and Git workflows.",
    skills: ["React", "React Native", "TypeScript", "Git", "Testing"],
    gitPoints: 4700, rating: 4.8,
  },
];

const COURSES = [
  {
    slug: "full-stack-mern-development", title: "Full-Stack MERN Development", level: "advanced", mentor: "crown",
    summary: "Build and ship a complete MongoDB, Express, React and Node.js application, end to end.",
    lessons: [
      ["01. Node.js & Express.js – Full Course", "Oe421EPjeBE", "Full course"],
      ["02. Learn Express JS in 35 Minutes", "SccSCuHhOw0", "35 min"],
      ["03. MongoDB Crash Course", "ofme2o29ngU", "Crash course"],
      ["04. React – Beginner's Tutorial", "bMknfKXIFA8", "Full course"],
    ],
  },
  {
    slug: "javascript-foundations", title: "JavaScript Foundations", level: "core", mentor: "crown",
    summary: "Modern JavaScript from first principles, plus how the event loop really works.",
    lessons: [
      ["01. JavaScript Course for Beginners", "W6NZfCO5SIk", "1 hr"],
      ["02. JavaScript Programming – Full Course", "jS4aFq5-91M", "Full course"],
      ["03. What the heck is the event loop anyway?", "8aGhZQkoFbQ", "Talk"],
    ],
  },
  {
    slug: "devops-with-docker", title: "DevOps with Docker", level: "advanced", mentor: "crown",
    summary: "Containerise the BuildVerse API and MongoDB and run them with Docker Compose.",
    lessons: [["01. Docker Tutorial for Beginners", "3c-iBn73dDE", "3 hr"]],
  },
  {
    slug: "react-native-mobile-apps", title: "React Native Mobile Apps", level: "core", mentor: "kenil",
    summary: "Build cross-platform mobile apps with React Native and Expo, like the BuildVerse app.",
    lessons: [
      ["01. React Native Tutorial for Beginners", "0-S5a0eXPoc", "Tutorial"],
      ["02. Build a Full Stack React Native App", "ZBCUegTZF7M", "Full course"],
    ],
  },
  {
    slug: "git-github-for-teams", title: "Git & GitHub for Teams", level: "new", mentor: "kenil",
    summary: "Branches, pull requests and code review – the workflow the BuildVerse squad uses.",
    lessons: [["01. Git and GitHub for Beginners – Crash Course", "RGOj5yH7evk", "Crash course"]],
  },
  {
    slug: "typescript-essentials", title: "TypeScript Essentials", level: "new", mentor: "kenil",
    summary: "Add static types to JavaScript projects and catch bugs before they ship.",
    lessons: [["01. Learn TypeScript – Full Tutorial", "30LWjhZzg50", "Full course"]],
  },
];

// [courseSlug, studentKey, number of lessons completed]
const ENROLLMENTS = [
  ["full-stack-mern-development", "moksh", 2],
  ["react-native-mobile-apps", "moksh", 1],
  ["git-github-for-teams", "moksh", 1],
  ["full-stack-mern-development", "sunny", 3],
  ["javascript-foundations", "sunny", 1],
  ["devops-with-docker", "sunny", 0],
];

const PROJECTS = [
  {
    name: "buildverse-api", owner: "sunny", mentor: "crown", members: [["sunny", "Owner"], ["moksh", "Collaborator"]],
    description: "Express + Mongoose REST API powering the BuildVerse web and mobile apps: auth, courses, projects, reviews and squads.",
    tag: "Node.js", stack: ["Node.js", "Express", "MongoDB"], progress: 80, status: "active",
    repoUrl: `${REPO}/tree/main/backend`, created: 30,
    files: ["backend/src/server.js", "backend/src/routes/index.js", "backend/src/models/project.model.js", "backend/package.json"],
    commits: [
      ["sunny", "feat(projects): commit endpoint that writes files and records history", 1],
      ["sunny", "feat(courses): per-student enrollment and lesson progress", 2],
      ["moksh", "fix(auth): lowercase emails before login lookup", 4],
      ["sunny", "chore: add Docker Compose for MongoDB", 9],
      ["sunny", "init: express server with health check", 30],
    ],
    issues: [
      ["Add rate limiting to /auth/login", "High", "in_progress", "sunny"],
      ["Paginate GET /community", "Medium", "todo", "moksh"],
      ["Write OpenAPI docs for /courses", "Low", "in_review", "sunny"],
      ["Hash passwords with bcrypt", "High", "done", "sunny"],
    ],
  },
  {
    name: "buildverse-mobile", owner: "moksh", mentor: "kenil", members: [["moksh", "Owner"], ["sunny", "Collaborator"]],
    description: "Expo / React Native app with Student and Mentor modules: courses, projects, squads, chat and portfolio.",
    tag: "React Native", stack: ["React Native", "Expo", "JavaScript"], progress: 65, status: "active",
    repoUrl: `${REPO}/tree/main/mobile`, created: 24,
    files: ["mobile/App.js", "mobile/src/navigation/AppNavigator.js", "mobile/src/lib/api.js", "mobile/package.json"],
    commits: [
      ["moksh", "feat(courses): sync lesson progress with the API", 1],
      ["moksh", "feat(chat): poll channel messages every 4s", 3],
      ["sunny", "fix(api): read backend IP from Expo host URI", 6],
      ["moksh", "feat(nav): role-based tab navigator", 12],
      ["moksh", "init: expo app scaffold", 24],
    ],
    issues: [
      ["Offline cache for courses", "Medium", "todo", "moksh"],
      ["Pull-to-refresh on Projects", "Low", "in_progress", "moksh"],
      ["Persist login across app restarts", "High", "todo", "sunny"],
      ["Dark mode for Portfolio screen", "Low", "done", "moksh"],
    ],
  },
  {
    name: "buildverse-admin-console", owner: "sunny", mentor: "kenil", members: [["sunny", "Owner"]],
    description: "TanStack Start admin console for users, courses, projects, issues and maintenance mode.",
    tag: "React", stack: ["React", "TanStack Start", "Tailwind CSS"], progress: 100, status: "Completed",
    repoUrl: `${REPO}/tree/main/src/admin`, created: 40,
    files: ["src/admin/index.jsx", "src/admin/AdminLayout.jsx", "src/routes/_authenticated/admin.jsx"],
    commits: [
      ["sunny", "release: admin console v1.0", 8],
      ["sunny", "feat(admin): assign mentors to projects", 15],
      ["sunny", "init: admin layout and routes", 40],
    ],
    issues: [
      ["Users table with role editing", "High", "done", "sunny"],
      ["Maintenance mode toggle", "Medium", "done", "sunny"],
    ],
  },
  {
    name: "squad-chat-realtime", owner: "moksh", mentor: "crown", members: [["moksh", "Owner"], ["sunny", "Collaborator"]],
    description: "Real-time squad and direct messaging over Socket.io, stored in MongoDB.",
    tag: "Socket.io", stack: ["Socket.io", "Node.js", "MongoDB"], progress: 45, status: "active",
    repoUrl: `${REPO}/tree/main/backend/src`, created: 14,
    files: ["backend/src/models/chat.model.js", "backend/src/controllers/chat.controller.js"],
    commits: [
      ["moksh", "feat(chat): direct-message channels", 2],
      ["moksh", "feat(chat): store messages in MongoDB", 7],
      ["moksh", "init: socket.io server", 14],
    ],
    issues: [
      ["Typing indicators", "Low", "todo", "moksh"],
      ["Unread message badges", "Medium", "in_progress", "moksh"],
      ["Message delivery receipts", "Medium", "todo", "sunny"],
    ],
  },
];

// [student, project, PR title, status, rating, mentor comment, student question]
const REVIEWS = [
  ["sunny", "buildverse-api", "PR #12: Commit endpoint for project files", "Pending", 0, null,
    "Should commits store full file snapshots or diffs?"],
  ["sunny", "buildverse-api", "PR #9: Per-student course progress", "Approved", 5,
    "Clean data model – storing completed lesson ids per enrollment is the right call.", "Ready for review."],
  ["moksh", "buildverse-mobile", "PR #7: Sync lesson progress with the API", "Under Review", 4,
    "Nice. Add optimistic updates so the checkbox doesn't lag on slow networks.", "Is polling every 5s too often?"],
  ["moksh", "squad-chat-realtime", "PR #3: Direct-message channels", "Changes Requested", 3,
    "Sort the two emails before building the channel key so both users share one thread.", "How should DM channel ids be built?"],
  ["sunny", "buildverse-admin-console", "PR #5: Assign mentors to projects", "Approved", 5,
    "Great UX – the notification on assignment is a nice touch.", ""],
];

const GROUPS = [
  {
    slug: "buildverse-core-squad", name: "BuildVerse Core Squad", category: "Engineering", isPrivate: false,
    topic: "Shipping BuildVerse web, API and mobile", creator: "crown", members: ["crown", "kenil", "moksh", "sunny"],
    description: "The core team building BuildVerse. Planning, stand-ups and release notes.",
  },
  {
    slug: "mern-builders-squad", name: "MERN Builders Squad", category: "Backend", isPrivate: false,
    topic: "MongoDB, Express, React & Node.js", creator: "crown", members: ["crown", "sunny", "moksh"],
    description: "Build full-stack MERN apps together. Weekly code reviews with Crown.",
  },
  {
    slug: "react-native-guild", name: "React Native Guild", category: "Mobile", isPrivate: false,
    topic: "Expo, React Native & mobile UI", creator: "kenil", members: ["kenil", "moksh"],
    description: "Mobile developers sharing Expo tips, UI patterns and app releases.",
  },
  {
    slug: "git-and-devops-circle", name: "Git & DevOps Circle", category: "DevOps", isPrivate: false,
    topic: "Git workflows, Docker & CI/CD", creator: "kenil", members: ["kenil", "crown", "sunny"],
    description: "Branching strategies, pull requests, Docker and deployment pipelines.",
  },
];

const POSTS = [
  {
    author: "sunny", tag: "Showcase", title: "BuildVerse API now saves real project commits",
    content: "Projects can now store files and commit history in MongoDB through POST /projects/:id/commit. Code is on GitHub.",
    link: `${REPO}/tree/main/backend`, likes: ["moksh", "crown", "kenil"],
    comments: [["crown", "Great work – next step: show diffs per commit."], ["moksh", "Already using it from the mobile app 🚀"]],
  },
  {
    author: "moksh", tag: "Showcase", title: "BuildVerse mobile app: courses + squads are live",
    content: "Student and Mentor modules now load everything from the API. Try it with Expo Go.",
    link: `${REPO}/tree/main/mobile`, likes: ["sunny", "kenil"],
    comments: [["kenil", "The role switcher is super smooth."]],
  },
  {
    author: "crown", tag: "Resource", title: "Must-watch: MongoDB Crash Course",
    content: "If you're working on the API, watch this before touching the models. Covers queries, indexes and aggregation.",
    link: yt("ofme2o29ngU"), likes: ["sunny"],
    comments: [["sunny", "Watched it – the indexing section helped a lot."]],
  },
  {
    author: "kenil", tag: "Resource", title: "Git & GitHub crash course for the squad",
    content: "Our workflow: feature branch → pull request → mentor review → merge. This video explains the basics.",
    link: yt("RGOj5yH7evk"), likes: ["moksh", "sunny"], comments: [],
  },
  {
    author: "moksh", tag: "Question", title: "Polling vs Socket.io for squad chat?",
    content: "Right now the app polls every 4 seconds. Is it worth moving to Socket.io for the mobile app?",
    link: "", likes: ["crown"],
    comments: [["crown", "Socket.io – the backend already has it. Keep polling as an offline fallback."]],
  },
];

async function run() {
  await mongoose.connect(env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  console.log("Connected to", env.MONGO_URI);

  // ---------- users ----------
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const U = {};
  for (const t of TEAM) {
    U[t.key] = await User.findOneAndUpdate(
      { email: t.email },
      {
        $set: {
          name: t.name, email: t.email, role: t.role, passwordHash, bio: t.bio, skills: t.skills,
          company: "BuildVerse", github: REPO, avatarUrl: avatar(t.name),
          gitPoints: t.gitPoints, buildverseScore: t.gitPoints, rating: t.rating || 5,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }
  const teamEmails = TEAM.map((t) => t.email);
  const teamNames = TEAM.map((t) => t.name);
  console.log("Users:", TEAM.map((t) => `${t.email} (${t.role})`).join(", "));

  // ---------- courses ----------
  await Course.deleteMany({ slug: { $in: COURSES.map((c) => c.slug) } });
  const C = {};
  for (const c of COURSES) {
    const m = U[c.mentor];
    C[c.slug] = await Course.create({
      title: c.title, slug: c.slug, level: c.level, summary: c.summary,
      videoUrl: yt(c.lessons[0][1]),
      mentor: m.name, mentorId: m._id, mentorEmail: m.email,
      lessons: c.lessons.map(([title, id, duration]) => ({ title, videoUrl: yt(id), duration })),
    });
  }
  for (const [slug, who, done] of ENROLLMENTS) {
    const course = C[slug];
    course.enrollments.push({
      email: U[who].email, name: U[who].name,
      completedLessons: course.lessons.slice(0, done).map((l) => String(l._id)),
      enrolledAt: ago(10),
    });
  }
  await Promise.all(Object.values(C).map((c) => c.save()));
  console.log("Courses:", COURSES.length);

  // ---------- projects + issues ----------
  const oldProjects = await Project.find({ name: { $in: PROJECTS.map((p) => p.name) }, ownerEmail: { $in: teamEmails } });
  await Issue.deleteMany({ projectId: { $in: oldProjects.map((p) => p._id) } });
  await Project.deleteMany({ _id: { $in: oldProjects.map((p) => p._id) } });
  const P = {};
  let h = 0;
  for (const p of PROJECTS) {
    const owner = U[p.owner];
    const mentor = U[p.mentor];
    const doc = await Project.create({
      name: p.name, description: p.description, tag: p.tag, stack: p.stack,
      progress: p.progress, status: p.status, branch: "main", repoUrl: p.repoUrl,
      userId: owner._id, ownerName: owner.name, ownerEmail: owner.email,
      mentorId: mentor._id, mentorName: mentor.name, mentorEmail: mentor.email,
      members: p.members.map(([k, role]) => ({ name: U[k].name, email: U[k].email, role })),
      files: p.files.map((rel) => ({ path: rel.split("/").slice(rel.startsWith("src/") ? 0 : 1).join("/"), content: repoFile(rel) })),
      commits: p.commits.map(([k, message, days]) => ({
        hash: hash(++h), author: U[k].name, message, timestamp: ago(days),
        additions: 10 + ((h * 37) % 140), deletions: (h * 13) % 40,
      })),
    });
    await Project.updateOne({ _id: doc._id }, { $set: { createdAt: ago(p.created) } }, { timestamps: false });
    P[p.name] = doc;
    for (const [title, priority, status, who] of p.issues) {
      await Issue.create({
        projectId: doc._id, title, priority, status, assignee: U[who].name, userId: U[who]._id,
        resolved: status === "done", resolvedAt: status === "done" ? ago(2) : null,
      });
    }
  }
  for (const m of ["crown", "kenil"]) {
    await User.updateOne(
      { _id: U[m]._id },
      { $set: { activeProjectsCount: PROJECTS.filter((p) => p.mentor === m).length,
                menteesCount: new Set(PROJECTS.filter((p) => p.mentor === m).map((p) => p.owner)).size } }
    );
  }
  console.log("Projects:", PROJECTS.length, "Issues:", PROJECTS.reduce((n, p) => n + p.issues.length, 0));

  // ---------- reviews (mentor PR queue) ----------
  await Review.deleteMany({ $or: [{ studentEmail: { $in: teamEmails } }, { student: { $in: teamNames } }] });
  // Remove the two placeholder reviews the old controller auto-inserted.
  await Review.deleteMany({ student: { $in: ["Aarav Patel", "Priya Sharma"] }, studentId: { $exists: false } });
  let r = 0;
  for (const [who, projectName, PR, status, rating, mentorNote, question] of REVIEWS) {
    const s = U[who];
    const proj = P[projectName];
    const mentor = PROJECTS.find((p) => p.name === projectName).mentor;
    const comments = [];
    if (question) comments.push({ author: s.name, text: question, isMentor: false, createdAt: ago(1, ++r) });
    if (mentorNote) comments.push({ author: U[mentor].name, text: mentorNote, isMentor: true, createdAt: ago(0, ++r) });
    await Review.create({
      student: s.name, studentId: s._id, studentEmail: s.email,
      project: proj.name, projectId: proj._id, PR, prUrl: proj.repoUrl, status, rating,
      gitPoints: status === "Approved" ? 50 + rating * 20 : rating * 20, query: question, comments,
      mentor: U[mentor].name, mentorId: U[mentor]._id, mentorEmail: U[mentor].email,
    });
  }
  console.log("Reviews:", REVIEWS.length);

  // ---------- squads / groups ----------
  await Group.deleteMany({ slug: { $in: GROUPS.map((g) => g.slug) } });
  for (const g of GROUPS) {
    await Group.create({
      name: g.name, slug: g.slug, description: g.description, topic: g.topic, category: g.category,
      isPrivate: g.isPrivate, creatorId: U[g.creator]._id, creatorName: U[g.creator].name,
      members: g.members.map((k) => U[k]._id), memberEmails: g.members.map((k) => U[k].email),
      memberCount: g.members.length, avatar: avatar(g.name),
    });
  }
  console.log("Squads:", GROUPS.length);

  // ---------- community ----------
  await CommunityPost.deleteMany({ title: { $in: POSTS.map((p) => p.title) } });
  let pi = 0;
  for (const p of POSTS) {
    const a = U[p.author];
    await CommunityPost.create({
      author: a.name, authorId: a._id, authorRole: a.role, avatar: a.avatarUrl,
      title: p.title, content: p.content, tag: p.tag, link: p.link,
      likes: p.likes.length, likedBy: p.likes.map((k) => U[k].email),
      comments: p.comments.map(([k, text], i) => ({
        author: U[k].name, authorId: U[k]._id, authorRole: U[k].role, avatar: U[k].avatarUrl, text, createdAt: ago(0, i + 1),
      })),
      createdAt: ago(++pi),
    });
  }
  console.log("Community posts:", POSTS.length);

  // ---------- chat ----------
  const dm = (a, b) => `dm:${[U[a].email, U[b].email].sort().join("|")}`;
  const CHAT = [
    ["general", "crown", "Welcome to BuildVerse! Post blockers here.", 50],
    ["general", "sunny", "API is up on :5000 – courses, projects and reviews are all in MongoDB now.", 40],
    ["general", "moksh", "Mobile app reads from it too. Login with your gmail + pass123.", 35],
    ["general", "kenil", "Nice! Please open PRs for review before merging to main.", 30],
    ["squad:buildverse-core-squad", "crown", "Stand-up: what's everyone shipping today?", 25],
    ["squad:buildverse-core-squad", "sunny", "Finishing the commit endpoint for projects.", 24],
    ["squad:buildverse-core-squad", "moksh", "Wiring squads and community screens to the API.", 23],
    [dm("moksh", "kenil"), "moksh", "Hi Kenil, can you review PR #7 on buildverse-mobile?", 20],
    [dm("moksh", "kenil"), "kenil", "Sure – looking now. Add optimistic updates and it's good to go.", 18],
    [dm("sunny", "crown"), "sunny", "Should commits store full snapshots or diffs?", 15],
    [dm("sunny", "crown"), "crown", "Snapshots for now – simpler. We can add diffs later.", 12],
  ];
  const channels = [...new Set(CHAT.map((c) => c[0]))];
  await ChatMessage.deleteMany({ channel: { $in: channels }, sender: { $in: teamNames } });
  for (const [channel, k, text, minsAgo] of CHAT) {
    await ChatMessage.create({
      channel, sender: U[k].name, avatar: U[k].avatarUrl, text, userId: U[k]._id,
      userEmail: U[k].email, createdAt: new Date(Date.now() - minsAgo * 60000),
    });
  }
  console.log("Chat messages:", CHAT.length);

  // ---------- portfolios (students) ----------
  const PORTFOLIOS = {
    moksh: {
      slug: "moksh-shah", headline: "Mobile & full-stack developer", location: "Gujarat, India", accent: "#4FD1C5",
      cases: [["buildverse-mobile", "Mobile Lead"], ["squad-chat-realtime", "Full-Stack Engineer"]],
    },
    sunny: {
      slug: "sunny-uchadiya", headline: "Backend & platform engineer", location: "Gujarat, India", accent: "#CCFF00",
      cases: [["buildverse-api", "Backend Lead"], ["buildverse-admin-console", "Frontend Engineer"]],
    },
  };
  for (const [k, pf] of Object.entries(PORTFOLIOS)) {
    const u = U[k];
    await Portfolio.deleteMany({ $or: [{ userEmail: u.email }, { slug: pf.slug }] });
    await Portfolio.create({
      userId: u._id, userEmail: u.email, slug: pf.slug, headline: pf.headline, bio: u.bio,
      location: pf.location, accent: pf.accent, website: "", github: REPO, skills: u.skills,
      caseStudies: pf.cases.map(([name, role], i) => ({
        id: `cs_${k}_${i + 1}`, title: name, summary: P[name].description, role,
        stack: P[name].stack.join(", "), link: P[name].repoUrl, published: true,
      })),
      autoPublish: true, published: true,
    });
  }
  console.log("Portfolios:", Object.keys(PORTFOLIOS).length);

  // ---------- notifications ----------
  await Notification.deleteMany({ userEmail: { $in: teamEmails } });
  const NOTES = [
    ["sunny", "mentor_assigned", "Mentor Assigned to Your Project", "Crown Kanzariya is now mentoring buildverse-api."],
    ["moksh", "mentor_assigned", "Mentor Assigned to Your Project", "Kenil Lad is now mentoring buildverse-mobile."],
    ["moksh", "review_received", "Changes requested on PR #3", "Crown Kanzariya left feedback on squad-chat-realtime."],
    ["crown", "review_received", "New PR to review", "Sunny Uchadiya opened PR #12 on buildverse-api."],
    ["kenil", "review_received", "New PR to review", "Moksh Shah opened PR #7 on buildverse-mobile."],
    ["kenil", "group_added", "New squad member", "Moksh Shah joined React Native Guild."],
  ];
  for (const [k, type, title, message] of NOTES) {
    await Notification.create({ userId: U[k]._id, userEmail: U[k].email, type, title, message });
  }
  console.log("Notifications:", NOTES.length);

  await mongoose.disconnect();
  console.log(`\nDone. Log in with any team email and password "${PASSWORD}".`);
}

run().catch(async (err) => {
  console.error("Seed failed:", err);
  await mongoose.disconnect();
  process.exit(1);
});
