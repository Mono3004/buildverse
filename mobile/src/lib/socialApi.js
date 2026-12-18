// Groups (squads) & Community feed API helpers backed by the MongoDB REST API.
// Every helper resolves to `null` when the backend is unreachable so screens
// can fall back to offline demo data.
import { MONGO_API_BASE_URL, safeFetch, getCurrentUserSession } from "./api";

const isJwt = (t) => typeof t === "string" && t.split(".").length === 3;

// Identity of the logged-in user, passed explicitly because the backend reads
// it from body/query fields.
export function getSocialIdentity() {
  const session = getCurrentUserSession() || {};
  const user = session.user || {};
  return {
    userId: user.id ? String(user.id) : "",
    email: (user.email || "").toLowerCase().trim(),
    name: user.name || "Member",
    role: user.role || "student",
    avatar: user.avatar || "",
    token: session.token,
  };
}

function headers(json = true) {
  const { token } = getSocialIdentity();
  const h = {};
  if (json) h["Content-Type"] = "application/json";
  if (isJwt(token)) h.Authorization = `Bearer ${token}`;
  return h;
}

const send = (path, method, body) =>
  safeFetch(`${MONGO_API_BASE_URL}${path}`, {
    method,
    headers: headers(true),
    body: body ? JSON.stringify(body) : undefined,
  });

const qs = (params) =>
  Object.entries(params)
    .filter(([, v]) => v)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join("&");

// Normalises a mutation response: { ok, data, message }.
const result = (json) => {
  if (!json) return { ok: false, offline: true, message: "Backend unreachable. Check your connection." };
  if (json.success === false) return { ok: false, message: json.message || "Request failed." };
  return { ok: true, data: json.data, raw: json };
};

// ==================== GROUPS ====================

const CATEGORY_ICONS = {
  frontend: "phone-portrait",
  mobile: "phone-portrait",
  backend: "server",
  database: "server",
  security: "shield-checkmark",
  ai: "hardware-chip",
  design: "color-palette",
  devops: "layers",
  cloud: "cloud",
};

export function mapGroup(g) {
  const category = g.category || "Engineering";
  return {
    id: String(g.id || g._id),
    key: g.slug || String(g.id || g._id),
    name: g.name,
    topic: g.topic || g.description || "",
    description: g.description || "",
    category,
    members: g.memberCount ?? 1,
    active: g.joinedCount ?? (g.memberEmails ? g.memberEmails.length : 0),
    icon: CATEGORY_ICONS[category.toLowerCase()] || "rocket",
    isMember: Boolean(g.isMember),
    isCreator: Boolean(g.isCreator),
    creatorName: g.creatorName || "",
  };
}

// -> array of mapped groups, or null when offline
export async function fetchGroupsApi() {
  const { email, userId } = getSocialIdentity();
  const json = await safeFetch(`${MONGO_API_BASE_URL}/groups?${qs({ email, userId })}`, {
    headers: headers(false),
  });
  if (!json || json.success === false || !Array.isArray(json.data)) return null;
  return json.data.map(mapGroup);
}

export async function createGroupApi({ name, topic, description, category }) {
  const { email, userId, name: creatorName } = getSocialIdentity();
  return result(
    await send("/groups", "POST", {
      name,
      topic,
      description,
      category,
      creatorName,
      userEmail: email,
      userId,
    })
  );
}

export async function joinGroupApi(groupId) {
  const { email, name } = getSocialIdentity();
  return result(await send(`/groups/${groupId}/join`, "POST", { userEmail: email, userName: name }));
}

export async function leaveGroupApi(groupId) {
  const { email } = getSocialIdentity();
  return result(await send(`/groups/${groupId}/leave`, "POST", { userEmail: email }));
}

export async function deleteGroupApi(groupId) {
  const { email, userId } = getSocialIdentity();
  return result(await send(`/groups/${groupId}?${qs({ userEmail: email, userId })}`, "DELETE"));
}

// ==================== COMMUNITY ====================

