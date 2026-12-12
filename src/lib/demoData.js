// Realistic starter data, shown only when the backend has nothing to return
// (offline or empty). Real API data always wins over this.
// shortcut: demo data lives in the browser only, remove once the backend is seeded.

const DAY = 86400000;
const ago = (days, hours = 0) =>
  new Date(Date.now() - days * DAY - hours * 3600000).toISOString();
const VIDEO = "https://www.youtube.com/embed/g2nMKzhkvxA";

export const DEMO_PROJECTS = [
  {
    id: "demo_p1",
    name: "Realtime Collab Editor",
    description:
      "Multiplayer code editor with live cursors, presence and conflict-free merges over WebSockets.",
    tag: "Active",
    progress: 72,
    status: "active",
    created_at: ago(34),
  },
  {
    id: "demo_p2",
    name: "Campus Marketplace API",
    description:
      "REST API for a student buy-and-sell app: auth, listings, image upload and search with MongoDB indexes.",
    tag: "In Review",
    progress: 90,
    status: "active",
    created_at: ago(51),
  },
  {
    id: "demo_p3",
    name: "Fitness Tracker Mobile",
    description:
      "React Native app that logs workouts offline and syncs streaks, charts and reminders when back online.",
    tag: "Active",
    progress: 45,
    status: "active",
    created_at: ago(19),
  },
  {
    id: "demo_p4",
    name: "Portfolio Site Generator",
    description:
      "CLI that turns a GitHub profile into a fast static portfolio with project cards and dark mode.",
    tag: "Shipped",
    progress: 100,
    status: "completed",
    created_at: ago(88),
  },
];

const issue = (id, project_id, title, priority, status, assignee, days) => ({
  id,
  project_id,
  title,
  priority,
  status,
  assignee,
  resolved: status === "done",
  resolved_at: status === "done" ? ago(days) : null,
});

export const DEMO_ISSUES = [
  issue(
    "demo_i1",
    "demo_p1",
    "Cursor jumps when two users type on the same line",
    "Critical",
    "in_progress",
    "Elias Thorne",
    0,
  ),
  issue(
    "demo_i2",
    "demo_p1",
    "Add reconnect banner when the socket drops",
    "High",
    "todo",
    "Priya Sharma",
    0,
  ),
  issue(
    "demo_i3",
    "demo_p1",
    "Show who is viewing each file in the tree",
    "Medium",
    "in_review",
    "Elias Thorne",
    0,
  ),
  issue(
    "demo_i4",
    "demo_p2",
    "Rate-limit the login endpoint",
    "High",
    "done",
    "Arjun Mehta",
    3,
  ),
  issue(
    "demo_i5",
    "demo_p2",
    "Compound index for listing search by category and price",
    "Medium",
    "done",
    "Elias Thorne",
    6,
  ),
  issue(
    "demo_i6",
    "demo_p2",
    "Write API docs for /listings",
    "Low",
    "todo",
    "Sara Okafor",
    0,
  ),
  issue(
    "demo_i7",
    "demo_p3",
    "Workout history list stutters on Android",
    "High",
    "in_progress",
    "Priya Sharma",
    0,
  ),
  issue(
    "demo_i8",
    "demo_p3",
    "Daily reminder notification settings",
    "Medium",
    "todo",
    "Elias Thorne",
    0,
  ),
  issue(
    "demo_i9",
    "demo_p4",
    "Lighthouse score above 95 on mobile",
    "Low",
    "done",
    "Elias Thorne",
    21,
  ),
];

const lessons = (prefix, titles) =>
  titles.map(([title, duration], i) => ({
    id: `${prefix}_l${i + 1}`,
    title: `${String(i + 1).padStart(2, "0")}. ${title}`,
    duration,
    videoUrl: VIDEO,
    completed: false,
  }));

const DONE_LESSONS = ["demo_c1_l1", "demo_c1_l2", "demo_c1_l3", "demo_c3_l1"];

