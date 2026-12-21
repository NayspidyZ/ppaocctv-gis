import { revalidateTag } from "next/cache";
import { NextRequest } from "next/server";
import { errorResponse, handleCorsPreflight, okResponse } from "@/lib/api-response";
import { authorizeApiRequest } from "@/lib/auth";
import { calculatePathLengthMeters, simplifyPath } from "@/lib/constants";
import { gasGetRoutes, gasSaveRoute } from "@/lib/gas-client";
import type { CableType, SaveRoutePayload } from "@/lib/types";

export async function OPTIONS(req: NextRequest) {
  return handleCorsPreflight(req);
}

export async function GET(req: NextRequest) {
  const auth = await authorizeApiRequest(req);
  if (!auth.authorized) {
    return errorResponse(req, "UNAUTHORIZED", "ต้องเข้าสู่ระบบหรือระบุ x-api-key ที่ถูกต้อง", 401);
  }

  try {
    const routes = await gasGetRoutes();
    const cableType = req.nextUrl.searchParams.get("cableType")?.trim();
    const phase = req.nextUrl.searchParams.get("phase")?.trim();
    const q = req.nextUrl.searchParams.get("q")?.trim().toLowerCase();

    const filtered = routes.filter((item) => {
      if (cableType && cableType !== "all" && item.cableType !== cableType) return false;
      if (phase && phase !== "all" && item.phase !== phase) return false;
      if (q) {
        const hay = `${item.id} ${item.name} ${item.details} ${item.phase} ${item.cableType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return okResponse(req, filtered, {
      total: routes.length,
      filtered: filtered.length,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load routes";
    return errorResponse(req, "GAS_ERROR", message, 502);
  }
}

function normalizeRouteInput(
  raw: Partial<SaveRoutePayload>,
  fallbackRecorder: string
): SaveRoutePayload | null {
  if (!raw.name?.trim() || !Array.isArray(raw.path) || raw.path.length < 2) {
    return null;
  }

  const validPoints = raw.path.filter(
    (pt): pt is [number, number] =>
      Array.isArray(pt) &&
      pt.length >= 2 &&
      typeof pt[0] === "number" &&
      typeof pt[1] === "number" &&
      !Number.isNaN(pt[0]) &&
      !Number.isNaN(pt[1])
  );

  if (validPoints.length < 2) return null;

  const cleanPath = simplifyPath(validPoints);
  const allowedTypes: CableType[] = ["fiber", "lan", "power", "other"];
  const cableType: CableType = allowedTypes.includes(raw.cableType as CableType)
    ? (raw.cableType as CableType)
    : "fiber";

  return {
    id: raw.id?.trim() || undefined,
    name: raw.name.trim(),
    cableType,
    phase: raw.phase?.trim() || "53",
    color: raw.color?.trim() || "#f97316",
    lineStyle: raw.lineStyle === "dashed" ? "dashed" : "solid",
    lengthMeters: calculatePathLengthMeters(cleanPath),
    details: raw.details?.trim() || "",
    path: cleanPath,
    recorder: raw.recorder?.trim() || fallbackRecorder,
  };
}

export async function POST(req: NextRequest) {
  const auth = await authorizeApiRequest(req);
  if (!auth.authorized) {
    return errorResponse(req, "UNAUTHORIZED", "ต้องเข้าสู่ระบบหรือระบุ x-api-key ที่ถูกต้อง", 401);
  }

  try {
    const body = (await req.json()) as
      | Partial<SaveRoutePayload>
      | { routes?: Partial<SaveRoutePayload>[] };
    const recorder = auth.user?.name || "API";

    const rawList =
      "routes" in body && Array.isArray(body.routes) ? body.routes : [body as Partial<SaveRoutePayload>];

    const normalized = rawList
      .map((item) => normalizeRouteInput(item, recorder))
      .filter((item): item is SaveRoutePayload => item !== null);

    if (normalized.length === 0) {
      return errorResponse(
        req,
        "VALIDATION_ERROR",
        "กรุณาระบุชื่อแนวสายและพิกัดเส้นทางอย่างน้อย 2 จุด",
        400
      );
    }

    const result = await gasSaveRoute(normalized.length === 1 ? normalized[0] : normalized);
    if (!result.success) {
      return errorResponse(req, "SAVE_FAILED", result.message || "บันทึกแนวสายไม่สำเร็จ", 400);
    }

    revalidateTag("routes", "max");
    return okResponse(
      req,
      { message: result.message || "บันทึกแนวสายสัญญาณสำเร็จ", count: normalized.length },
      undefined,
      201
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to save route";
    return errorResponse(req, "INTERNAL_ERROR", message, 500);
  }
}
