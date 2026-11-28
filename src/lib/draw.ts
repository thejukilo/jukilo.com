/**
 * Name draw (Secret Santa) assignment.
 *
 * Every participant gives to exactly one other participant and receives from
 * exactly one. Nobody draws themselves and no (giver, receiver) pair listed in
 * `exclusions` is used. Solved with randomised backtracking, which is instant
 * for any realistic group size.
 */

export type Exclusion = { giver: string; receiver: string };

export type Assignment = { giver: string; receiver: string };

export class ImpossibleDrawError extends Error {
  constructor() {
    super(
      "No valid draw exists with these exclusions. Remove an exclusion or add a participant.",
    );
    this.name = "ImpossibleDrawError";
  }
}

export function drawNames(
  participants: string[],
  exclusions: Exclusion[] = [],
  random: () => number = Math.random,
): Assignment[] {
  if (new Set(participants).size !== participants.length) {
    throw new Error("Participant ids must be unique.");
  }
  if (participants.length < 2) {
    throw new Error("A draw needs at least 2 participants.");
  }

  const blocked = new Set(exclusions.map((e) => `${e.giver}\u0000${e.receiver}`));
  const allowed = (giver: string, receiver: string) =>
    giver !== receiver && !blocked.has(`${giver}\u0000${receiver}`);

  // Most constrained givers first keeps the search tiny.
  const givers = shuffle(participants, random).sort(
    (a, b) =>
      participants.filter((r) => allowed(a, r)).length -
      participants.filter((r) => allowed(b, r)).length,
  );

  const taken = new Set<string>();
  const result = new Map<string, string>();

  const solve = (index: number): boolean => {
    if (index === givers.length) return true;
    const giver = givers[index];
    for (const receiver of shuffle(participants, random)) {
      if (taken.has(receiver) || !allowed(giver, receiver)) continue;
      taken.add(receiver);
      result.set(giver, receiver);
      if (solve(index + 1)) return true;
      taken.delete(receiver);
      result.delete(giver);
    }
    return false;
  };

  if (!solve(0)) throw new ImpossibleDrawError();

  return participants.map((giver) => ({ giver, receiver: result.get(giver)! }));
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
