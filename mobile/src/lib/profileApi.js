// API helpers for the Portfolio and Chat screens (MongoDB-backed REST API).
// Every helper returns `null` when the backend is unreachable so screens can fall back to offline data.
import { MONGO_API_BASE_URL, safeFetch, getCurrentUserSession } from "./api";

const JSON_HEADERS = { "Content-Type": "application/json" };
const isObjectId = (v) => /^[0-9a-fA-F]{24}$/.test(String(v || ""));

export function getSessionIdentity() {
  const user = getCurrentUserSession()?.user || null;
  return {
    user,
    email: (user?.email || "").trim().toLowerCase(),
    userId: isObjectId(user?.id) ? String(user.id) : "",
    name: user?.name || "You",
    avatar: user?.avatar || "",
  };
}

function authHeaders() {
  const token = getCurrentUserSession()?.token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// ==================== PORTFOLIO ====================

// GET /portfolio?email=&userId= -> the logged-in user's portfolio (created by the backend on first visit)
export async function fetchMyPortfolioApi() {
  const { email, userId } = getSessionIdentity();
  if (!email && !userId) return null;
  const params = [];
  if (email) params.push(`email=${encodeURIComponent(email)}`);
  if (userId) params.push(`userId=${encodeURIComponent(userId)}`);
  const json = await safeFetch(`${MONGO_API_BASE_URL}/portfolio?${params.join("&")}`, {
    headers: authHeaders(),
  });
  if (json && json.success && json.data) return json.data;
  return null;
}

// PUT /portfolio -> upsert profile fields and/or the full caseStudies array.
// Returns { success, data, message } or null when offline.
export async function savePortfolioApi(fields) {
  const { email, userId } = getSessionIdentity();
  if (!email && !userId) return null;
  const body = { ...fields, userEmail: email };
  if (userId) body.userId = userId;
  const json = await safeFetch(`${MONGO_API_BASE_URL}/portfolio`, {
    method: "PUT",
    headers: { ...JSON_HEADERS, ...authHeaders() },
    body: JSON.stringify(body),
  });
  return json;
}

// Strip Mongo-only keys from a case study before sending it back
export function toCaseStudyPayload(it) {
  return {
    id: String(it.id || it._id || `cs_${Date.now()}`),
    title: (it.title || "").trim() || "Untitled case study",
    summary: it.summary || "",
    role: it.role || "",
    stack: it.stack || "",
    link: (it.link || "").trim(),
    published: Boolean(it.published),
  };
}

// ==================== CHAT ====================

// Deterministic channel for a 1:1 conversation between two users
export function dmChannelKey(emailA, emailB) {
  const pair = [String(emailA || "").toLowerCase(), String(emailB || "").toLowerCase()].sort();
  return `dm:${pair[0]}|${pair[1]}`;
}

// GET /chat?channel=&since= -> array of messages (oldest first) or null when offline
export async function fetchChatMessagesApi(channel, since) {
  let url = `${MONGO_API_BASE_URL}/chat?channel=${encodeURIComponent(channel)}`;
  if (since) url += `&since=${encodeURIComponent(since)}`;
  const json = await safeFetch(url, { headers: authHeaders() });
  if (json && json.success && Array.isArray(json.data)) return json.data;
  return null;
}

// POST /chat -> the saved message or null
export async function sendChatMessageApi(channel, text) {
  const { email, userId, name, avatar } = getSessionIdentity();
  const body = { sender: name, avatar, text, channel, userEmail: email };
  if (userId) body.userId = userId;
  const json = await safeFetch(`${MONGO_API_BASE_URL}/chat`, {
    method: "POST",
    headers: { ...JSON_HEADERS, ...authHeaders() },
    body: JSON.stringify(body),
  });
  if (json && json.success && json.data) return json.data;
  return null;
}

// ==================== SQUADS (GROUPS) ====================

// GET /groups?email= -> squads with `isMember` for the current user, or null when offline
export async function fetchSquadsApi() {
  const { email } = getSessionIdentity();
  const url = `${MONGO_API_BASE_URL}/groups${email ? `?email=${encodeURIComponent(email)}` : ""}`;
  const json = await safeFetch(url, { headers: authHeaders() });
  if (json && json.success && Array.isArray(json.data)) return json.data;
  return null;
}

// POST /groups -> { success, data, message } or null
export async function createSquadApi({ name, description }) {
  const { email, name: creatorName } = getSessionIdentity();
  return safeFetch(`${MONGO_API_BASE_URL}/groups`, {
    method: "POST",
    headers: { ...JSON_HEADERS, ...authHeaders() },
    body: JSON.stringify({ name, description, topic: description, creatorName, userEmail: email }),
  });
}

// POST /groups/:id/join (defaults to the current user)
export async function joinSquadApi(groupId, memberEmail, memberName) {
  const me = getSessionIdentity();
  return safeFetch(`${MONGO_API_BASE_URL}/groups/${groupId}/join`, {
    method: "POST",
    headers: { ...JSON_HEADERS, ...authHeaders() },
    body: JSON.stringify({ userEmail: memberEmail || me.email, userName: memberName || me.name }),
  });
}

// POST /groups/:id/leave (current user)
export async function leaveSquadApi(groupId) {
  const { email } = getSessionIdentity();
  return safeFetch(`${MONGO_API_BASE_URL}/groups/${groupId}/leave`, {
    method: "POST",
    headers: { ...JSON_HEADERS, ...authHeaders() },
    body: JSON.stringify({ userEmail: email }),
  });
}

// PUT /groups/:id (creator only) -> { success, data, message } or null
export async function updateSquadApi(groupId, fields) {
  const { email, userId } = getSessionIdentity();
  const body = { ...fields, userEmail: email };
  if (userId) body.userId = userId;
  return safeFetch(`${MONGO_API_BASE_URL}/groups/${groupId}`, {
    method: "PUT",
    headers: { ...JSON_HEADERS, ...authHeaders() },
    body: JSON.stringify(body),
  });
}

// DELETE /groups/:id (creator only) -> { success, message } or null
export async function deleteSquadApi(groupId) {
  const { email, userId } = getSessionIdentity();
  const params = [`userEmail=${encodeURIComponent(email)}`];
  if (userId) params.push(`userId=${encodeURIComponent(userId)}`);
  return safeFetch(`${MONGO_API_BASE_URL}/groups/${groupId}?${params.join("&")}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
}
