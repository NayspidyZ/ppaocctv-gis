import type {
  CameraItem,
  CameraStats,
  RouteItem,
  SaveCameraPayload,
  SaveRoutePayload,
} from "./types";

interface GasEnvelope<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  name?: string;
  role?: string;
  timestamp?: string;
}

function getGasConfig() {
  const url = process.env.GAS_WEBAPP_URL?.trim();
  const secret = process.env.GAS_SECRET?.trim();

  if (!url) {
    throw new Error("GAS_WEBAPP_URL is not configured in environment variables");
  }
  if (!secret) {
    throw new Error("GAS_SECRET is not configured in environment variables");
  }
  return { url, secret };
}

async function callGasGet<T>(action: string): Promise<GasEnvelope<T>> {
  const { url, secret } = getGasConfig();
  const endpoint = new URL(url);
  endpoint.searchParams.set("action", action);
  endpoint.searchParams.set("secret", secret);

  const response = await fetch(endpoint.toString(), {
    method: "GET",
    redirect: "follow",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`GAS HTTP error: ${response.status}`);
  }

  return (await response.json()) as GasEnvelope<T>;
}

async function callGasPost<T>(
  action: string,
  payload: Record<string, unknown>
): Promise<GasEnvelope<T>> {
  const { url, secret } = getGasConfig();

  const response = await fetch(url, {
    method: "POST",
    redirect: "follow",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
    },
    body: JSON.stringify({
      action,
      secret,
      ...payload,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`GAS HTTP error: ${response.status}`);
  }

  return (await response.json()) as GasEnvelope<T>;
}

export async function gasHealthCheck() {
  return callGasGet("health");
}

export async function gasGetMapData(): Promise<CameraItem[]> {
  const res = await callGasGet<CameraItem[]>("getMapData");
  if (!res.success || !Array.isArray(res.data)) {
    throw new Error(res.message || "Failed to fetch map data from GAS");
  }
  return res.data;
}

export async function gasGetStats(): Promise<CameraStats> {
  const res = await callGasGet<CameraStats>("getStats");
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to fetch stats from GAS");
  }
  return res.data;
}

export async function gasVerifyUser(username: string, password: string) {
  return callGasPost("login", { username, password });
}

export async function gasSaveCamera(data: SaveCameraPayload) {
  return callGasPost("saveData", { data });
}

export async function gasDeleteCamera(id: string) {
  return callGasPost("deleteData", { id });
}

export async function gasRemoveCameraImage(id: string) {
  return callGasPost("removeImage", { id });
}

export async function gasGetRoutes(): Promise<RouteItem[]> {
  const res = await callGasGet<RouteItem[]>("getRoutes");
  if (!res.success || !Array.isArray(res.data)) {
    throw new Error(res.message || "Failed to fetch routes from GAS");
  }
  return res.data;
}

export async function gasSaveRoute(data: SaveRoutePayload | SaveRoutePayload[]) {
  return callGasPost("saveRoute", { data });
}

export async function gasDeleteRoute(id: string) {
  return callGasPost("deleteRoute", { id });
}
