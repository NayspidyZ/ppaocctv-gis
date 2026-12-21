import { revalidateTag } from "next/cache";
import { NextRequest } from "next/server";
import { errorResponse, handleCorsPreflight, okResponse } from "@/lib/api-response";
import { authorizeApiRequest } from "@/lib/auth";
import { gasDeleteCamera, gasGetMapData } from "@/lib/gas-client";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function OPTIONS(req: NextRequest) {
  return handleCorsPreflight(req);
}

export async function GET(req: NextRequest, context: RouteContext) {
  const auth = await authorizeApiRequest(req);
  if (!auth.authorized) {
    return errorResponse(req, "UNAUTHORIZED", "ต้องเข้าสู่ระบบหรือระบุ x-api-key ที่ถูกต้อง", 401);
  }

  try {
    const { id } = await context.params;
    const items = await gasGetMapData();
    const found = items.find((item) => item.id === id);

    if (!found) {
      return errorResponse(req, "NOT_FOUND", `ไม่พบข้อมูลอุปกรณ์รหัส ${id}`, 404);
    }

    return okResponse(req, found);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load camera";
    return errorResponse(req, "GAS_ERROR", message, 502);
  }
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  const auth = await authorizeApiRequest(req);
  if (!auth.authorized) {
    return errorResponse(req, "UNAUTHORIZED", "ต้องเข้าสู่ระบบหรือระบุ x-api-key ที่ถูกต้อง", 401);
  }

  try {
    const { id } = await context.params;
    const result = await gasDeleteCamera(id);

    if (!result.success) {
      return errorResponse(req, "DELETE_FAILED", result.message || "ลบข้อมูลไม่สำเร็จ", 404);
    }

    revalidateTag("cameras", "max");
    return okResponse(req, { id, message: result.message || "ลบข้อมูลสำเร็จ" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete camera";
    return errorResponse(req, "INTERNAL_ERROR", message, 500);
  }
}
