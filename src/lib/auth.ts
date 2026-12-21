import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import type { UserSession } from "./types";

export const SESSION_COOKIE_NAME = "cctv_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim();
  if (!secret || secret.length < 16) {
    throw new Error("SESSION_SECRET must be configured (at least 16 characters)");
  }
  return secret;
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(encodedPayload)
    .digest("base64url");
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function createSessionToken(user: Omit<UserSession, "exp">): string {
  const payload: UserSession = {
    ...user,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = signPayload(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string | undefined): UserSession | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  const expectedSig = signPayload(encoded);
  if (!timingSafeEqualStr(signature, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as UserSession;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<UserSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export interface AuthResult {
  authorized: boolean;
  mode?: "session" | "api_key";
  user?: UserSession;
}

export async function authorizeApiRequest(req: NextRequest): Promise<AuthResult> {
  // 1. Check x-api-key header for external web apps
  const apiKey = req.headers.get("x-api-key")?.trim();
  const expectedApiKey = process.env.EXTERNAL_API_KEY?.trim();
  if (apiKey && expectedApiKey && timingSafeEqualStr(apiKey, expectedApiKey)) {
    return { authorized: true, mode: "api_key" };
  }

  // 2. Check HTTP-only session cookie for web users
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (session) {
    return { authorized: true, mode: "session", user: session };
  }

  return { authorized: false };
}
