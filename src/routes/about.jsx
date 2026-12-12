import React, { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Nav, Footer } from "@/components/landing/Sections";
import { emailError } from "@/components/landing/validation";
import {
  Sparkles,
  Heart,
  Shield,
  Code,
  Rocket,
  Award,
  Mail,
  CheckCircle2,
} from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [{ title: "About — BuildVerse" }] }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <main className="min-h-screen bg-[#09090B] text-foreground">
      <Nav />

      {/* HERO BANNER */}
      <section className="relative pt-32 pb-20 px-6 max-w-7xl mx-auto text-center">
        <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-bold mb-6">
          <Sparkles className="w-4 h-4" />
          <span>Our Story & Philosophy</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white max-w-4xl mx-auto leading-tight">
          Built for builders who care about the details.
        </h1>

        <p className="mt-6 text-base text-zinc-400 max-w-2xl mx-auto leading-relaxed">
          BuildVerse (Nexus) was born from a passion for ultra-fast, high-craft
          web software. We empower engineers to ship production systems without
          sacrificing visual rhythm or performance.
        </p>
      </section>

      {/* VALUES GRID */}
      <section className="py-12 px-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-8 rounded-3xl bg-[#121215] border border-[#27272A]">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center mb-6">
              <Rocket className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-extrabold text-white mb-3">
              Speed Without Rot
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              We design software architectures that stay fast as you scale —
              from Rust WebGPU pipelines to MongoDB database indexes.
            </p>
          </div>

          <div className="p-8 rounded-3xl bg-[#121215] border border-[#27272A]">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center mb-6">
              <Heart className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-extrabold text-white mb-3">
              High Craft Aesthetic
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Aesthetics matter. Dark modes, subtle glassmorphism, fluid
              micro-animations, and clean typography elevate user trust.
            </p>
          </div>

          <div className="p-8 rounded-3xl bg-[#121215] border border-[#27272A]">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center mb-6">
              <Shield className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-extrabold text-white mb-3">
              Open Ecosystem
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Full transparency with open REST APIs, WebSocket events, and
              customizable design token standards.
            </p>
          </div>
        </div>
      </section>

      <ContactSection />

      <Footer />
    </main>
  );
}

function validateContact({ name, email, message }) {
  const errors = {};
  if (!name.trim()) errors.name = "Name is required.";
  else if (name.trim().length > 80) errors.name = "Name is too long.";
  const e = emailError(email);
  if (e) errors.email = e;
  if (message.trim().length < 10)
    errors.message = "Tell us a bit more (at least 10 characters).";
  else if (message.length > 2000)
    errors.message = "Message must be under 2000 characters.";
  return errors;
}

const fields = [
  { id: "name", label: "Full name", type: "text", max: 80 },
  { id: "email", label: "Work email", type: "email", max: 254 },
  {
    id: "company",
    label: "Company or campus (optional)",
    type: "text",
    max: 120,
  },
];

function ContactSection() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    company: "",
    message: "",
  });
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(false);

  const update = (key) => (e) => {
    const next = { ...form, [key]: e.target.value };
    setForm(next);
    if (errors[key]) setErrors(validateContact(next));
  };

  const inputClass = (key) =>
    `w-full rounded-xl border bg-[#18181B] px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-amber-500 ${
      errors[key] ? "border-destructive" : "border-[#27272A]"
    }`;

  const errorText = (key) =>
    errors[key] && (
      <p id={`${key}-error`} className="mt-1.5 text-xs text-destructive">
        {errors[key]}
      </p>
    );

  return (
    <>
      <section
        id="contact"
        className="relative pt-12 pb-10 px-6 max-w-3xl mx-auto text-center scroll-mt-24"
      >
        <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-bold mb-6">
          <Mail className="w-4 h-4" />
          <span>Campus & Enterprise</span>
        </div>
        <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white leading-tight">
          Talk to our team.
        </h2>
        <p className="mt-4 text-base text-zinc-400 leading-relaxed">
          Tell us about your college, bootcamp or organization and we&apos;ll
          get back to you within one business day.
        </p>
      </section>

      <section className="pb-20 px-6 max-w-xl mx-auto">
        {sent ? (
          <div
            role="status"
            className="p-8 rounded-3xl bg-[#121215] border border-[#27272A] text-center"
          >
            <CheckCircle2 className="mx-auto w-10 h-10 text-emerald-400" />
            <h3 className="mt-4 text-xl font-extrabold text-white">
              Thanks, {form.name.trim().split(" ")[0]}!
            </h3>
            <p className="mt-2 text-sm text-zinc-400">
              We&apos;ll reply to {form.email.trim()} shortly.
            </p>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              const errs = validateContact(form);
              setErrors(errs);
              if (Object.keys(errs).length === 0) setSent(true);
            }}
            className="p-8 rounded-3xl bg-[#121215] border border-[#27272A] space-y-5"
          >
            {fields.map((f) => (
              <div key={f.id}>
                <label
                  htmlFor={f.id}
                  className="block text-xs font-bold text-zinc-300 mb-1.5"
                >
                  {f.label}
                </label>
                <input
                  id={f.id}
                  type={f.type}
                  value={form[f.id]}
                  onChange={update(f.id)}
                  maxLength={f.max}
                  aria-invalid={!!errors[f.id]}
                  aria-describedby={errors[f.id] ? `${f.id}-error` : undefined}
                  className={inputClass(f.id)}
                />
                {errorText(f.id)}
              </div>
            ))}
            <div>
              <label
                htmlFor="message"
                className="block text-xs font-bold text-zinc-300 mb-1.5"
              >
                How can we help?
              </label>
              <textarea
                id="message"
                rows={5}
                value={form.message}
                onChange={update("message")}
                maxLength={2000}
                aria-invalid={!!errors.message}
                aria-describedby={errors.message ? "message-error" : undefined}
                className={inputClass("message")}
              />
              {errorText("message")}
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-amber-500 text-black text-xs font-black hover:bg-amber-400 transition-colors"
            >
              Send message →
            </button>
          </form>
        )}
      </section>
    </>
  );
}
