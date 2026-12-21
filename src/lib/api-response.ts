import { NextRequest, NextResponse } from "next/server";
import type { ApiResponse } from "./types";

export function getCorsHeaders(req: NextRequest): Record<string, string> {
  const allowedConfig = process.env.ALLOWED_ORIGINS?.trim() || "*";
  const requestOrigin = req.headers.get("origin") || "*";

  let allowOrigin = "*";
  if (allowedConfig !== "*") {
    const allowedList = allowedConfig.split(",").map((s) => s.trim());
    allowOrigin = allowedList.includes(requestOrigin) ? requestOrigin : allowedList[0] || "";
  }

  const headers: Record<string, string> = {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, x-api-key",
  };

  if (allowOrigin !== "*") {
    headers["Access-Control-Allow-Credentials"] = "true";
    headers["Vary"] = "Origin";
  }

  return headers;
}

export function handleCorsPreflight(req: NextRequest): NextResponse {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(req),
  });
}

export function okResponse<T>(
  req: NextRequest,
  data: T,
  meta?: Record<string, unknown>,
  status = 200
): NextResponse<ApiResponse<T>> {
  return NextResponse.json(
    {
      success: true,
      data,
      ...(meta ? { meta } : {}),
    },
    {
      status,
      headers: getCorsHeaders(req),
    }
  );
}

export function errorResponse(
  req: NextRequest,
  code: string,
  message: string,
  status = 400
): NextResponse<ApiResponse<never>> {
  return NextResponse.json(
    {
      success: false,
      error: { code, message },
    },
    {
      status,
      headers: getCorsHeaders(req),
    }
  );
}
