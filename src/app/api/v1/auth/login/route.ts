import { NextRequest } from "next/server";
import { errorResponse, handleCorsPreflight, okResponse } from "@/lib/api-response";
import { createSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { gasVerifyUser } from "@/lib/gas-client";

export async function OPTIONS(req: NextRequest) {
  return handleCorsPreflight(req);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { username?: string; password?: string };
    const username = body.username?.trim();
    const password = body.password?.trim();

    if (!username || !password) {
      return errorResponse(req, "BAD_REQUEST", "กรุณาระบุชื่อผู้ใช้และรหัสผ่าน", 400);
    }

    const result = await gasVerifyUser(username, password);
    if (!result.success) {
      return errorResponse(
        req,
        "INVALID_CREDENTIALS",
        result.message || "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง",
        401
      );
    }

    const user = {
      username,
      name: result.name || "ผู้ใช้งานระบบ",
      role: result.role || "user",
    };

    const token = createSessionToken(user);
    const response = okResponse(req, { user });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Login failed";
    return errorResponse(req, "INTERNAL_ERROR", message, 500);
  }
}
