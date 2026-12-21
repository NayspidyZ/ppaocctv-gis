export type DeviceType = "cctv" | "node";

export type CableType = "fiber" | "lan" | "power" | "other";

export type LineStyle = "solid" | "dashed";

export interface RouteItem {
  id: string;
  timestamp: string;
  name: string;
  cableType: CableType;
  phase: string;
  color: string;
  lineStyle: LineStyle;
  lengthMeters: number;
  details: string;
  path: [number, number][]; // [lat, lng]
  recorder: string;
}

export interface SaveRoutePayload {
  id?: string;
  name: string;
  cableType: CableType;
  phase: string;
  color: string;
  lineStyle: LineStyle;
  lengthMeters: number;
  details?: string;
  path: [number, number][];
  recorder?: string;
}

export interface CameraItem {
  id: string;
  timestamp: string;
  type: DeviceType;
  deviceId: string;
  locationName: string;
  details: string;
  phase: string;
  lat: number;
  lng: number;
  imageUrl: string;
  recorder: string;
}

export interface PhaseBreakdown {
  cctv: number;
  node: number;
  total: number;
}

export interface CameraStats {
  total: number;
  cctvCount: number;
  nodeCount: number;
  byPhase: Record<string, PhaseBreakdown>;
}

export interface SaveCameraPayload {
  id?: string;
  deviceType: DeviceType;
  deviceId: string;
  locationName: string;
  locationDetails?: string;
  phase: string;
  gps: string;
  recorder?: string;
  imageBase64?: string;
  imageMimeType?: string;
  imageName?: string;
}

export interface UserSession {
  username: string;
  name: string;
  role: string;
  exp: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  meta?: Record<string, unknown>;
  error?: {
    code: string;
    message: string;
  };
}
