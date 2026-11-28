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

/** Each line names two people who must not draw each other, e.g. "Sam & Alex". */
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

/** Error messages, so the form can answer in the visitor's language. */
export const parseMessagesEn = {
  atLeast3: "Add at least 3 participants, one per line.",
  max100: "A draw can have at most 100 participants.",
  tooLong: (name: string) => `The name "${name}…" is too long.`,
  twice: (name: string) => `"${name}" is listed twice. Add a last name or initial to tell them apart.`,
  pairFormat: (pair: string) => `Write each pair as two names with an & between them. Check: "${pair}".`,
  notInList: (name: string) => `"${name}" in the exclusions is not in the participant list.`,
  self: (name: string) => `"${name}" can't be excluded from themselves.`,
};

export type ParseMessages = typeof parseMessagesEn;

export function validateDraw(
  namesText: string,
  pairsText: string,
  m: ParseMessages = parseMessagesEn,
): ParsedDraw | string {
  const names = parseNames(namesText);
  if (names.length < 3) return m.atLeast3;
  if (names.length > 100) return m.max100;
  const tooLong = names.find((n) => n.length > 80);
  if (tooLong) return m.tooLong(tooLong.slice(0, 20));

  const lower = names.map((n) => n.toLocaleLowerCase());
  const dup = names.find((_, i) => lower.indexOf(lower[i]) !== i);
  if (dup) return m.twice(dup);

  const byLower = new Map(names.map((n) => [n.toLocaleLowerCase(), n]));
  const pairs: [string, string][] = [];
  for (const group of parsePairs(pairsText)) {
    if (group.length !== 2) {
      return m.pairFormat(group.join(" & "));
    }
    const [a, b] = group.map((n) => byLower.get(n.toLocaleLowerCase()));
    const missing = !a ? group[0] : !b ? group[1] : null;
    if (missing) return m.notInList(missing);
    if (a === b) return m.self(a!);
    pairs.push([a!, b!]);
  }
  return { names, pairs };
}
