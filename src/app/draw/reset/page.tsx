import type { Metadata } from "next";
import { ResetForm } from "../account/forms";

export const metadata: Metadata = { title: "new password" };

export default function ResetPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:py-20">
      <h1 className="display text-6xl sm:text-7xl">fresh password</h1>
      <p className="mt-4 text-sm">at least 8 characters. a short sentence works great.</p>
      <ResetForm />
    </div>
  );
}
