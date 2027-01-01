import { connection } from "next/server";
import { ok } from "@/lib/result";
import { jsonResponse } from "@/server/http/json-response";

export async function GET() {
  // Without this the response is prerendered at build time and proves nothing about the server.
  await connection();
  return jsonResponse(ok({ status: "ok" }));
}
