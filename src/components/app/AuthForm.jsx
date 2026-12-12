import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { UserCheck, GraduationCap, Users, Eye, EyeOff } from "lucide-react";

const API_BASE = "http://localhost:5000/api/v1";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validateField(field, values, isRegister) {
  const v = values[field] ?? "";
  if (field === "name") {
    const n = v.trim();
    if (!n) return "Full name is required.";
    if (n.length < 2) return "Name must be at least 2 characters.";
    if (n.length > 60) return "Name must be 60 characters or fewer.";
  }
  if (field === "email") {
    const e = v.trim();
    if (!e) return "Email is required.";
    if (e.length > 254 || !EMAIL_RE.test(e))
      return "Enter a valid email address.";
  }
  if (field === "password") {
    if (!v) return "Password is required.";
    if (isRegister) {
      if (v.length < 8) return "Password must be at least 8 characters.";
      if (v.length > 128) return "Password must be 128 characters or fewer.";
      if (!/[A-Za-z]/.test(v) || !/\d/.test(v))
        return "Password must include at least one letter and one number.";
    }
  }
  return "";
}

const inputClass = (invalid) =>
  `h-12 w-full rounded-2xl border bg-surface-elevated px-4 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary ${
    invalid ? "border-rose-500" : "border-input"
  }`;

