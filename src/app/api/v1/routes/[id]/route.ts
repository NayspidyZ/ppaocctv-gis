import { revalidateTag } from "next/cache";
import { NextRequest } from "next/server";
import { errorResponse, handleCorsPreflight, okResponse } from "@/lib/api-response";
import { authorizeApiRequest } from "@/lib/auth";
import { gasDeleteRoute } from "@/lib/gas-client";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function OPTIONS(req: NextRequest) {
  return handleCorsPreflight(req);
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  const auth = await authorizeApiRequest(req);
  if (!auth.authorized) {
    return errorResponse(req, "UNAUTHORIZED", "ต้องเข้าสู่ระบบหรือระบุ x-api-key ที่ถูกต้อง", 401);
  }

  try {
    const { id } = await context.params;
    const result = await gasDeleteRoute(id);

    if (!result.success) {
      return errorResponse(req, "DELETE_FAILED", result.message || "ลบแนวสายไม่สำเร็จ", 404);
    }

    revalidateTag("routes", "max");
    return okResponse(req, { id, message: result.message || "ลบแนวสายสัญญาณสำเร็จ" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete route";
    return errorResponse(req, "INTERNAL_ERROR", message, 500);
  }
}