export const DEMO_COURSES = [
  {
    id: "demo_c1",
    title: "Full-Stack React & Node",
    slug: "full-stack-react-node",
    level: "Core",
    summary:
      "Build and deploy a production app: React front end, Express API, MongoDB and JWT auth.",
    mentor: "Elena Rostova",
    videoUrl: VIDEO,
    lessons: lessons("demo_c1", [
      ["Project setup and folder structure", "12:40"],
      ["Building the REST API with Express", "24:15"],
      ["MongoDB models and validation", "19:30"],
      ["Auth with JWT and refresh tokens", "27:05"],
      ["Deploying to the cloud", "16:50"],
    ]),
  },
  {
    id: "demo_c2",
    title: "System Design Fundamentals",
    slug: "system-design-fundamentals",
    level: "Advanced",
    summary:
      "Caching, queues, sharding and load balancing, explained with real interview-style case studies.",
    mentor: "Marcus Lee",
    videoUrl: VIDEO,
    lessons: lessons("demo_c2", [
      ["Thinking in requests per second", "14:20"],
      ["Caching strategies that actually work", "22:10"],
      ["Queues and background workers", "18:45"],
      ["Designing a URL shortener end to end", "31:00"],
    ]),
  },
  {
    id: "demo_c3",
    title: "React Native: Ship Your First App",
    slug: "react-native-ship-your-first-app",
    level: "Core",
    summary:
      "From Expo setup to the app store: navigation, offline storage, push notifications and release builds.",
    mentor: "Priya Sharma",
    videoUrl: VIDEO,
    lessons: lessons("demo_c3", [
      ["Expo setup and your first screen", "10:30"],
      ["Navigation and tabs", "17:20"],
      ["Offline storage and sync", "21:40"],
      ["Building and publishing", "15:55"],
    ]),
  },
  {
    id: "demo_c4",
    title: "Clean Code & Code Review",
    slug: "clean-code-and-code-review",
    level: "Mastery",
    summary:
      "Write code reviewers love: naming, small functions, testing habits and how to give useful PR feedback.",
    mentor: "Elena Rostova",
    videoUrl: VIDEO,
    lessons: lessons("demo_c4", [
      ["Naming things well", "11:15"],
      ["Small functions, clear flow", "16:00"],
      ["Tests that catch real bugs", "20:30"],
    ]),
  },
].map((c) => ({
  ...c,
  // The demo student is partway through some lessons.
  lessons: c.lessons.map((l) => ({
    ...l,
    completed: DONE_LESSONS.includes(l.id),
  })),
  lessonsCount: c.lessons.length,
  certificateEarned: false,
}));

// Courses the demo student is already taking.
export const DEMO_ENROLLED = ["demo_c1", "demo_c3"];

const person = (id, name, email, role, days, gitPoints) => ({
  id,
  _id: id,
  name,
  email,
  role,
  gitPoints,
  avatar: "",
  createdAt: ago(days),
});

export const DEMO_USERS = [
  person(
    "demo_u1",
    "Elias Thorne",
    "elias.thorne@buildverse.io",
    "student",
    120,
    2140,
  ),
  person(
    "demo_u2",
    "Priya Sharma",
    "priya.sharma@buildverse.io",
    "student",
    95,
    2610,
  ),
  person(
    "demo_u3",
    "Arjun Mehta",
    "arjun.mehta@buildverse.io",
    "student",
    80,
    1890,
  ),
  person(
    "demo_u4",
    "Sara Okafor",
    "sara.okafor@buildverse.io",
    "student",
    64,
    1520,
  ),
  person(
    "demo_u5",
    "Diego Alvarez",
    "diego.alvarez@buildverse.io",
    "student",
    41,
    1105,
  ),
  person(
    "demo_u6",
    "Mei Tanaka",
    "mei.tanaka@buildverse.io",
    "student",
    22,
    860,
  ),
  person(
    "demo_u7",
    "Elena Rostova",
    "elena.rostova@buildverse.io",
    "mentor",
    300,
    5400,
  ),
  person(
    "demo_u8",
    "Marcus Lee",
    "marcus.lee@buildverse.io",
    "mentor",
    210,
    4820,
  ),
  person("demo_u9", "Admin Team", "admin@buildverse.io", "admin", 365, 0),
];