const AUTHOR_COLORS = ["#CCFF00", "#3B82F6", "#10B981", "#F59E0B", "#EC4899", "#8B5CF6", "#06B6D4"];

const colorFor = (seed = "") => {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return AUTHOR_COLORS[h % AUTHOR_COLORS.length];
};

export function timeAgo(date) {
  const t = new Date(date).getTime();
  if (!t) return "Just now";
  const s = Math.max(0, Math.floor((Date.now() - t) / 1000));
  if (s < 60) return "Just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return new Date(t).toLocaleDateString();
}

export function mapPost(p) {
  const { email, userId } = getSocialIdentity();
  const likedBy = p.likedBy || [];
  const authorName = p.author || "Developer";
  const content = p.content || "";
  return {
    id: String(p.id || p._id),
    author_name: authorName,
    author_color: colorFor(authorName),
    author_id: p.authorId ? String(p.authorId) : "",
    tag: p.tag || "Showcase",
    title: p.title || "",
    // The backend stores the title as content when no details were given.
    body: content === p.title ? "" : content,
    link: p.link || "",
    created_at: timeAgo(p.createdAt),
    likes: p.likes || 0,
    likedByMe:
      typeof p.likedByMe === "boolean"
        ? p.likedByMe
        : Boolean((email && likedBy.includes(email)) || (userId && likedBy.includes(userId))),
    isMine:
      typeof p.isMine === "boolean"
        ? p.isMine
        : Boolean(userId && p.authorId && String(p.authorId) === userId),
    comments: (p.comments || []).map(mapComment),
  };
}

export function mapComment(c) {
  return {
    id: String(c._id || c.id || `${c.author}_${c.createdAt}`),
    author: c.author || "Member",
    role: c.authorRole || "student",
    text: c.text || "",
    created_at: timeAgo(c.createdAt),
  };
}

// -> array of mapped posts, or null when offline
export async function fetchPostsApi() {
  const { email, userId } = getSocialIdentity();
  const json = await safeFetch(`${MONGO_API_BASE_URL}/community?${qs({ userEmail: email, userId })}`, {
    headers: headers(false),
  });
  if (!json || json.success === false || !Array.isArray(json.data)) return null;
  return json.data.map(mapPost);
}

export async function createPostApi({ title, content, tag, link }) {
  const { email, userId, name, role, avatar } = getSocialIdentity();
  const res = result(
    await send("/community", "POST", {
      title,
      content,
      tag,
      link,
      author: name,
      authorRole: role,
      avatar: avatar && avatar.startsWith("http") && !avatar.includes("dicebear") ? avatar : undefined,
      authorId: userId,
      userEmail: email,
    })
  );
  if (res.ok && res.data) res.data = mapPost({ ...res.data, isMine: true, likedByMe: false });
  return res;
}

export async function updatePostApi(postId, { title, content, tag, link }) {
  const { email, userId } = getSocialIdentity();
  return result(
    await send(`/community/${postId}`, "PUT", { title, content, tag, link, userId, userEmail: email })
  );
}

// -> { ok, liked, likes }
export async function toggleLikeApi(postId) {
  const { email, userId } = getSocialIdentity();
  const json = await send(`/community/${postId}/like`, "POST", { userEmail: email, userId });
  const res = result(json);
  if (res.ok) {
    res.liked = Boolean(json.liked);
    res.likes = json.likes;
  }
  return res;
}

export async function addCommentApi(postId, text) {
  const { userId, name, role } = getSocialIdentity();
  const json = await send(`/community/${postId}/comments`, "POST", {
    text,
    author: name,
    authorRole: role,
    authorId: userId,
  });
  const res = result(json);
  if (res.ok) {
    res.comments = Array.isArray(json.comments)
      ? json.comments.map(mapComment)
      : res.data
        ? [mapComment(res.data)]
        : [];
  }
  return res;
}

export async function deletePostApi(postId) {
  const { email, userId } = getSocialIdentity();
  return result(await send(`/community/${postId}?${qs({ userId, userEmail: email })}`, "DELETE"));
}
