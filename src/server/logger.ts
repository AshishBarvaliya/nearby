import "server-only";
import { env } from "./env";

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 } as const;
type Level = keyof typeof LEVELS;
type Fields = Record<string, string | number | boolean | undefined>;

/** One JSON object per line, so hosts can index it. The host adds the timestamp. */
function write(level: Level, event: string, fields: Fields = {}) {
  if (LEVELS[level] < LEVELS[env.LOG_LEVEL]) return;
  console[level](JSON.stringify({ ...fields, level, event }));
}

/** Never log secrets, full URLs, search text or coordinates: location is personal data. */
export const logger = {
  debug: (event: string, fields?: Fields) => write("debug", event, fields),
  info: (event: string, fields?: Fields) => write("info", event, fields),
  warn: (event: string, fields?: Fields) => write("warn", event, fields),
  error: (event: string, fields?: Fields) => write("error", event, fields),
};
