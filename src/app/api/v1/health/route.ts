import { NextRequest } from "next/server";
import { errorResponse, handleCorsPreflight, okResponse } from "@/lib/api-response";
import { gasHealthCheck } from "@/lib/gas-client";

export async function OPTIONS(req: NextRequest) {
  return handleCorsPreflight(req);
}

export async function GET(req: NextRequest) {
  const checkGas = req.nextUrl.searchParams.get("checkGas") === "1";

  try {
    const payload: Record<string, unknown> = {
      service: "cctv-map-gis-api",
      version: "v1",
      status: "ok",
      timestamp: new Date().toISOString(),
    };

    if (checkGas) {
      const gas = await gasHealthCheck();
      payload.gas = gas;
    }

    return okResponse(req, payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Health check failed";
    return errorResponse(req, "GAS_UNREACHABLE", message, 502);
  }
}
