import { revalidateTag } from "next/cache";
import { NextRequest } from "next/server";
import { errorResponse, handleCorsPreflight, okResponse } from "@/lib/api-response";
import { authorizeApiRequest } from "@/lib/auth";
import { gasGetMapData, gasSaveCamera } from "@/lib/gas-client";
import type { SaveCameraPayload } from "@/lib/types";

export async function OPTIONS(req: NextRequest) {
  return handleCorsPreflight(req);
}

export async function GET(req: NextRequest) {
  const auth = await authorizeApiRequest(req);
  if (!auth.authorized) {
    return errorResponse(req, "UNAUTHORIZED", "ต้องเข้าสู่ระบบหรือระบุ x-api-key ที่ถูกต้อง", 401);
  }

  try {
    const items = await gasGetMapData();
    const type = req.nextUrl.searchParams.get("type")?.trim();
    const phase = req.nextUrl.searchParams.get("phase")?.trim();
    const q = req.nextUrl.searchParams.get("q")?.trim().toLowerCase();

    const filtered = items.filter((item) => {
      if (type && type !== "all" && item.type !== type) return false;
      if (phase && phase !== "all" && item.phase !== phase) return false;
      if (q) {
        const haystack = `${item.id} ${item.deviceId} ${item.locationName} ${item.details} ${item.phase}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return okResponse(req, filtered, {
      total: items.length,
      filtered: filtered.length,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load cameras";
    return errorResponse(req, "GAS_ERROR", message, 502);
  }
}

export async function POST(req: NextRequest) {
  const auth = await authorizeApiRequest(req);
  if (!auth.authorized) {
    return errorResponse(req, "UNAUTHORIZED", "ต้องเข้าสู่ระบบหรือระบุ x-api-key ที่ถูกต้อง", 401);
  }

  try {
    const body = (await req.json()) as Partial<SaveCameraPayload>;

    if (!body.deviceId?.trim() || !body.locationName?.trim() || !body.gps?.trim()) {
      return errorResponse(
        req,
        "VALIDATION_ERROR",
        "กรุณาระบุ deviceId, locationName และ gps ให้ครบถ้วน",
        400
      );
    }

    const payload: SaveCameraPayload = {
      id: body.id?.trim() || undefined,
      deviceType: body.deviceType === "node" ? "node" : "cctv",
      deviceId: body.deviceId.trim(),
      locationName: body.locationName.trim(),
      locationDetails: body.locationDetails?.trim() || "",
      phase: body.phase?.trim() || "53",
      gps: body.gps.trim(),
      recorder: body.recorder?.trim() || auth.user?.name || "API",
      imageBase64: body.imageBase64,
      imageMimeType: body.imageMimeType,
      imageName: body.imageName,
    };

    const result = await gasSaveCamera(payload);
    if (!result.success) {
      return errorResponse(req, "SAVE_FAILED", result.message || "ไม่สามารถบันทึกข้อมูลได้", 400);
    }

    revalidateTag("cameras", "max");
    return okResponse(req, { message: result.message || "บันทึกข้อมูลสำเร็จ" }, undefined, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to save camera";
    return errorResponse(req, "INTERNAL_ERROR", message, 500);
  }
}
