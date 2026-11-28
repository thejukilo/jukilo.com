import type { Metadata } from "next";
import { Fragment, type ReactNode } from "react";
import { privacyMarkdown } from "@/content/privacy";

export const metadata: Metadata = {
  title: "Privacy",
  description: "Privacy policy for the PPL Exam Prep app.",
};

const EMAIL = "support@jukilo.com";

function linkify(text: string): ReactNode {
  const parts = text.split(EMAIL);
  return parts.map((part, i) => (
    <Fragment key={i}>
      {part}
      {i < parts.length - 1 && (
        <a href={`mailto:${EMAIL}`} className="text-brand underline">
          {EMAIL}
        </a>
      )}
    </Fragment>
  ));
}

/** Renders the small subset of Markdown used in src/content/privacy.ts. */
function render(markdown: string): ReactNode[] {
  return markdown
    .trim()
    .split(/\n\s*\n/)
    .map((block, i) => {
      if (block.startsWith("# ")) {
        return (
          <h1 key={i} className="text-3xl font-semibold tracking-tight">
            {block.slice(2)}
          </h1>
        );
      }
      if (block.startsWith("## ")) {
        return (
          <h2 key={i} className="pt-4 text-xl font-semibold">
            {block.slice(3)}
          </h2>
        );
      }
      if (block.startsWith("- ")) {
        return (
          <ul key={i} className="list-disc space-y-2 pl-6">
            {block.split("\n").map((item, j) => (
              <li key={j}>{linkify(item.replace(/^- /, ""))}</li>
            ))}
          </ul>
        );
      }
      return <p key={i}>{linkify(block)}</p>;
    });
}

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-4 px-4 py-12 leading-relaxed">
      {render(privacyMarkdown)}
    </article>
  );
}
