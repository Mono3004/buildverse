import React from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Mail } from "lucide-react";

// shortcut: no self-service reset endpoint exists in the backend yet, so this page routes users to support; replace with a reset form once /auth/forgot-password exists.
const SUPPORT_EMAIL = "buildverse123@gmail.com";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Reset password — BuildVerse workspace" },
      {
        name: "description",
        content: "Get help resetting your BuildVerse workspace password.",
      },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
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
        <Link to="/" className="font-display text-lg font-bold text-foreground">
          buildverse<span className="text-primary">.</span>
        </Link>
        <div>
          <h1 className="text-3xl font-black text-foreground font-display">
            Forgot your password?
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Email our support team from the address on your account and we'll
            help you reset it.
          </p>
        </div>
        <a
          href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Password reset request")}`}
          className="flex w-full items-center justify-center gap-2 py-3.5 rounded-2xl bg-primary text-primary-foreground font-black text-sm shadow-lg shadow-primary/20 hover:scale-[1.02] transition-transform"
        >
          <Mail className="w-4 h-4" />
          Email {SUPPORT_EMAIL}
        </a>
        <p className="text-center text-xs text-muted-foreground">
          Remembered it?{" "}
          <Link to="/login" className="font-bold text-primary hover:underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
