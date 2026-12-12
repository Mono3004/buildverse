export function emailError(value) {
  const v = value.trim();
  if (!v) return "Email is required.";
  if (v.length > 254) return "Email is too long.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v))
    return "Enter a valid email address.";
  return "";
}