export const DEMO_LEADERBOARD = DEMO_USERS.filter((u) => u.role === "student")
  .sort((a, b) => b.gitPoints - a.gitPoints)
  .map((u, i) => ({ ...u, rank: i + 1, points: u.gitPoints }));

const commit = (hash, author, message, timestamp) => ({
  hash,
  author,
  message,
  timestamp,
});

export const DEMO_MENTEES = [
  ["demo_u1", "demo_p1", "2 hours ago", "feat: live cursor colours per user"],
  ["demo_u2", "demo_p3", "Yesterday", "perf: virtualise workout history list"],
  ["demo_u3", "demo_p2", "3 days ago", "fix: rate-limit login attempts"],
  ["demo_u4", "demo_p2", "Yesterday", "docs: listings endpoint examples"],
].map(([uid, pid, when, msg]) => {
  const u = DEMO_USERS.find((x) => x.id === uid);
  const p = DEMO_PROJECTS.find((x) => x.id === pid);
  return {
    ...u,
    project: {
      ...p,
      commits: [
        commit(uid.slice(-2) + "a91c3f", u.name, msg, when),
        commit(
          uid.slice(-2) + "7d20be",
          u.name,
          "refactor: split service layer",
          "4 days ago",
        ),
        commit(
          uid.slice(-2) + "e5b8a2",
          u.name,
          "chore: project setup and lint rules",
          "1 week ago",
        ),
      ],
    },
  };
});

const review = (
  id,
  student,
  project,
  PR,
  status,
  rating,
  gitPoints,
  query,
  comments,
  days,
) => ({
  id,
  _id: id,
  student,
  project,
  PR,
  status,
  rating,
  gitPoints,
  query,
  mentor: "Elena Rostova",
  comments,
  createdAt: ago(days),
});

export const DEMO_REVIEWS = [
  review(
    "demo_r1",
    "Elias Thorne",
    "Realtime Collab Editor",
    "PR #14: Live cursor presence",
    "Pending",
    0,
    0,
    "Is a CRDT overkill here, or should I keep operational transforms?",
    [
      {
        author: "Elias Thorne",
        text: "Ready for review. Cursor sync works across 3 tabs.",
        isMentor: false,
        createdAt: ago(0, 5),
      },
    ],
    0,
  ),
  review(
    "demo_r2",
    "Priya Sharma",
    "Fitness Tracker Mobile",
    "PR #9: Offline workout sync",
    "Changes Requested",
    3,
    40,
    "",
    [
      {
        author: "Elena Rostova",
        text: "Nice queue design. Please handle the case where the same workout is edited on two devices.",
        isMentor: true,
        createdAt: ago(1, 3),
      },
      {
        author: "Priya Sharma",
        text: "Good catch, adding last-write-wins with a timestamp.",
        isMentor: false,
        createdAt: ago(1, 1),
      },
    ],
    2,
  ),
  review(
    "demo_r3",
    "Arjun Mehta",
    "Campus Marketplace API",
    "PR #22: Login rate limiting",
    "Approved",
    5,
    120,
    "",
    [
      {
        author: "Elena Rostova",
        text: "Clean and well tested. Merging.",
        isMentor: true,
        createdAt: ago(3),
      },
    ],
    4,
  ),
  review(
    "demo_r4",
    "Sara Okafor",
    "Campus Marketplace API",
    "PR #23: Listings docs",
    "Pending",
    0,
    0,
    "Should the examples use curl or a JS client?",
    [],
    1,
  ),
];

