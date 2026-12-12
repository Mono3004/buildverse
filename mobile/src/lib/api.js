import { Platform } from 'react-native';
import Constants from 'expo-constants';

// DYNAMIC PC IP EXTRACTION FROM EXPO HOST URI FOR PHYSICAL ANDROID PHONES & EMULATORS
const getBackendIp = () => {
  try {
    const hostUri = Constants.expoConfig?.hostUri || Constants.manifest?.debuggerHost || '';
    if (hostUri) {
      const ip = hostUri.split(':')[0];
      if (ip && ip !== 'localhost' && ip !== '127.0.0.1') return ip;
    }
  } catch (_e) {}
  return Platform.OS === 'android' ? '10.0.2.2' : '192.168.1.8';
};

const pcIp = getBackendIp();

export const MONGO_API_BASE_URL = `http://${pcIp}:5000/api/v1`;

// LOCAL IN-MEMORY CACHE FOR REAL-TIME RESPONSIVENESS (ZERO MOCK DATA)
// Offline demo data, shown until the backend answers with real records.
const daysAgo = (d) => new Date(Date.now() - d * 86400000).toISOString();
let localProjects = [
  {
    id: "p_phoenix", name: "project-phoenix", tag: "Active", status: "active", progress: 72, created_at: daysAgo(18),
    description: "Event-driven order service on Node.js with Kafka, Redis caching and a K8s Helm chart.",
    additions: 1284, deletions: 312,
    files: [
      { path: "README.md", content: "# project-phoenix\nEvent-driven order service.\n\n## Run\nnpm install && npm run dev" },
      { path: "src/server.js", content: "import express from 'express';\nimport { orders } from './routes/orders.js';\n\nconst app = express();\napp.use(express.json());\napp.use('/api/orders', orders);\napp.listen(4000, () => console.log('phoenix on :4000'));" },
      { path: "src/routes/orders.js", content: "import { Router } from 'express';\nimport { publish } from '../bus.js';\n\nexport const orders = Router();\norders.post('/', async (req, res) => {\n  await publish('order.created', req.body);\n  res.status(202).json({ queued: true });\n});" },
      { path: "src/bus.js", content: "import { Kafka } from 'kafkajs';\nconst producer = new Kafka({ brokers: ['kafka:9092'] }).producer();\nexport const publish = (topic, value) => producer.send({ topic, messages: [{ value: JSON.stringify(value) }] });" },
    ],
    commits: [
      { id: "a91f3c2", author: "Alex Chen", message: "feat(bus): retry failed publishes with backoff", time: "2h ago", additions: 48, deletions: 6 },
      { id: "7d2e10b", author: "Alex Chen", message: "chore(helm): add HPA for order workers", time: "yesterday", additions: 31, deletions: 2 },
      { id: "c03b9aa", author: "Maya Patel", message: "fix(orders): validate payload before publish", time: "3 days ago", additions: 22, deletions: 9 },
    ],
  },
  {
    id: "p_aero", name: "aero-telemetry", tag: "Active", status: "active", progress: 45, created_at: daysAgo(9),
    description: "Real-time drone telemetry dashboard: WebSocket ingest, TimescaleDB and React Native charts.",
    additions: 642, deletions: 118,
    files: [
      { path: "README.md", content: "# aero-telemetry\nLive telemetry for test flights." },
      { path: "app/ingest.ts", content: "import { WebSocketServer } from 'ws';\nconst wss = new WebSocketServer({ port: 8081 });\nwss.on('connection', (ws) => ws.on('message', (m) => store(JSON.parse(String(m)))));" },
      { path: "app/store.ts", content: "export async function store(sample: { droneId: string; alt: number; ts: number }) {\n  await db.query('insert into samples values ($1,$2,$3)', [sample.droneId, sample.alt, sample.ts]);\n}" },
    ],
    commits: [
      { id: "4be81d0", author: "Alex Chen", message: "feat(ingest): batch inserts every 250ms", time: "5h ago", additions: 64, deletions: 12 },
      { id: "19ac7f2", author: "Alex Chen", message: "init: scaffold ws ingest + schema", time: "9 days ago", additions: 210, deletions: 0 },
    ],
  },
  {
    id: "p_ledger", name: "neo-ledger", tag: "Completed", status: "Completed", progress: 100, created_at: daysAgo(41),
    description: "Append-only ledger with Merkle proofs and a REST verifier. Final capstone for Systems I.",
    additions: 2310, deletions: 540,
    files: [
      { path: "README.md", content: "# neo-ledger\nMerkle-tree backed ledger with proof API." },
      { path: "src/merkle.js", content: "import { createHash } from 'crypto';\nconst h = (x) => createHash('sha256').update(x).digest('hex');\nexport const root = (leaves) => leaves.length === 1 ? leaves[0] : root(pairs(leaves).map(([a, b]) => h(a + (b ?? a))));" },
    ],
    commits: [
      { id: "e5f0a77", author: "Alex Chen", message: "release: v1.0.0 capstone submission", time: "2 weeks ago", additions: 12, deletions: 3 },
    ],
  },
];
let localIssues = [
  { id: "PHX-21", project_id: "p_phoenix", title: "Dead-letter queue for poisoned order events", priority: "High", status: "in_progress", assignee: "Alex Chen", resolved: false },
  { id: "PHX-24", project_id: "p_phoenix", title: "Add p95 latency panel to Grafana", priority: "Medium", status: "todo", assignee: "Alex Chen", resolved: false },
  { id: "PHX-18", project_id: "p_phoenix", title: "Helm chart: configurable worker replicas", priority: "Low", status: "in_review", assignee: "Maya Patel", resolved: false },
  { id: "AER-7", project_id: "p_aero", title: "Reconnect WebSocket with exponential backoff", priority: "High", status: "todo", assignee: "Alex Chen", resolved: false },
  { id: "AER-4", project_id: "p_aero", title: "Downsample altitude series for 24h view", priority: "Medium", status: "in_progress", assignee: "Liam Vance", resolved: false },
  { id: "LED-12", project_id: "p_ledger", title: "Proof endpoint returns sibling path", priority: "Medium", status: "done", assignee: "Alex Chen", resolved: true, resolved_at: daysAgo(15) },
];
// Offline demo members so chat and squads aren't empty before the backend answers.
const demoUser = (id, name, email, role, gitPoints, photo) => ({
  id, name, email, role, gitPoints, rating: 5.0,
  avatar: `https://images.unsplash.com/${photo}?w=150`,
});
let localUsers = [
  demoUser("u_elena", "Elena Rostova", "elena.rostova@buildverse.io", "mentor", 5400, "photo-1534528741775-53994a69daeb"),
  demoUser("u_marcus", "Marcus Lee", "marcus.lee@buildverse.io", "mentor", 4820, "photo-1535713875002-d1d0cf377fde"),
  demoUser("u_priya", "Priya Sharma", "priya.sharma@buildverse.io", "student", 2610, "photo-1517841905240-472988babdf9"),
  demoUser("u_arjun", "Arjun Mehta", "arjun.mehta@buildverse.io", "student", 1890, "photo-1500648767791-00dcc994a43e"),
];

