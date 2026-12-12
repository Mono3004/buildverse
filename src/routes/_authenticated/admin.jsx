import React from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import AdminModule from "@/admin";

export const Route = createFileRoute("/_authenticated/admin")({
  // UI-only gate: the backend must also enforce roles on its endpoints.
  beforeLoad: ({ context }) => {
    const u = context.user;
    const role = u?.user_metadata?.role || u?.role;
    if (!["admin"].includes(role)) throw redirect({ to: "/dashboard" });
  },
  component: AdminPage,
});

function AdminPage() {
  return <AdminModule />;
}
