import type { NextRequest } from "next/server";
import { autocompleteQuerySchema } from "@/features/places/schema";
import { autocomplete } from "@/features/places/server/autocomplete";
import { appError } from "@/lib/app-error";
import { err } from "@/lib/result";
import { jsonResponse } from "@/server/http/json-response";

export async function GET(request: NextRequest) {
  const query = autocompleteQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!query.success) return jsonResponse(err(appError("INVALID_REQUEST")));
  return jsonResponse(await autocomplete(query.data.q, query.data.session));
}
