/** Parse the create-draw form text fields. Pure, so it can be unit tested. */

export type ParsedDraw = {
  names: string[];
  pairs: [string, string][];
};

export function parseNames(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/\s+/g, " "))
    .filter(Boolean);
}

/** Each line names two people who must not draw each other, e.g. "Anna & Ben". */
export function parsePairs(text: string): string[][] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) =>
      line
        .split(/\s*(?:&|\+|,|\/|\band\b|\ben\b|\bund\b|\bet\b)\s*/i)
        .map((n) => n.trim().replace(/\s+/g, " "))
        .filter(Boolean),
    );
}

export function validateDraw(namesText: string, pairsText: string): ParsedDraw | string {
  const names = parseNames(namesText);
  if (names.length < 3) return "Add at least 3 participants, one per line.";
  if (names.length > 100) return "A draw can have at most 100 participants.";
  const tooLong = names.find((n) => n.length > 80);
  if (tooLong) return `The name "${tooLong.slice(0, 20)}…" is too long.`;

  const lower = names.map((n) => n.toLocaleLowerCase());
  const dup = names.find((_, i) => lower.indexOf(lower[i]) !== i);
  if (dup) return `"${dup}" is listed twice. Add a last name or initial to tell them apart.`;

  const byLower = new Map(names.map((n) => [n.toLocaleLowerCase(), n]));
  const pairs: [string, string][] = [];
  for (const group of parsePairs(pairsText)) {
    if (group.length !== 2) {
      return `Write each exclusion as two names, like "Anna & Ben". Check: "${group.join(" & ")}".`;
    }
    const [a, b] = group.map((n) => byLower.get(n.toLocaleLowerCase()));
    const missing = !a ? group[0] : !b ? group[1] : null;
    if (missing) return `"${missing}" in the exclusions is not in the participant list.`;
    if (a === b) return `"${a}" can't be excluded from themselves.`;
    pairs.push([a!, b!]);
  }
  return { names, pairs };
}