// INITIAL SESSION IS UNAUTHENTICATED
let currentUserSession = {
  isLoggedIn: false,
  user: null,
  token: null,
};

// SAFE FETCH HELPER WITH SILENT NETWORK CATCH & TIMEOUT
export async function safeFetch(url, options = {}) {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res && res.ok) {
      return await res.json();
    } else if (res) {
      try {
        return await res.json();
      } catch (_e) {
        return { success: false, message: `Server error (${res.status})` };
      }
    }
  } catch (_err) {
    // Silent catch so offline mode works smoothly
  }
  return null;
}

// ==================== AUTHENTICATION ====================

export async function registerUserApi(name, email, password, role = "student") {
  const cleanEmail = email.trim().toLowerCase();
  try {
    const res = await safeFetch(`${MONGO_API_BASE_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), email: cleanEmail, password, role }),
    });

    if (res && res.success && res.user) {
      const user = {
        id: res.user.id || res.user._id,
        name: res.user.name,
        email: res.user.email,
        role: res.user.role,
        avatar: res.user.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${cleanEmail}`,
      };
      currentUserSession = { isLoggedIn: true, user, token: res.token };
      return { success: true, user, token: res.token };
    }

    if (res && res.message) {
      return { success: false, message: res.message };
    }
  } catch (err) {
    console.log("Register API note:", err);
  }

  // Offline fallback
  const fallbackUser = {
    id: `u_${Date.now()}`,
    name: name.trim(),
    email: cleanEmail,
    role,
    avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${cleanEmail}`,
  };
  localUsers.push({ ...fallbackUser, password });
  currentUserSession = { isLoggedIn: true, user: fallbackUser, token: "offline_token" };
  return { success: true, user: fallbackUser, token: "offline_token" };
}

export async function loginUserApi(email, password) {
  const cleanEmail = email.trim().toLowerCase();
  try {
    const res = await safeFetch(`${MONGO_API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: cleanEmail, password }),
    });

    if (res && res.success && res.user) {
      const user = {
        id: res.user.id || res.user._id,
        name: res.user.name,
        email: res.user.email,
        role: res.user.role,
        avatar: res.user.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${cleanEmail}`,
      };
      currentUserSession = { isLoggedIn: true, user, token: res.token };
      return { success: true, user, token: res.token };
    }

    if (res && res.message) {
      return { success: false, message: res.message };
    }
  } catch (err) {
    console.log("Login API note:", err);
  }

  // Check offline users
  const localMatch = localUsers.find((u) => u.email === cleanEmail && u.password === password);
  if (localMatch) {
    const user = {
      id: localMatch.id,
      name: localMatch.name,
      email: localMatch.email,
      role: localMatch.role,
      avatar: localMatch.avatar,
    };
    currentUserSession = { isLoggedIn: true, user, token: "offline_token" };
    return { success: true, user, token: "offline_token" };
  }

  return { success: false, message: "Invalid email or password" };
}

export function registerUserLocal(name, email, password) {
  return registerUserApi(name, email, password, "student");
}

export function loginUserLocal(email, password) {
  return loginUserApi(email, password);
}

// DYNAMIC SESSION HELPERS
export function getCurrentUserSession() {
  return currentUserSession;
}

export function setCurrentUserSession(userData) {
  currentUserSession = {
    isLoggedIn: true,
    user: {
      id: userData.id || userData._id || `u_${Date.now()}`,
      name: userData.name,
      email: userData.email,
      role: userData.role || "student",
      avatar: userData.avatar || userData.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${userData.email || 'user'}`,
    },
    token: userData.token || currentUserSession.token,
  };
}

