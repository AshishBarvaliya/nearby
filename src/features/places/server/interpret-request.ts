import "server-only";
import { MAX_RADIUS } from "../types";
import { CATEGORIES, type Category } from "./categories";

export type SearchPlan = {
  /** Extra words to match against name, brand or cuisine. Letters and digits only. */
  terms: string[];
  label: string;
  /** Words to send to Google Places, without a named location. */
  queryText: string;
  /** A place named in the request, as in "cafes in Glenelg". */
  where: string | null;
  radius: number | null;
  openingTimesIgnored: boolean;
};

const NEAR_ME =
  /\b(?:near|around|close to|by)\s+(?:me|here|my\s+(?:location|home|house|place|area))\b|\bnear\s?by\b/g;
const OPENING_TIMES =
  /\b(?:open|opened)\s+(?:right\s+)?(?:now|today|tonight|late|24\s*hours?)\b|\b24\s*(?:\/\s*7|hours?)\b|\blate\s+night\b/g;
const WITHIN =
  /\b(?:within|under|less than)\s+(\d+(?:\.\d+)?)\s*(km|kms|kilomet\w+|m|met\w+|mi|miles?)\b/;
const NAMED_PLACE = /^(.+?)\s+(?:near|in|around|at|close to)\s+(?:the\s+)?(.+)$/;

const FILLER_WORDS = new Set(
  (
    "a an and any around at best by can cheap close closest do find for from get give good great " +
    "have here i in is list local location looking me my near nearest need now of on open or place " +
    "places please recommend search shop shops show some somewhere something store stores the there " +
    "to top us want we what where which with within you your buy go services service"
  ).split(" "),
);

/**
 * Turns a plain-language request into a search plan using fixed rules, not an AI model: it is
 * free, instant and testable. Words we do not recognise are searched for, never silently dropped.
 */
export function interpretRequest(request: string): SearchPlan | null {
  let text = request.toLowerCase().normalize("NFC").replace(/[’']/g, "");

  const withoutTimes = text.replace(OPENING_TIMES, " ");
  const openingTimesIgnored = withoutTimes !== text;
  text = withoutTimes.replace(NEAR_ME, " ");

  const within = text.match(WITHIN);
  const radius = within ? toRadius(Number(within[1]), within[2] ?? "m") : null;
  text = text.replace(WITHIN, " ").replace(/\s+/g, " ").trim();

  // Only split on "in" or "near" when the first part is a known category. Otherwise a business
  // name such as "Shop in the Square" would be mistaken for a location.
  const named = text.match(NAMED_PLACE);
  const what = named?.[1] ? matchCategories(toWords(named[1])) : null;
  const where = what?.categories.length ? (named?.[2] ?? null) : null;
  const { categories, leftover } = where && what ? what : matchCategories(toWords(text));

  const terms = leftover.filter((word) => !FILLER_WORDS.has(word) && word.length > 1);
  if (categories.length === 0 && terms.length === 0) return null;

  return {
    terms: terms.map(singular),
    label: describe(categories, terms),
    queryText: (where && named?.[1] ? named[1] : text).trim(),
    where,
    radius,
    openingTimesIgnored,
  };
}

function toWords(text: string): string[] {
  return text.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
}

/** Finds every category phrase, longest first, so "coffee shop" wins over "coffee". */
function matchCategories(words: string[]): { categories: Category[]; leftover: string[] } {
  const normalized = words.map(singular);
  const used = new Set<number>();
  const found = new Map<number, Category>();

  for (const { phrase, category } of PHRASES) {
    for (let start = 0; start + phrase.length <= words.length; start++) {
      const matches = phrase.every(
        (word, offset) => normalized[start + offset] === word && !used.has(start + offset),
      );
      if (!matches) continue;
      phrase.forEach((_, offset) => used.add(start + offset));
      found.set(start, category);
    }
  }

  const inReadingOrder = [...found].sort(([a], [b]) => a - b).map(([, category]) => category);
  return {
    categories: [...new Set(inReadingOrder)],
    leftover: words.filter((_, index) => !used.has(index)),
  };
}

function singular(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && /(?:ch|sh|x|ss|z)es$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

function toRadius(amount: number, unit: string): number {
  const meters = unit.startsWith("k") ? 1000 : unit.startsWith("mi") ? 1609 : 1;
  return Math.min(MAX_RADIUS, Math.max(100, Math.round(amount * meters)));
}

function describe(categories: Category[], terms: string[]): string {
  const subject = categories.map((match) => match.label).join(", ") || "Places";
  return terms.length ? `${subject} matching “${terms.join(" ")}”` : subject;
}

const PHRASES = CATEGORIES.flatMap((category) =>
  category.phrases.map((phrase) => ({ phrase: toWords(phrase).map(singular), category })),
).sort((a, b) => b.phrase.length - a.phrase.length);
