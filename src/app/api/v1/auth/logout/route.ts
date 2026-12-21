import { NextRequest } from "next/server";
import { handleCorsPreflight, okResponse } from "@/lib/api-response";
import { SESSION_COOKIE_NAME } from "@/lib/auth";

export async function OPTIONS(req: NextRequest) {
  return handleCorsPreflight(req);
}

export async function POST(req: NextRequest) {
  const response = okResponse(req, { loggedOut: true });
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
