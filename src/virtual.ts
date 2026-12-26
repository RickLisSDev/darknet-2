export function systemState() {
  return {
    pins: [] as number[],
    collection: [] as any[],
    bookmarks: ["search", "forum", "jobs"],
    codes: [] as string[],
    bank: 0,
    shares: 0,
    job: null as null | { game: number; required: number },
    claims: [] as string[],
    posts: [] as string[],
  };
}
export type System = ReturnType<typeof systemState>;
export const bytes = (s: string) => new TextEncoder().encode(s).length;
export function validateSystem(s: System) {
  const ints = (a: any, max: number) =>
    Array.isArray(a) &&
    a.every((n) => Number.isSafeInteger(n) && n >= 0 && n < max);
  const strings = (a: any) =>
    Array.isArray(a) && a.every((v) => typeof v === "string");
  if (
    !s ||
    ![s.bank, s.shares].every(
      (n) => Number.isSafeInteger(n) && n >= 0 && n <= 1e10,
    ) ||
    !ints(s.pins, 17) ||
    new Set(s.pins).size !== s.pins.length ||
    ![s.bookmarks, s.codes, s.claims, s.posts].every(strings) ||
    !Array.isArray(s.collection) ||
    s.collection.some(
      (v) =>
        typeof v?.name !== "string" ||
        typeof v.serial !== "string" ||
        typeof v.author !== "string" ||
        !ints(v.games, 17) ||
        !ints([v.tier], 6) ||
        typeof v.color !== "string" ||
        typeof v.sticker !== "string" ||
        typeof v.date !== "string",
    ) ||
    (s.job &&
      (!ints([s.job.game], 17) || !Number.isSafeInteger(s.job.required)))
  )
    throw Error("Повреждены данные системы");
}
