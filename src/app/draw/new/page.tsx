import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { isConfigured } from "@/lib/supabase";
import { authConfigured, currentUser } from "@/lib/auth";
import { Snowflake } from "../stickers";
import { CreateDrawForm } from "./form";

// Checked per request so turning Supabase on only needs the env vars, not a rebuild.
export const instant = false;

export const metadata: Metadata = { title: "start a draw" };

export default async function NewDrawPage() {
  await connection();
  // With sign-in set up, organisers need an account so they can edit draws later.
  if (authConfigured() && !(await currentUser())) redirect("/draw/login?next=/draw/new");
  return (
    <div className="relative mx-auto max-w-2xl px-4 py-14 sm:py-20">
      <Snowflake color="#ff8ad8" className="pointer-events-none absolute right-4 top-10 w-14 rotate-12 sm:-right-16 sm:w-20" />
      <p className="chip bg-zap">new draw</p>
      <h1 className="display mt-5 text-6xl sm:text-7xl">
        who&apos;s
        <br />
        in?
      </h1>
      {isConfigured() ? (
        <CreateDrawForm />
      ) : (
        <p className="mt-8 rounded-2xl border-2 border-ink bg-white p-5">
          the name draw isn&apos;t connected to its database yet. set SUPABASE_URL and
          SUPABASE_SECRET_KEY to turn it on.
        </p>
      )}
    </div>
  );
}
