import type { Metadata } from "next";
import { connection } from "next/server";
import { isConfigured } from "@/lib/supabase";
import { CreateDrawForm } from "./form";

// Checked per request so turning Supabase on only needs the env vars, not a rebuild.
export const instant = false;

export const metadata: Metadata = { title: "New name draw" };

export default async function NewDrawPage() {
  await connection();
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">New name draw</h1>
      {isConfigured() ? (
        <CreateDrawForm />
      ) : (
        <p className="mt-6 rounded-lg border border-border bg-card p-4 text-muted">
          The name draw isn&apos;t connected to its database yet. Set SUPABASE_URL and
          SUPABASE_SERVICE_ROLE_KEY to turn it on.
        </p>
      )}
    </div>
  );
}