export const DEMO_POSTS = [
  {
    id: "demo_post1",
    title: "Shipped live cursors in my collab editor",
    body: "Each user now gets a colour and a name tag that follows their cursor. Took a weekend of fighting WebSocket reconnects, happy to share what worked.",
    tag: "Showcase",
    link: "",
    author_id: "demo_u1",
    author_name: "Elias Thorne",
    author_color: "#C9F227",
    likes: ["demo_u2", "demo_u3", "demo_u7"],
    created_at: ago(0, 3),
  },
  {
    id: "demo_post2",
    title: "How do you structure folders in a large React Native app?",
    body: "Feature folders or type folders (components/, screens/)? My app is at 40 screens and it's getting messy.",
    tag: "Question",
    link: "",
    author_id: "demo_u2",
    author_name: "Priya Sharma",
    author_color: "#7DD3FC",
    likes: ["demo_u4"],
    created_at: ago(0, 9),
  },
  {
    id: "demo_post3",
    title: "Free guide: MongoDB indexes explained with examples",
    body: "Put together the notes from my marketplace project. Covers compound indexes, explain() and the mistakes I made.",
    tag: "Resource",
    link: "https://www.mongodb.com/docs/manual/indexes/",
    author_id: "demo_u7",
    author_name: "Elena Rostova",
    author_color: "#F9A8D4",
    likes: ["demo_u1", "demo_u3", "demo_u4", "demo_u5"],
    created_at: ago(1, 2),
  },
  {
    id: "demo_post4",
    title: "Feedback wanted on my portfolio landing page",
    body: "Trying to keep it simple: one hero, three projects, contact. Does the project card layout read well on mobile?",
    tag: "Feedback",
    link: "",
    author_id: "demo_u4",
    author_name: "Sara Okafor",
    author_color: "#FCD34D",
    likes: ["demo_u2"],
    created_at: ago(2, 4),
  },
];

const msg = (room, i, author_id, author_name, body, minsAgo) => ({
  id: `demo_m_${room}_${i}`,
  room,
  author_id,
  author_name,
  body,
  created_at: new Date(Date.now() - minsAgo * 60000).toISOString(),
});

export function demoChat(room) {
  if (room === "general")
    return [
      msg(
        room,
        1,
        "demo_u7",
        "Elena Rostova",
        "Morning all! Office hours today at 5pm, bring your PRs.",
        180,
      ),
      msg(
        room,
        2,
        "demo_u2",
        "Priya Sharma",
        "I'll be there. Still fighting a FlatList performance issue.",
        150,
      ),
      msg(
        room,
        3,
        "demo_u3",
        "Arjun Mehta",
        "Try getItemLayout and windowSize, fixed mine instantly.",
        140,
      ),
      msg(
        room,
        4,
        "demo_u1",
        "Elias Thorne",
        "Just pushed live cursors to the collab editor, would love eyes on it.",
        45,
      ),
      msg(
        room,
        5,
        "demo_u8",
        "Marcus Lee",
        "Nice! Drop the PR link in #code-review.",
        30,
      ),
    ];
  return [
    msg(
      room,
      1,
      "demo_u2",
      "Priya Sharma",
      `Welcome to #${room}! Share updates and questions here.`,
      600,
    ),
    msg(
      room,
      2,
      "demo_u3",
      "Arjun Mehta",
      "Anyone up for a pairing session this week?",
      120,
    ),
  ];
}

const work = (position, title, summary, role, stack, status, progress) => ({
  id: `demo_item_${position + 1}`,
  title,
  summary,
  role,
  stack,
  link: "",
  status,
  progress,
  published: true,
  position,
});

export const DEMO_PORTFOLIO_ITEMS = [
  work(
    0,
    "Realtime Collab Editor",
    "Multiplayer code editor with live cursors and presence. Cut merge conflicts in team sessions to near zero.",
    "Lead engineer",
    "React, Node, WebSockets",
    "in_progress",
    72,
  ),
  work(
    1,
    "Campus Marketplace API",
    "Buy-and-sell API used by 300+ students in the pilot. Search stays under 50 ms with compound indexes.",
    "Backend engineer",
    "Express, MongoDB, JWT",
    "shipped",
    100,
  ),
  work(
    2,
    "Portfolio Site Generator",
    "CLI that turns a GitHub profile into a static portfolio scoring 98 on Lighthouse mobile.",
    "Solo builder",
    "Node, Vite",
    "shipped",
    100,
  ),
];
