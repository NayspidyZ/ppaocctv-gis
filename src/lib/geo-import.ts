import JSZip from "jszip";
import { calculatePathLengthMeters, simplifyPath } from "./constants";

export interface ParsedRouteCandidate {
  tempId: string;
  name: string;
  details: string;
  path: [number, number][];
  lengthMeters: number;
  selected: boolean;
}

function parseKmlCoordinateString(raw: string): [number, number][] {
  const points: [number, number][] = [];
  const tokens = raw.trim().split(/\s+/);
  for (const token of tokens) {
    const parts = token.split(",");
    if (parts.length >= 2) {
      const lng = parseFloat(parts[0]);
      const lat = parseFloat(parts[1]);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        points.push([lat, lng]);
      }
    }
  }
  return points;
}

export function parseKmlText(xmlText: string): ParsedRouteCandidate[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, "text/xml");
  const parseError = doc.querySelector("parsererror");
  if (parseError) {
    throw new Error("ไฟล์ KML ไม่ถูกต้องหรือไม่สามารถอ่านโครงสร้าง XML ได้");
  }

  const results: ParsedRouteCandidate[] = [];
  const placemarks = Array.from(doc.getElementsByTagName("Placemark"));

  placemarks.forEach((pm, pmIndex) => {
    const nameEl = pm.getElementsByTagName("name")[0];
    const descEl = pm.getElementsByTagName("description")[0];
    const baseName = nameEl?.textContent?.trim() || `แนวสาย #${pmIndex + 1}`;
    const details = descEl?.textContent?.replace(/<[^>]+>/g, " ").trim() || "";

    const lineStrings = Array.from(pm.getElementsByTagName("LineString"));
    lineStrings.forEach((ls, lsIndex) => {
      const coordEl = ls.getElementsByTagName("coordinates")[0];
      if (!coordEl?.textContent) return;
      const rawPath = parseKmlCoordinateString(coordEl.textContent);
      if (rawPath.length < 2) return;

      const path = simplifyPath(rawPath);
      const name =
        lineStrings.length > 1 ? `${baseName} (${lsIndex + 1})` : baseName;

      results.push({
        tempId: `kml-${pmIndex}-${lsIndex}`,
        name,
        details,
        path,
        lengthMeters: calculatePathLengthMeters(path),
        selected: true,
      });
    });
  });

  if (results.length === 0) {
    throw new Error("ไม่พบข้อมูลเส้นทาง (LineString) ในไฟล์ KML นี้");
  }

  return results;
}

function toLatLngPair(coord: unknown): [number, number] | null {
  if (!Array.isArray(coord) || coord.length < 2) return null;
  const lng = Number(coord[0]);
  const lat = Number(coord[1]);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  return [lat, lng];
}

export function parseGeoJsonText(jsonText: string): ParsedRouteCandidate[] {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let data: any;
  try {
    data = JSON.parse(jsonText);
  } catch {
    throw new Error("ไฟล์ GeoJSON ไม่ใช่รูปแบบ JSON ที่ถูกต้อง");
  }

  const results: ParsedRouteCandidate[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const features: any[] =
    data.type === "FeatureCollection" && Array.isArray(data.features)
      ? data.features
      : data.type === "Feature"
        ? [data]
        : data.type === "LineString" || data.type === "MultiLineString"
          ? [{ type: "Feature", properties: {}, geometry: data }]
          : [];

  features.forEach((feature, fIdx) => {
    const geom = feature?.geometry;
    if (!geom) return;
    const props = feature.properties || {};
    const baseName =
      String(props.name || props.Name || props.title || "").trim() ||
      `แนวสาย #${fIdx + 1}`;
    const details = String(props.description || props.details || "").trim();

    if (geom.type === "LineString" && Array.isArray(geom.coordinates)) {
      const rawPath = geom.coordinates
        .map(toLatLngPair)
        .filter((p: [number, number] | null): p is [number, number] => p !== null);
      if (rawPath.length >= 2) {
        const path = simplifyPath(rawPath);
        results.push({
          tempId: `geo-${fIdx}-0`,
          name: baseName,
          details,
          path,
          lengthMeters: calculatePathLengthMeters(path),
          selected: true,
        });
      }
    } else if (geom.type === "MultiLineString" && Array.isArray(geom.coordinates)) {
      geom.coordinates.forEach((line: unknown[], lIdx: number) => {
        if (!Array.isArray(line)) return;
        const rawPath = line
          .map(toLatLngPair)
          .filter((p: [number, number] | null): p is [number, number] => p !== null);
        if (rawPath.length >= 2) {
          const path = simplifyPath(rawPath);
          results.push({
            tempId: `geo-${fIdx}-${lIdx}`,
            name: geom.coordinates.length > 1 ? `${baseName} (${lIdx + 1})` : baseName,
            details,
            path,
            lengthMeters: calculatePathLengthMeters(path),
            selected: true,
          });
        }
      });
    }
  });

  if (results.length === 0) {
    throw new Error("ไม่พบข้อมูลเส้นทาง (LineString / MultiLineString) ในไฟล์ GeoJSON นี้");
  }

  return results;
}

export async function parseKmzFile(file: File): Promise<ParsedRouteCandidate[]> {
  let zip: JSZip;
  try {
    const buffer = await file.arrayBuffer();
    zip = await JSZip.loadAsync(buffer);
  } catch {
    throw new Error("ไฟล์ KMZ ไม่ถูกต้องหรือไม่สามารถแตกไฟล์ได้");
  }

  const kmlEntries = Object.values(zip.files)
    .filter((entry) => !entry.dir && entry.name.toLowerCase().endsWith(".kml"))
    .sort((a, b) => {
      // Prioritize root doc.kml if present
      if (a.name.toLowerCase() === "doc.kml") return -1;
      if (b.name.toLowerCase() === "doc.kml") return 1;
      return a.name.localeCompare(b.name);
    });

  if (kmlEntries.length === 0) {
    throw new Error("ไม่พบไฟล์ .kml ภายในไฟล์ KMZ นี้");
  }

  const allRoutes: ParsedRouteCandidate[] = [];
  for (let i = 0; i < kmlEntries.length; i++) {
    const kmlText = await kmlEntries[i].async("string");
    try {
      const parsed = parseKmlText(kmlText).map((r) => ({
        ...r,
        tempId: `kmz-${i}-${r.tempId}`,
      }));
      allRoutes.push(...parsed);
    } catch {
      // Skip KML entries without LineString when multiple KML files exist
    }
  }

  if (allRoutes.length === 0) {
    throw new Error("ไม่พบข้อมูลเส้นทาง (LineString) ในไฟล์ KMZ นี้");
  }

  return allRoutes;
}

export async function parseGeoFile(file: File): Promise<ParsedRouteCandidate[]> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".kmz")) {
    return parseKmzFile(file);
  }

  const text = await file.text();
  if (lower.endsWith(".kml")) {
    return parseKmlText(text);
  }
  if (lower.endsWith(".geojson") || lower.endsWith(".json")) {
    return parseGeoJsonText(text);
  }
  // Auto-detect by content
  const trimmed = text.trim();
  if (trimmed.startsWith("<")) {
    return parseKmlText(text);
  }
  return parseGeoJsonText(text);
}
