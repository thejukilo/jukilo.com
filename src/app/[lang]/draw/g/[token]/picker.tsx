"use client";

import { useActionState, useState } from "react";
import type { GroupPerson } from "@/lib/group";
import type { PickState } from "../actions";
import { useT } from "../../../lang";

type Pick = (id: string) => Promise<PickState>;

const colors = ["bg-bubblegum", "bg-lime", "bg-pool", "bg-paper", "bg-grape text-paper", "bg-tomato text-paper"];

export function GroupPicker({
  people,
  pick,
}: {
  people: GroupPerson[];
  pick: Pick;
}) {
  const g = useT().group;
  const [chosen, setChosen] = useState<GroupPerson | null>(null);

  if (chosen) {
    return chosen.claimed ? (
      <TakenPanel key={chosen.id} person={chosen} onBack={() => setChosen(null)} />
    ) : (
      <ConfirmPanel key={chosen.id} person={chosen} action={pick.bind(null, chosen.id)} onBack={() => setChosen(null)} />
    );
  }

  return (
    <>
      <ul className="mt-8 grid grid-cols-2 gap-3">
        {people.map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => setChosen(p)}
              className={`flex min-h-20 w-full flex-col items-center justify-center rounded-3xl border-2 border-ink px-3 py-3 transition-transform active:scale-95 ${
                p.claimed ? "border-ink/30 bg-white/50 text-ink/45" : `${colors[i % colors.length]} hover:-rotate-2`
              }`}
            >
              <span className={`display break-words text-2xl leading-tight ${p.claimed ? "line-through decoration-4" : ""}`}>
                {p.name}
              </span>
              {p.claimed && <span className="mt-1 text-xs font-bold">✓ {g.taken}</span>}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Panel({
  title,
  children,
  onBack,
  backLabel,
}: {
  title: string;
  children: React.ReactNode;
  onBack: () => void;
  backLabel?: string;
}) {
  const g = useT().group;
  return (
    <div className="pop-in mt-8 rounded-[2rem] border-2 border-ink bg-paper p-6 text-left">
      <h2 className="display text-4xl leading-tight">{title}</h2>
      {children}
      <button type="button" onClick={onBack} className="mt-4 w-full py-3 text-sm font-bold underline underline-offset-4">
        {backLabel ?? g.back}
      </button>
    </div>
  );
}

function ErrorNote({ error }: { error?: string }) {
  return error ? (
    <p role="alert" className="mt-4 rounded-2xl bg-tomato p-3 text-sm font-bold text-paper">
      {error}
    </p>
  ) : null;
}

function ConfirmPanel({
  person,
  action,
  onBack,
}: {
  person: GroupPerson;
  action: () => Promise<PickState>;
  onBack: () => void;
}) {
  const g = useT().group;
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <Panel title={g.confirmTitle(person.name)} onBack={onBack}>
      <p className="mt-3 text-sm leading-relaxed">{g.confirmBody}</p>
      <form action={formAction}>
        <ErrorNote error={state.error} />
        <button disabled={pending} className="pill mt-6 w-full py-4 text-lg">
          {pending ? g.opening : g.yes}
        </button>
      </form>
    </Panel>
  );
}

function TakenPanel({ person, onBack }: { person: GroupPerson; onBack: () => void }) {
  const g = useT().group;
  return (
    <Panel title={g.takenTitle(person.name)} onBack={onBack} backLabel={g.backToList}>
      <p className="mt-3 text-sm leading-relaxed">{g.takenBody}</p>
      <p className="mt-5 rounded-2xl bg-zap p-3 text-sm leading-relaxed">{g.takenWrong}</p>
    </Panel>
  );
}