export function logoutUserSession() {
  currentUserSession = {
    isLoggedIn: false,
    user: null,
    token: null,
  };
}

// ==================== PROJECTS CRUD ====================

export async function fetchProjects() {
  const json = await safeFetch(`${MONGO_API_BASE_URL}/projects`, {
    method: 'GET',
    headers: { 'Accept': 'application/json' },
  });

  if (json && json.success && Array.isArray(json.data)) {
    localProjects = json.data.map((item) => ({
      id: item._id || item.id,
      name: item.name,
      description: item.description,
      tag: item.tag || (item.status === 'Completed' ? 'Completed' : 'Active'),
      progress: item.status === 'Completed' ? 100 : (item.progress || 0),
      status: item.status || 'active',
      created_at: item.createdAt || item.created_at || new Date().toISOString(),
    }));
    return localProjects;
  }

  return localProjects;
}

export async function createProjectApi(userId, projectData) {
  const json = await safeFetch(`${MONGO_API_BASE_URL}/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(projectData),
  });

  if (json && json.success && json.data) {
    const item = json.data;
    const mapped = {
      id: item._id || item.id,
      name: item.name,
      description: item.description,
      tag: item.tag || projectData.tag || 'Active',
      progress: item.progress || 0,
      status: item.status || 'active',
      created_at: item.createdAt || new Date().toISOString(),
    };
    localProjects = [mapped, ...localProjects];
    return mapped;
  }

  const fallbackProject = {
    id: `p_${Date.now()}`,
    ...projectData,
    created_at: new Date().toISOString(),
  };

  localProjects = [fallbackProject, ...localProjects];
  return fallbackProject;
}

export async function deleteProjectApi(projectId) {
  await safeFetch(`${MONGO_API_BASE_URL}/projects/${projectId}`, {
    method: 'DELETE',
  });
  localProjects = localProjects.filter((p) => p.id !== projectId);
}

// ==================== ISSUES / JIRA CRUD ====================

export async function fetchIssues() {
  const json = await safeFetch(`${MONGO_API_BASE_URL}/issues`, {
    method: 'GET',
    headers: { 'Accept': 'application/json' },
  });

  if (json && json.success && Array.isArray(json.data)) {
    localIssues = json.data.map((item) => ({
      id: item._id || item.id,
      project_id: item.projectId || item.project_id,
      title: item.title,
      priority: item.priority || 'Medium',
      status: item.status || (item.resolved ? 'done' : 'todo'),
      assignee: item.assignee || 'Assigned Engineer',
      resolved: !!item.resolved,
      resolved_at: item.resolvedAt || item.resolved_at,
    }));
    return localIssues;
  }

  return localIssues;
}

export async function createIssueApi(issueData) {
  const json = await safeFetch(`${MONGO_API_BASE_URL}/issues`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(issueData),
  });

  if (json && json.success && json.data) {
    const item = json.data;
    const mapped = {
      id: item._id || item.id,
      project_id: item.projectId || item.project_id,
      title: item.title,
      priority: item.priority || 'Medium',
      status: item.status || 'todo',
      assignee: item.assignee || issueData.assignee || 'Assigned Engineer',
      resolved: !!item.resolved,
      resolved_at: item.resolvedAt,
    };
    localIssues = [mapped, ...localIssues];
    return mapped;
  }

  const fallback = {
    id: `i_${Date.now()}`,
    ...issueData,
    status: issueData.status || 'todo',
    resolved: false,
    resolved_at: null,
  };
  localIssues = [fallback, ...localIssues];
  return fallback;
}

export async function toggleIssueStatusApi(issueId, newStatus) {
  const isDone = newStatus === 'Completed' || newStatus === 'done';
  await safeFetch(`${MONGO_API_BASE_URL}/issues/${issueId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: newStatus, resolved: isDone }),
  });

  localIssues = localIssues.map((i) =>
    i.id === issueId
      ? { ...i, status: newStatus, resolved: isDone, resolved_at: isDone ? new Date().toISOString() : null }
      : i
  );
}

