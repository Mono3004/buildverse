// Form validation helpers shared by the portfolio/profile/mentor/admin pages.
export const URL_RE = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// YouTube watch/short links refuse to load in an iframe; convert them to /embed/.
export function toEmbedUrl(url) {
  const m = url.match(
    /(?:youtube\.com\/watch\?(?:.*&)?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{11})/,
  );
  return m ? `https://www.youtube.com/embed/${m[1]}` : url;
}

export function validateCourse({
  title,
  summary = "",
  videoUrl = "",
  mentor = "",
}) {
  const e = {};
  if (!title) e.title = "Course title is required.";
  else if (title.length < 3 || title.length > 100)
    e.title = "Title must be 3-100 characters.";
  if (summary.length > 500) e.summary = "Max 500 characters.";
  if (videoUrl && !URL_RE.test(videoUrl))
    e.videoUrl = "Enter a valid URL starting with http:// or https://";
  if (mentor.length > 80) e.mentor = "Max 80 characters.";
  return e;
}
