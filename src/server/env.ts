import "server-only";
import { z } from "zod";

/**
 * The only place that reads `process.env` for app settings. Add new variables here and to
 * `.env.example`. Never prefix a secret with `NEXT_PUBLIC_`: that ships it to the browser.
 */
const envSchema = z.object({
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  GOOGLE_MAPS_API_KEY: z.string().trim().min(1),
});

export function parseEnv(source: Record<string, string | undefined>) {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    // Report names and reasons only, never the values.
    throw new Error(`Invalid environment variables:\n${z.prettifyError(parsed.error)}`);
  }
  return parsed.data;
}

export const env = parseEnv(process.env);
