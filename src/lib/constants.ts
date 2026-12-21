export const APP_CONFIG = {
  appTitle: "ระบบสารสนเทศภูมิศาสตร์ (GIS) กล้องโทรทัศน์วงจรปิด CCTV",
  appTitleLine1: "ระบบสารสนเทศภูมิศาสตร์ (GIS)",
  appTitleLine2: "กล้องโทรทัศน์วงจรปิด CCTV",
  shortTitle: "Phuket PAO CCTV GIS",
  organizationName: "องค์การบริหารส่วนจังหวัดภูเก็ต",
  defaultCenter: { lon: 98.338, lat: 7.8804 },
  defaultZoom: 12,
};

export const PHASE_OPTIONS = [
  { value: "53", label: "เฟส 53" },
  { value: "189", label: "เฟส 189" },
  { value: "chalong", label: "เฟสท่าเรือฉลอง" },
  { value: "phuket-pao", label: "เฟส อบจ.ภูเก็ต" },
  { value: "khao-to-sae", label: "เขาโต๊ะแซะ" },
  { value: "ratsada", label: "เฟสรัษฎา" },
] as const;

export function getPhaseLabel(value: string): string {
  const found = PHASE_OPTIONS.find((p) => p.value === value);
  return found ? found.label : value || "ไม่ระบุ";
}

export const CABLE_TYPE_OPTIONS = [
  { value: "fiber", label: "สาย Fiber Optic", defaultColor: "#f97316" },
  { value: "lan", label: "สาย LAN / UTP", defaultColor: "#a855f7" },
  { value: "power", label: "สายไฟฟ้า", defaultColor: "#ef4444" },
  { value: "other", label: "สายอื่นๆ", defaultColor: "#14b8a6" },
] as const;

export const ROUTE_COLOR_PRESETS = [
  "#f97316", // Orange (Fiber)
  "#a855f7", // Purple (LAN)
  "#ef4444", // Red (Power)
  "#14b8a6", // Teal
  "#eab308", // Yellow
  "#ec4899", // Pink
  "#3b82f6", // Blue
];

export function getCableTypeLabel(value: string): string {
  const found = CABLE_TYPE_OPTIONS.find((c) => c.value === value);
  return found ? found.label : "สายอื่นๆ";
}

/**
 * Haversine distance in meters along a [lat, lng][] polyline path.
 */
export function calculatePathLengthMeters(path: [number, number][]): number {
  if (path.length < 2) return 0;
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  let total = 0;

  for (let i = 1; i < path.length; i++) {
    const [lat1, lng1] = path[i - 1];
    const [lat2, lng2] = path[i];
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    total += R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  return Math.round(total);
}

export function formatDistance(meters: number): string {
  if (!meters || meters < 1) return "0 ม.";
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(2)} กม.`;
  }
  return `${Math.round(meters).toLocaleString()} ม.`;
}

/**
 * Downsamples a path if it exceeds maxPoints to keep Google Sheets cell size safe
 * and map rendering smooth.
 */
export function simplifyPath(
  path: [number, number][],
  maxPoints = 600
): [number, number][] {
  const rounded = path.map(
    ([lat, lng]) => [Number(lat.toFixed(6)), Number(lng.toFixed(6))] as [number, number]
  );
  if (rounded.length <= maxPoints) return rounded;

  const step = (rounded.length - 1) / (maxPoints - 1);
  const result: [number, number][] = [];
  for (let i = 0; i < maxPoints - 1; i++) {
    result.push(rounded[Math.round(i * step)]);
  }
  result.push(rounded[rounded.length - 1]);
  return result;
}

/**
 * Compresses an image file client-side (max width 1280px, JPEG 80%)
 * to keep Vercel API payloads fast and under the 4.5MB limit.
 */
export function compressImageFile(
  file: File,
  maxWidth = 1280,
  quality = 0.8
): Promise<{ base64: string; mimeType: string; name: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("ไม่สามารถอ่านไฟล์รูปภาพได้"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("ไฟล์รูปภาพไม่ถูกต้อง"));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas context unavailable"));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const mimeType = "image/jpeg";
        const base64 = canvas.toDataURL(mimeType, quality);
        resolve({ base64, mimeType, name: file.name.replace(/\.[^.]+$/, ".jpg") });
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