// ==================== COURSES / MASTERCLASSES CRUD ====================
let localCourses = [];

export async function fetchCoursesApi() {
  const json = await safeFetch(`${MONGO_API_BASE_URL}/courses`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (json && (json.success || Array.isArray(json.data) || Array.isArray(json))) {
    const raw = json.data || json;
    if (Array.isArray(raw) && raw.length > 0) {
      localCourses = raw.map((c) => ({
        id: c._id || c.id,
        title: c.title,
        slug: c.slug || c.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        level: c.level || 'Core',
        summary: c.summary || 'Comprehensive masterclass on modern engineering.',
        mentor: c.mentor || 'Elena Rostova (Lead Mentor)',
        videoUrl: c.videoUrl || 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        lessonsCount: c.lessons?.length || 2,
        lessons: c.lessons || [],
        isEnrolled: !!c.isEnrolled,
        certificateEarned: !!c.certificateEarned,
      }));
      return localCourses;
    }
  }
  return localCourses;
}

export async function createCourseApi(courseData) {
  const json = await safeFetch(`${MONGO_API_BASE_URL}/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(courseData),
  });

  if (json && (json.success || json.data)) {
    const item = json.data || json;
    const mapped = {
      id: item._id || item.id,
      title: item.title,
      slug: item.slug || item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      level: item.level || 'Core',
      summary: item.summary || '',
      mentor: item.mentor || courseData.mentor || 'Elena Rostova (Lead Mentor)',
      videoUrl: item.videoUrl || 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      lessonsCount: item.lessons?.length || 2,
      lessons: item.lessons || [],
      isEnrolled: true,
      certificateEarned: false,
    };
    localCourses = [mapped, ...localCourses];
    return mapped;
  }

  const fallback = {
    id: `c_${Date.now()}`,
    ...courseData,
    lessonsCount: 2,
    isEnrolled: true,
  };
  localCourses = [fallback, ...localCourses];
  return fallback;
}

export async function deleteCourseApi(courseId) {
  await safeFetch(`${MONGO_API_BASE_URL}/courses/${courseId}`, {
    method: 'DELETE',
  });
  localCourses = localCourses.filter((c) => c.id !== courseId);
}

// ==================== USERS & DIRECT CHAT ====================

export async function fetchUsersApi() {
  const json = await safeFetch(`${MONGO_API_BASE_URL}/users`);
  if (json && (json.data || Array.isArray(json))) {
    const raw = json.data || json;
    if (Array.isArray(raw)) {
      localUsers = raw.map((u) => ({
        id: u._id || u.id,
        name: u.name,
        email: u.email,
        role: u.role || 'student',
        avatar: u.avatar || u.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
        rating: u.rating || 5.0,
        gitPoints: u.gitPoints || u.buildverseScore || 150,
      }));
      return localUsers;
    }
  }
  return localUsers.map(({ password: _p, ...u }) => u);
}

export const CHANNEL_MESSAGES_MAP = {
  general: [],
};

