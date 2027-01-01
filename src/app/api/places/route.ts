import type { NextRequest } from "next/server";
import { placesQuerySchema } from "@/features/places/schema";
import { searchPlaces } from "@/features/places/server/search-places";
import { appError } from "@/lib/app-error";
import { err } from "@/lib/result";
import { jsonResponse } from "@/server/http/json-response";

export async function GET(request: NextRequest) {
  const query = placesQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!query.success) return jsonResponse(err(appError("INVALID_REQUEST")));
  return jsonResponse(await searchPlaces(query.data));
}
