import type { Metadata } from "next";
import { ForgotForm } from "../account/forms";

export const metadata: Metadata = { title: "forgot password" };

export default function ForgotPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:py-20">
      <h1 className="display text-6xl sm:text-7xl">it happens</h1>
      <p className="mt-4 text-sm">type your email and we&apos;ll send a link to pick a new password.</p>
      <ForgotForm />
    </div>
  );
}
