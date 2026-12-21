import { NextRequest } from "next/server";
import { errorResponse, handleCorsPreflight, okResponse } from "@/lib/api-response";
import { authorizeApiRequest } from "@/lib/auth";

export async function OPTIONS(req: NextRequest) {
  return handleCorsPreflight(req);
}

export async function GET(req: NextRequest) {
  const auth = await authorizeApiRequest(req);
  if (!auth.authorized || !auth.user) {
    return errorResponse(req, "UNAUTHORIZED", "ยังไม่ได้เข้าสู่ระบบ", 401);
  }

  return okResponse(req, {
    user: {
      username: auth.user.username,
      name: auth.user.name,
      role: auth.user.role,
    },
  });
}
