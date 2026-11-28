import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Name draw",
  description: "Free Secret Santa name draw with private reveal links.",
};

const steps = [
  ["Add everyone", "Type the names of everyone taking part."],
  ["Set exclusions", "Partners or housemates who shouldn't draw each other."],
  ["Share the links", "Each person gets a private link that shows only who they drew."],
];

export default function DrawHome() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <p className="text-4xl">🎁</p>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight">Name draw</h1>
      <p className="mt-3 max-w-xl text-lg text-muted">
        Draw names for Secret Santa or any gift exchange. Nobody draws themselves, and nobody
        else, not even you, sees who drew whom.
      </p>
      <Link href="/draw/new" className="btn mt-8">
        Start a draw
      </Link>

      <ol className="mt-14 grid gap-4 sm:grid-cols-3">
        {steps.map(([title, body], i) => (
          <li key={title} className="rounded-2xl border border-border bg-card p-5">
            <p className="text-sm font-semibold text-brand">Step {i + 1}</p>
            <h2 className="mt-1 font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-muted">{body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
