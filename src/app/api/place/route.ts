import type { NextRequest } from "next/server";
import { placeQuerySchema } from "@/features/places/schema";
import { placeDetails } from "@/features/places/server/place-details";
import { appError } from "@/lib/app-error";
import { err } from "@/lib/result";
import { jsonResponse } from "@/server/http/json-response";

export async function GET(request: NextRequest) {
  const query = placeQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!query.success) return jsonResponse(err(appError("INVALID_REQUEST")));
  return jsonResponse(await placeDetails(query.data.id, query.data.session));
}
