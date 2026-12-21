import { NextRequest } from "next/server";
import { errorResponse, handleCorsPreflight, okResponse } from "@/lib/api-response";
import { authorizeApiRequest } from "@/lib/auth";
import { gasGetStats } from "@/lib/gas-client";

export async function OPTIONS(req: NextRequest) {
  return handleCorsPreflight(req);
}

export async function GET(req: NextRequest) {
  const auth = await authorizeApiRequest(req);
  if (!auth.authorized) {
    return errorResponse(req, "UNAUTHORIZED", "ต้องเข้าสู่ระบบหรือระบุ x-api-key ที่ถูกต้อง", 401);
  }

  try {
    const stats = await gasGetStats();
    return okResponse(req, stats);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load stats";
    return errorResponse(req, "GAS_ERROR", message, 502);
  }
}
