"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import type { GroupPerson } from "@/lib/group";
import type { PickState } from "../actions";
import { useT } from "../../../lang";

type Act = (id: string, prev: PickState, form: FormData) => Promise<PickState>;

const colors = ["bg-bubblegum", "bg-lime", "bg-pool", "bg-paper", "bg-grape text-paper", "bg-tomato text-paper"];

export function GroupPicker({
  people,
  onThisPhone,
  pick,
  open,
}: {
  people: GroupPerson[];
  onThisPhone: { name: string; token: string }[];
  pick: Act;
  open: Act;
}) {
  const g = useT().group;
  const [chosen, setChosen] = useState<GroupPerson | null>(null);

  if (chosen) {
    return chosen.claimed ? (
      <TakenPanel key={chosen.id} person={chosen} action={open.bind(null, chosen.id)} onBack={() => setChosen(null)} />
    ) : (
      <ConfirmPanel key={chosen.id} person={chosen} action={pick.bind(null, chosen.id)} onBack={() => setChosen(null)} />
    );
  }

  return (
    <>
      {onThisPhone.length > 0 && (
        <div className="mt-8 rounded-[2rem] bg-ink p-5 text-paper">
          <p className="text-xs font-bold uppercase tracking-wide text-zap">{g.onThisPhone}</p>
          <div className="mt-3 flex flex-col gap-2">
            {onThisPhone.map((p) => (
              <Link key={p.token} href={`/draw/r/${p.token}`} className="pill w-full bg-zap py-3.5 text-base text-ink">
                {g.openMine(p.name)} →
              </Link>
            ))}
          </div>
          <p className="mt-3 text-xs text-paper/80">{g.someoneElse}</p>
        </div>
      )}
      <ul className="mt-8 grid grid-cols-2 gap-3">
        {people.map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => setChosen(p)}
              className={`flex min-h-20 w-full flex-col items-center justify-center rounded-3xl border-2 border-ink px-3 py-3 transition-transform active:scale-95 ${
                p.claimed ? "bg-white/60 text-ink/50" : `${colors[i % colors.length]} hover:-rotate-2`
              }`}
            >
              <span className="display break-words text-2xl leading-tight">{p.name}</span>
              {p.claimed && <span className="mt-1 text-xs font-bold">🔒 {g.taken}</span>}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function PinField({ label, hint, required }: { label: string; hint?: string; required?: boolean }) {
  return (
    <label className="mt-6 block text-left">
      <span className="draw-label">{label}</span>
      <input
        name="pin"
        inputMode="numeric"
        pattern="[0-9]{4}"
        maxLength={4}
        autoComplete="off"
        required={required}
        placeholder="• • • •"
        className="draw-field mt-2 text-center font-mono text-3xl tracking-[0.5em]"
      />
      {hint && <span className="mt-2 block text-xs leading-relaxed">{hint}</span>}
    </label>
  );
}

function Panel({ title, children, onBack }: { title: string; children: React.ReactNode; onBack: () => void }) {
  const g = useT().group;
  return (
    <div className="pop-in mt-8 rounded-[2rem] border-2 border-ink bg-paper p-6 text-left">
      <h2 className="display text-4xl leading-tight">{title}</h2>
      {children}
      <button type="button" onClick={onBack} className="mt-4 w-full py-3 text-sm font-bold underline underline-offset-4">
        {g.back}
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
  action: (prev: PickState, form: FormData) => Promise<PickState>;
  onBack: () => void;
}) {
  const g = useT().group;
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <Panel title={g.confirmTitle(person.name)} onBack={onBack}>
      <p className="mt-3 text-sm leading-relaxed">{g.confirmBody}</p>
      <form action={formAction}>
        <PinField label={g.pinLabel} hint={g.pinHint} />
        <ErrorNote error={state.error} />
        <button disabled={pending} className="pill mt-6 w-full py-4 text-lg">
          {pending ? g.opening : g.yes}
        </button>
      </form>
    </Panel>
  );
}

function TakenPanel({
  person,
  action,
  onBack,
}: {
  person: GroupPerson;
  action: (prev: PickState, form: FormData) => Promise<PickState>;
  onBack: () => void;
}) {
  const t = useT();
  const g = t.group;
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <Panel title={g.takenTitle(person.name)} onBack={onBack}>
      {person.locked ? (
        <p className="mt-3 text-sm leading-relaxed">{t.errors.pinLocked}</p>
      ) : person.hasPin ? (
        <form action={formAction}>
          <p className="mt-3 text-sm leading-relaxed">{g.takenBody}</p>
          <PinField label={g.pin} required />
          <ErrorNote error={state.error} />
          <button disabled={pending} className="pill mt-6 w-full py-4 text-lg">
            {pending ? g.opening : g.takenOpen}
          </button>
        </form>
      ) : (
        <p className="mt-3 text-sm leading-relaxed">{g.takenNoPin}</p>
      )}
      <p className="mt-5 rounded-2xl bg-zap p-3 text-sm leading-relaxed">{g.takenWrong}</p>
    </Panel>
  );
}
