"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  Cable,
  CheckSquare,
  Eraser,
  FileUp,
  Pencil,
  Ruler,
  Square,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import MapStyleToggle from "@/components/map/MapStyleToggle";
import {
  APP_CONFIG,
  CABLE_TYPE_OPTIONS,
  calculatePathLengthMeters,
  formatDistance,
  PHASE_OPTIONS,
  ROUTE_COLOR_PRESETS,
} from "@/lib/constants";
import { parseGeoFile, type ParsedRouteCandidate } from "@/lib/geo-import";
import { applyMapBaseLayer, type MapStyleType } from "@/lib/map-layers";
import { confirmDelete, showErrorAlert, showSuccessAlert } from "@/lib/swal";
import type { CableType, CameraItem, LineStyle, RouteItem } from "@/lib/types";

interface RouteFormModalProps {
  open: boolean;
  editingRoute: RouteItem | null;
  referenceCameras: CameraItem[];
  onClose: () => void;
  onSaved: () => void;
}

export default function RouteFormModal({
  open,
  editingRoute,
  referenceCameras,
  onClose,
  onSaved,
}: RouteFormModalProps) {
  const [mode, setMode] = useState<"draw" | "import">("draw");
  const [drawTool, setDrawTool] = useState<"add" | "delete">("add");
  const [name, setName] = useState("");
  const [cableType, setCableType] = useState<CableType>("fiber");
  const [phase, setPhase] = useState("53");
  const [color, setColor] = useState("#f97316");
  const [lineStyle, setLineStyle] = useState<LineStyle>("solid");
  const [details, setDetails] = useState("");
  const [path, setPath] = useState<[number, number][]>([]);

  // Import state
  const [importCandidates, setImportCandidates] = useState<ParsedRouteCandidate[]>([]);
  const [importFileName, setImportFileName] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Interactive Longdo Map refs
  const mapContainerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const vertexMapRef = useRef<Map<any, number>>(new Map());
  const [mapReady, setMapReady] = useState(false);
  const [mapStyle, setMapStyle] = useState<MapStyleType>("normal");
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const drawToolRef = useRef(drawTool);
  drawToolRef.current = drawTool;
  const hasFittedInitialRef = useRef(false);

  // Reset form when opened
  useEffect(() => {
    if (!open) {
      mapRef.current = null;
      vertexMapRef.current.clear();
      setMapReady(false);
      hasFittedInitialRef.current = false;
      return;
    }
    setError(null);
    setDrawTool("add");
    setImportCandidates([]);
    setImportFileName(null);
    hasFittedInitialRef.current = false;

    if (editingRoute) {
      setMode("draw");
      setName(editingRoute.name);
      setCableType(editingRoute.cableType);
      setPhase(editingRoute.phase || "53");
      setColor(editingRoute.color || "#f97316");
      setLineStyle(editingRoute.lineStyle || "solid");
      setDetails(editingRoute.details || "");
      setPath(editingRoute.path || []);
    } else {
      setMode("draw");
      setName("");
      setCableType("fiber");
      setPhase("53");
      setColor("#f97316");
      setLineStyle("solid");
      setDetails("");
      setPath([]);
    }
  }, [open, editingRoute]);

  const mapKey = process.env.NEXT_PUBLIC_LONGDO_MAP_KEY?.trim() || "";

  // Initialize interactive drawing/preview map when modal opens
  useEffect(() => {
    if (!open || !mapKey) return;

    const initMap = () => {
      if (!mapContainerRef.current || !window.longdo || mapRef.current) return;

      const initialLoc =
        editingRoute && editingRoute.path.length > 0
          ? { lon: editingRoute.path[0][1], lat: editingRoute.path[0][0] }
          : APP_CONFIG.defaultCenter;

      const map = new window.longdo.Map({
        placeholder: mapContainerRef.current,
        language: "th",
        location: initialLoc,
        zoom: editingRoute ? 15 : APP_CONFIG.defaultZoom,
      });

      map.Ui.DPad.visible(false);
      map.Ui.Geolocation.visible(false);
      map.Ui.Toolbar.visible(false);
      map.Ui.LayerSelector.visible(false);
      map.Ui.Crosshair.visible(false);

      // Click map to add a point when in "add" tool mode
      map.Event.bind("click", () => {
        if (modeRef.current !== "draw" || drawToolRef.current !== "add") return;
        const loc = map.location(window.longdo.LocationMode.Pointer);
        if (loc && typeof loc.lat === "number" && typeof loc.lon === "number") {
          setPath((prev) => [
            ...prev,
            [Number(loc.lat.toFixed(6)), Number(loc.lon.toFixed(6))],
          ]);
        }
      });

      // Drag any vertex marker to reshape the route
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      map.Event.bind("overlayDrop", (overlay: any) => {
        const idx = vertexMapRef.current.get(overlay);
        if (idx === undefined) return;
        const loc = overlay.location();
        if (loc && typeof loc.lat === "number" && typeof loc.lon === "number") {
          setPath((prev) =>
            prev.map((pt, i) =>
              i === idx
                ? [Number(loc.lat.toFixed(6)), Number(loc.lon.toFixed(6))]
                : pt
            )
          );
        }
      });

      // Click a vertex marker in "delete" mode to remove that point
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      map.Event.bind("overlayClick", (overlay: any) => {
        if (modeRef.current !== "draw" || drawToolRef.current !== "delete") return;
        const idx = vertexMapRef.current.get(overlay);
        if (idx === undefined) return;
        setPath((prev) => prev.filter((_, i) => i !== idx));
      });

      mapRef.current = map;
      setMapReady(true);
    };

    const rafId = requestAnimationFrame(() => {
      if (window.longdo) {
        initMap();
        return;
      }
      const existing = document.querySelector<HTMLScriptElement>(
        'script[data-longdo-map="true"]'
      );
      if (existing) {
        existing.addEventListener("load", initMap);
      }
    });

    return () => cancelAnimationFrame(rafId);
  }, [open, mapKey, editingRoute]);

  // Apply base map style (normal / satellite / dark)
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    applyMapBaseLayer(mapRef.current, mapStyle);
  }, [mapStyle, mapReady]);

  // Fit bounds once when editing an existing route
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || hasFittedInitialRef.current) return;
    if (editingRoute && editingRoute.path.length >= 2) {
      const lats = editingRoute.path.map((p) => p[0]);
      const lngs = editingRoute.path.map((p) => p[1]);
      map.bound({
        minLat: Math.min(...lats) - 0.003,
        maxLat: Math.max(...lats) + 0.003,
        minLon: Math.min(...lngs) - 0.003,
        maxLon: Math.max(...lngs) + 0.003,
      });
      hasFittedInitialRef.current = true;
    }
  }, [mapReady, editingRoute]);

  // Render reference markers + active drawn polyline / draggable vertices / import preview
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !window.longdo) return;

    map.Overlays.clear();
    vertexMapRef.current.clear();

    // Subtle reference dots for existing CCTV & Node locations
    referenceCameras.forEach((cam) => {
      if (!cam.lat && !cam.lng) return;
      const dotColor = cam.type === "cctv" ? "#84cc16" : "#0284c7";
      const marker = new window.longdo.Marker(
        { lon: cam.lng, lat: cam.lat },
        {
          title: `${cam.deviceId} — ${cam.locationName}`,
          icon: {
            html: `<div style="width:9px;height:9px;border-radius:9999px;background:${dotColor};border:2px solid #fff;box-shadow:0 1px 2px rgba(0,0,0,0.3);pointer-events:none;"></div>`,
            offset: { x: 4, y: 4 },
          },
        }
      );
      map.Overlays.add(marker);
    });

    if (mode === "draw") {
      if (path.length >= 2) {
        const polyline = new window.longdo.Polyline(
          path.map(([lat, lng]) => ({ lon: lng, lat })),
          {
            lineWidth: 4,
            lineColor: color,
            lineStyle:
              lineStyle === "dashed"
                ? window.longdo.LineStyle.Dashed
                : window.longdo.LineStyle.Solid,
          }
        );
        map.Overlays.add(polyline);
      }

      // Draggable (or clickable-to-delete) vertex dots
      const isDeleteMode = drawTool === "delete";
      path.forEach(([lat, lng], idx) => {
        const isEnd = idx === 0 || idx === path.length - 1;
        const size = isEnd ? 14 : 11;
        const bg = isDeleteMode ? "#e11d48" : color;
        const vertex = new window.longdo.Marker(
          { lon: lng, lat },
          {
            draggable: !isDeleteMode,
            title: isDeleteMode
              ? `คลิกเพื่อลบจุดที่ ${idx + 1}`
              : `ลากเพื่อย้ายจุดที่ ${idx + 1}`,
            icon: {
              html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};border:2px solid #ffffff;box-shadow:0 0 0 1.5px #0f172a;cursor:${isDeleteMode ? "pointer" : "grab"};"></div>`,
              offset: { x: Math.round(size / 2), y: Math.round(size / 2) },
            },
            weight: window.longdo.OverlayWeight.Top,
          }
        );
        vertexMapRef.current.set(vertex, idx);
        map.Overlays.add(vertex);
      });
    } else {
      // Import preview mode
      const selected = importCandidates.filter((c) => c.selected);
      const allLats: number[] = [];
      const allLngs: number[] = [];

      selected.forEach((cand) => {
        const polyline = new window.longdo.Polyline(
          cand.path.map(([lat, lng]) => {
            allLats.push(lat);
            allLngs.push(lng);
            return { lon: lng, lat };
          }),
          {
            lineWidth: 4,
            lineColor: color,
            lineStyle:
              lineStyle === "dashed"
                ? window.longdo.LineStyle.Dashed
                : window.longdo.LineStyle.Solid,
          }
        );
        map.Overlays.add(polyline);
      });

      if (allLats.length > 0 && allLngs.length > 0) {
        map.bound({
          minLat: Math.min(...allLats) - 0.005,
          maxLat: Math.max(...allLats) + 0.005,
          minLon: Math.min(...allLngs) - 0.005,
          maxLon: Math.max(...allLngs) + 0.005,
        });
      }
    }
  }, [mapReady, mode, drawTool, path, importCandidates, color, lineStyle, referenceCameras]);

  const drawnLength = useMemo(() => calculatePathLengthMeters(path), [path]);
  const selectedImportCount = useMemo(
    () => importCandidates.filter((c) => c.selected).length,
    [importCandidates]
  );

  if (!open) return null;

  const handleCableTypeChange = (nextType: CableType) => {
    setCableType(nextType);
    const meta = CABLE_TYPE_OPTIONS.find((c) => c.value === nextType);
    if (meta) setColor(meta.defaultColor);
  };

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const parsed = await parseGeoFile(file);
      setImportCandidates(parsed);
      setImportFileName(file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ไม่สามารถอ่านไฟล์ได้");
      setImportCandidates([]);
    }
  };

  // Replace current editable path with a KML/KMZ/GeoJSON file when editing a single route
  const handleReplacePathFromFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const parsed = await parseGeoFile(file);
      if (parsed.length > 0) {
        const nextPath = parsed[0].path;
        setPath(nextPath);
        if (mapRef.current && nextPath.length >= 2) {
          const lats = nextPath.map((p) => p[0]);
          const lngs = nextPath.map((p) => p[1]);
          mapRef.current.bound({
            minLat: Math.min(...lats) - 0.003,
            maxLat: Math.max(...lats) + 0.003,
            minLon: Math.min(...lngs) - 0.003,
            maxLon: Math.max(...lngs) + 0.003,
          });
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "ไม่สามารถอ่านไฟล์ได้");
    }
  };

  const toggleCandidate = (tempId: string) => {
    setImportCandidates((prev) =>
      prev.map((c) => (c.tempId === tempId ? { ...c, selected: !c.selected } : c))
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === "draw") {
      if (!name.trim()) {
        setError("กรุณาระบุชื่อแนวสายสัญญาณ");
        return;
      }
      if (path.length < 2) {
        setError("กรุณาคลิกวางจุดบนแผนที่อย่างน้อย 2 จุดเพื่อสร้างเส้นแนวสาย");
        return;
      }
    } else {
      const chosen = importCandidates.filter((c) => c.selected);
      if (chosen.length === 0) {
        setError("กรุณาเลือกไฟล์ KML / KMZ / GeoJSON และเลือกอย่างน้อย 1 แนวสาย");
        return;
      }
    }

    setSaving(true);
    try {
      const body =
        mode === "draw"
          ? {
              id: editingRoute?.id,
              name: name.trim(),
              cableType,
              phase,
              color,
              lineStyle,
              lengthMeters: drawnLength,
              details: details.trim(),
              path,
            }
          : {
              routes: importCandidates
                .filter((c) => c.selected)
                .map((c) => ({
                  name: c.name,
                  cableType,
                  phase,
                  color,
                  lineStyle,
                  lengthMeters: c.lengthMeters,
                  details: c.details || details.trim(),
                  path: c.path,
                })),
            };

      const res = await fetch("/api/v1/routes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const json = (await res.json()) as {
        success: boolean;
        error?: { message?: string };
      };

      if (!res.ok || !json.success) {
        setError(json.error?.message || "บันทึกแนวสายไม่สำเร็จ");
        setSaving(false);
        return;
      }

      onSaved();
      onClose();
    } catch {
      setError("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRoute = async () => {
    if (!editingRoute) return;
    const confirmed = await confirmDelete(
      "ยืนยันการลบแนวสายสัญญาณ?",
      `ต้องการลบ "${editingRoute.name}" ออกจากระบบใช่หรือไม่?`
    );
    if (!confirmed) return;

    setSaving(true);
    try {
      const res = await fetch(
        `/api/v1/routes/${encodeURIComponent(editingRoute.id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        onSaved();
        onClose();
        await showSuccessAlert("ลบแนวสายสัญญาณสำเร็จ");
      } else {
        await showErrorAlert("ลบแนวสายไม่สำเร็จ", "กรุณาลองใหม่อีกครั้ง");
      }
    } catch {
      await showErrorAlert("การเชื่อมต่อขัดข้อง", "ไม่สามารถติดต่อเซิร์ฟเวอร์ได้");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 p-0 sm:p-4">
      <div className="w-full sm:max-w-3xl max-h-[94vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-100 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 flex items-center justify-center">
              <Cable className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingRoute ? "แก้ไขแนวสายสัญญาณ" : "เพิ่มชั้นข้อมูลแนวสายสัญญาณ"}
              </h2>
              <p className="text-xs text-slate-400">
                {editingRoute
                  ? "ลากจุดหักมุมเพื่อดัดเส้น, ลบจุด, เพิ่มจุด หรืออัปโหลดไฟล์ KML / KMZ ทับได้"
                  : "รองรับทั้งการวาดบนแผนที่โดยตรง และนำเข้าไฟล์ KML / KMZ / GeoJSON"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs (hide when editing an existing single route) */}
        {!editingRoute && (
          <div className="px-5 pt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setMode("draw")}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition ${
                mode === "draw"
                  ? "bg-sky-600 border-sky-600 text-white shadow-xs"
                  : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              }`}
            >
              <Pencil className="w-3.5 h-3.5" />
              วาดบนแผนที่โดยตรง
            </button>
            <button
              type="button"
              onClick={() => setMode("import")}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition ${
                mode === "import"
                  ? "bg-sky-600 border-sky-600 text-white shadow-xs"
                  : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              }`}
            >
              <FileUp className="w-3.5 h-3.5" />
              นำเข้าไฟล์ KML / KMZ / GeoJSON
            </button>
          </div>
        )}

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {error && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* Interactive Map Canvas (Draw/Edit or Import Preview) */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {mode === "draw" ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDrawTool("add")}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border transition ${
                      drawTool === "add"
                        ? "bg-sky-600 border-sky-600 text-white"
                        : "bg-slate-100 dark:bg-slate-800 border-transparent text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    <Pencil className="w-3 h-3" />
                    เพิ่ม / ลากจุด
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawTool("delete")}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border transition ${
                      drawTool === "delete"
                        ? "bg-rose-600 border-rose-600 text-white"
                        : "bg-slate-100 dark:bg-slate-800 border-transparent text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    <Eraser className="w-3 h-3" />
                    คลิกลบจุด
                  </button>
                  {editingRoute && (
                    <label className="px-2.5 py-1 rounded-lg bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800 text-orange-600 dark:text-orange-400 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-orange-100 transition">
                      <FileUp className="w-3 h-3" />
                      <span>ทับด้วย KML/KMZ</span>
                      <input
                        type="file"
                        accept=".kml,.kmz,.geojson,.json"
                        className="hidden"
                        onChange={(e) => handleReplacePathFromFile(e.target.files?.[0])}
                      />
                    </label>
                  )}
                </div>
              ) : (
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  พรีวิวเส้นแนวสายจากไฟล์ที่นำเข้า
                </span>
              )}

              {mode === "draw" && (
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    <Ruler className="w-3.5 h-3.5 text-sky-500" />
                    {formatDistance(drawnLength)} ({path.length} จุด)
                  </span>
                  <button
                    type="button"
                    disabled={path.length === 0}
                    onClick={() => setPath((prev) => prev.slice(0, -1))}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 disabled:opacity-40 text-[11px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    ย้อนกลับ
                  </button>
                  <button
                    type="button"
                    disabled={path.length === 0}
                    onClick={() => setPath([])}
                    className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 disabled:opacity-40 text-[11px] font-semibold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    ล้าง
                  </button>
                </div>
              )}
            </div>

            <div className="relative h-60 sm:h-72 w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
              <div ref={mapContainerRef} className="w-full h-full" />
              <div className="absolute top-2 right-2 z-10">
                <MapStyleToggle value={mapStyle} onChange={setMapStyle} compact />
              </div>
            </div>

            {mode === "draw" && (
              <p className="text-[11px] text-slate-400">
                {drawTool === "add"
                  ? "โหมดเพิ่ม/ลากจุด: ลากจุดวงกลมเพื่อดัดแนวเส้น หรือคลิกพื้นที่ว่างบนแผนที่เพื่อเพิ่มจุดต่อท้าย"
                  : "โหมดลบจุด: คลิกที่จุดวงกลมสีแดงบนเส้นเพื่อลบจุดนั้นออก"}
              </p>
            )}
          </div>

          {/* Import File Picker + Candidate List */}
          {mode === "import" && (
            <div className="space-y-3">
              <label className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl border-2 border-dashed border-sky-300 dark:border-sky-800 bg-sky-50/50 dark:bg-sky-950/20 text-xs font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-50 cursor-pointer transition">
                <FileUp className="w-4 h-4" />
                <span>
                  {importFileName
                    ? `ไฟล์ที่เลือก: ${importFileName} (คลิกเพื่อเปลี่ยน)`
                    : "เลือกไฟล์ .kml, .kmz หรือ .geojson / .json"}
                </span>
                <input
                  type="file"
                  accept=".kml,.kmz,.geojson,.json,application/vnd.google-earth.kml+xml,application/vnd.google-earth.kmz,application/geo+json,application/json"
                  className="hidden"
                  onChange={(e) => handleFileUpload(e.target.files?.[0])}
                />
              </label>

              {importCandidates.length > 0 && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-semibold">
                    <span>
                      พบ {importCandidates.length} แนวสาย (เลือกนำเข้า {selectedImportCount} เส้น)
                    </span>
                  </div>
                  <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {importCandidates.map((cand) => (
                      <button
                        key={cand.tempId}
                        type="button"
                        onClick={() => toggleCandidate(cand.tempId)}
                        className="w-full px-3.5 py-2 text-left flex items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-xs"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {cand.selected ? (
                            <CheckSquare className="w-4 h-4 text-sky-600 shrink-0" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span className="truncate font-medium text-slate-800 dark:text-slate-100">
                            {cand.name}
                          </span>
                        </span>
                        <span className="text-[11px] text-slate-400 shrink-0">
                          {formatDistance(cand.lengthMeters)} ({cand.path.length} จุด)
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Metadata Fields */}
          {mode === "draw" && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                ชื่อแนวสายสัญญาณ <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="เช่น สาย Fiber หลัก ท่าเรือฉลอง - ห้าแยก"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:ring-2 focus:ring-sky-500/40"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Cable Type */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                ประเภทสายสัญญาณ
              </label>
              <select
                value={cableType}
                onChange={(e) => handleCableTypeChange(e.target.value as CableType)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold outline-none"
              >
                {CABLE_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Phase */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                เฟสโครงการ
              </label>
              <select
                value={phase}
                onChange={(e) => setPhase(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold outline-none"
              >
                {PHASE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Color & Line Style */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                สีของเส้น
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                {ROUTE_COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setColor(preset)}
                    style={{ backgroundColor: preset }}
                    className={`w-7 h-7 rounded-full transition ${
                      color === preset
                        ? "ring-2 ring-offset-2 ring-slate-900 dark:ring-white scale-110"
                        : "opacity-80 hover:opacity-100"
                    }`}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                รูปแบบเส้น
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setLineStyle("solid")}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition ${
                    lineStyle === "solid"
                      ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white"
                      : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  ─── เส้นทึบ
                </button>
                <button
                  type="button"
                  onClick={() => setLineStyle("dashed")}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition ${
                    lineStyle === "dashed"
                      ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white"
                      : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  - - - เส้นประ
                </button>
              </div>
            </div>
          </div>

          {/* Details */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              รายละเอียดเพิ่มเติม
            </label>
            <textarea
              rows={2}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="เช่น สาย Fiber 12 Core พาดเสาไฟฟ้าฝั่งถนนหลัก"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs outline-none resize-none"
            />
          </div>

          <div className="pt-1 flex gap-2">
            {editingRoute && (
              <button
                type="button"
                disabled={saving}
                onClick={handleDeleteRoute}
                className="py-2.5 px-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/60 disabled:opacity-60 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
              >
                <Trash2 className="w-4 h-4" />
                ลบ
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-[2] py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs font-semibold shadow-lg shadow-sky-600/20"
            >
              {saving
                ? "กำลังบันทึก..."
                : mode === "import"
                  ? `นำเข้า ${selectedImportCount} แนวสายสัญญาณ`
                  : editingRoute
                    ? "อัปเดตแนวสายสัญญาณ"
                    : "บันทึกแนวสายสัญญาณ"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
