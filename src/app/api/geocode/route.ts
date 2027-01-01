import type { NextRequest } from "next/server";
import { geocodeQuerySchema } from "@/features/places/schema";
import { geocode } from "@/features/places/server/nominatim";
import { appError } from "@/lib/app-error";
import { err } from "@/lib/result";
import { jsonResponse } from "@/server/http/json-response";

export async function GET(request: NextRequest) {
  const query = geocodeQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!query.success) return jsonResponse(err(appError("INVALID_REQUEST")));
  return jsonResponse(await geocode(query.data.q.toLowerCase()));
}