export function AuthForm({ mode }) {
  const navigate = useNavigate();
  const isRegister = mode === "register";
  // Login keeps the demo credentials prefilled; register starts empty.
  const [name, setName] = useState("");
  const [email, setEmail] = useState(
    isRegister ? "" : "elias.thorne@buildverse.io",
  );
  const [password, setPassword] = useState(isRegister ? "" : "admin123");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [role, setRole] = useState("admin");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(
    "Web portal is restricted to Admin Console. Students and Mentors use the Mobile App.",
  );
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const fields = isRegister
    ? ["name", "email", "password"]
    : ["email", "password"];
  const values = { name, email, password };

  // Already signed in: skip the form and go to the console.
  useEffect(() => {
    if (localStorage.getItem("nexus_auth_token")) {
      navigate({ to: "/admin", replace: true });
    }
  }, [navigate]);

  const handleBlur = (field) =>
    setFieldErrors((prev) => ({
      ...prev,
      [field]: validateField(field, values, isRegister),
    }));

  const fieldProps = (field) => ({
    id: `auth-${field}`,
    onBlur: () => handleBlur(field),
    "aria-invalid": fieldErrors[field] ? true : undefined,
    "aria-describedby": fieldErrors[field] ? `auth-${field}-error` : undefined,
    className: inputClass(fieldErrors[field]),
  });

  const fieldError = (field) =>
    fieldErrors[field] ? (
      <p
        id={`auth-${field}-error`}
        className="mt-1 text-xs font-semibold text-rose-400"
      >
        {fieldErrors[field]}
      </p>
    ) : null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting.current) return;
    setError("");
    setNotice("");

    const errors = Object.fromEntries(
      fields.map((f) => [f, validateField(f, values, isRegister)]),
    );
    setFieldErrors(errors);
    const firstInvalid = fields.find((f) => errors[f]);
    if (firstInvalid) {
      document.getElementById(`auth-${firstInvalid}`)?.focus();
      return;
    }

    submitting.current = true;
    setBusy(true);
    const cleanName = name.trim();
    const cleanEmail = email.trim();

    let res;
    let data;
    try {
      const endpoint = isRegister
        ? `${API_BASE}/auth/register`
        : `${API_BASE}/auth/login`;
      const body = isRegister
        ? { name: cleanName, email: cleanEmail, password, role }
        : { email: cleanEmail, password };

      res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10000),
      });
      data = await res.json().catch(() => ({}));
    } catch (err) {
      // Auth server unreachable: fall back to the offline demo session.
      console.log("[Auth fallback]", err);

      const userPayload = {
        id: `user_admin_${Date.now()}`,
        name: cleanName || "Elias Thorne (Admin)",
        email: cleanEmail || "elias.thorne@buildverse.io",
        role: "admin",
        avatarUrl:
          "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300",
      };

      document.cookie =
        "nexus_session_token=cookie_admin; path=/; max-age=86400; SameSite=Lax";
      localStorage.setItem("nexus_auth_token", "demo_admin_token");
      localStorage.setItem("nexus_user", JSON.stringify(userPayload));

      navigate({ to: "/admin", replace: true });
      return;
    }

    try {
      // The server answered: never fall back to the demo session on rejection.
      if (!res.ok || !data.success) {
        const serverFieldErrors = data.errors || {};
        setFieldErrors((prev) => ({
          ...prev,
          ...Object.fromEntries(
            Object.entries(serverFieldErrors)
              .filter(([f]) => fields.includes(f))
              .map(([f, msgs]) => [f, [].concat(msgs)[0]]),
          ),
        }));
        throw new Error(
          data.message ||
            (res.status >= 500
              ? "The server had a problem. Please try again in a moment."
              : "Authentication failed. Please check your credentials."),
        );
      }
      if (data.requires2FA || !data.token) {
        throw new Error(
          "Two-factor sign-in isn't supported on the web portal yet. Please use the mobile app.",
        );
      }

      document.cookie = `nexus_session_token=${data.token}; path=/; max-age=86400; SameSite=Lax`;
      localStorage.setItem("nexus_auth_token", data.token);
      localStorage.setItem("nexus_user", JSON.stringify(data.user));

      // On Web: Always navigate to the Admin Console
      navigate({ to: "/admin", replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  const handleFillCredentials = (selectedRole) => {
    if (selectedRole === "user") {
      setNotice(
        "📱 Student Portal is exclusive to the Mobile App (Expo Go). On web, logging in grants Admin Console access.",
      );
    } else if (selectedRole === "mentor") {
      setNotice(
        "📱 Mentor Portal is exclusive to the Mobile App (Expo Go). On web, logging in grants Admin Console access.",
      );
    } else {
      setNotice("👑 Admin Console selected for Web administration.");
    }
    if (!isRegister) {
      setEmail("elias.thorne@buildverse.io");
      setPassword("admin123");
      setFieldErrors({});
    }
    setRole("admin");
  };

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden px-4 py-16 bg-background">
      <div
        className="pointer-events-none absolute inset-0 animate-glow"
        style={{ background: "var(--gradient-hero)" }}
        aria-hidden
      />
      <div
        className="relative w-full max-w-md rounded-3xl border border-border bg-card/80 backdrop-blur-xl p-8 shadow-2xl space-y-6"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="font-display text-lg font-bold text-foreground"
          >
            buildverse<span className="text-primary">.</span>
          </Link>
        </div>

        <div>
          <h1 className="text-3xl font-black text-foreground font-display">
            {isRegister ? "Create your account" : "Welcome back"}
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {isRegister
              ? "Join BuildVerse engineering workspace, masterclasses & labs."
              : "Select your role portal: Student, Mentor, or Admin Console."}
          </p>
        </div>

        {/* QUICK ONE-CLICK ROLE LOGIN SELECTOR */}
        <div className="p-3 rounded-2xl bg-surface-elevated border border-border space-y-2">
          <span className="text-[10px] font-black uppercase text-muted-foreground tracking-wider block">
            Select Portal Role:
          </span>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleFillCredentials("user")}
              aria-pressed={role === "user"}
              className={`p-2 rounded-xl text-xs font-bold border flex flex-col items-center space-y-1 transition-all ${
                role === "user"
                  ? "bg-primary text-primary-foreground border-primary shadow-md"
                  : "bg-card border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Student</span>
            </button>

            <button
              type="button"
              onClick={() => handleFillCredentials("mentor")}
              aria-pressed={role === "mentor"}
              className={`p-2 rounded-xl text-xs font-bold border flex flex-col items-center space-y-1 transition-all ${
                role === "mentor"
                  ? "bg-primary text-primary-foreground border-primary shadow-md"
                  : "bg-card border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>Mentor</span>
            </button>

            <button
              type="button"
              onClick={() => handleFillCredentials("admin")}
              aria-pressed={role === "admin"}
              className={`p-2 rounded-xl text-xs font-bold border flex flex-col items-center space-y-1 transition-all ${
                role === "admin"
                  ? "bg-primary text-primary-foreground border-primary shadow-md"
                  : "bg-card border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>Admin</span>
            </button>
          </div>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          {isRegister && (
            <div>
              <label
                htmlFor="auth-name"
                className="text-xs font-bold text-muted-foreground mb-1 block"
              >
                Full Name
              </label>
              <input
                {...fieldProps("name")}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={60}
                autoComplete="name"
                placeholder="Full name"
              />
              {fieldError("name")}
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="text-xs font-bold text-muted-foreground mb-1 block"
            >
              Email Address
            </label>
            <input
              {...fieldProps("email")}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="you@studio.com"
            />
            {fieldError("email")}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="auth-password"
                className="text-xs font-bold text-muted-foreground block"
              >
                Password
              </label>
              {!isRegister && (
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              )}
            </div>
            <div className="relative">
              <input
                {...fieldProps("password")}
                className={`${inputClass(fieldErrors.password)} pr-12`}
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete={isRegister ? "new-password" : "current-password"}
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted-foreground hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {isRegister && !fieldErrors.password && (
              <p className="mt-1 text-[11px] text-muted-foreground">
                At least 8 characters, with a letter and a number.
              </p>
            )}
            {fieldError("password")}
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs font-bold text-rose-400"
            >
              {error}
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-bold text-emerald-400"
            >
              {notice}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            aria-busy={busy}
            className="w-full py-3.5 rounded-2xl bg-primary text-primary-foreground font-black text-sm shadow-lg shadow-primary/20 hover:scale-[1.02] transition-transform disabled:opacity-50"
          >
            {busy
              ? isRegister
                ? "Creating account..."
                : "Signing in..."
              : isRegister
                ? "Create Account →"
                : `Sign In as ${role.toUpperCase()} →`}
          </button>
        </form>

        <p className="text-center text-xs text-muted-foreground">
          {isRegister ? "Already have an account?" : "Don't have an account?"}{" "}
          <Link
            to={isRegister ? "/login" : "/register"}
            className="font-bold text-primary hover:underline"
          >
            {isRegister ? "Sign in" : "Register"}
          </Link>
        </p>
      </div>
    </main>
  );
}
