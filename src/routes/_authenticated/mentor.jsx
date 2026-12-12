import React from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import MentorModule from "@/mentor";

export const Route = createFileRoute("/_authenticated/mentor")({
  // UI-only gate: the backend must also enforce roles on its endpoints.
  beforeLoad: ({ context }) => {
    const u = context.user;
    const role = u?.user_metadata?.role || u?.role;
    if (!["mentor", "admin"].includes(role))
      throw redirect({ to: "/dashboard" });
  },
  component: MentorPage,
});

function MentorPage() {
  return <MentorModule />;
}
