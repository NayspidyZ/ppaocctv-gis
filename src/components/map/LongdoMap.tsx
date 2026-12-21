"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LocateFixed, Maximize2, Minus, Plus } from "lucide-react";
import CameraDetailPanel from "@/components/camera/CameraDetailPanel";
import RouteDetailPanel from "@/components/route/RouteDetailPanel";
import { APP_CONFIG } from "@/lib/constants";
import type { CameraItem, RouteItem } from "@/lib/types";

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    longdo?: any;
  }
}

interface LongdoMapProps {
  items: CameraItem[];
  routes: RouteItem[];
  showRoutes: boolean;
  selectedCamera: CameraItem | null;
  selectedRoute: RouteItem | null;
  onSelectCamera: (camera: CameraItem | null) => void;
  onSelectRoute: (route: RouteItem | null) => void;
  onEditCamera: (camera: CameraItem) => void;
  onEditRoute: (route: RouteItem) => void;
  onDeletedCamera: () => void;
  onDeletedRoute: () => void;
  focusTarget?: { lat: number; lng: number } | null;
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return null;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
  return [r, g, b];
}

function getRouteStrokeColor(hex: string, isSelected: boolean, hasAnySelected: boolean): string {
  const base = hex || "#f97316";
  const rgb = parseHexRgb(base);
  if (!rgb) return base;

  const [r, g, b] = rgb;
  if (isSelected) {
    // Darken by ~45% so the clicked route stands out clearly
    const dr = Math.round(r * 0.52);
    const dg = Math.round(g * 0.52);
    const db = Math.round(b * 0.52);
    return `rgba(${dr}, ${dg}, ${db}, 1)`;
  }
  if (hasAnySelected) {
    // Slightly dim non-selected routes while one route is focused
    return `rgba(${r}, ${g}, ${b}, 0.45)`;
  }
  return `rgba(${r}, ${g}, ${b}, 0.92)`;
}

function createPinSvg(type: "cctv" | "node", isSelected: boolean): string {
  const pinColor = type === "cctv" ? "#84cc16" : "#0284c7";
  const innerColor = type === "cctv" ? "#3f6212" : "#0284c7";
  const strokeRing = isSelected ? "#0f172a" : "#ffffff";
  const innerPath =
    type === "cctv"
      ? '<path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z" />'
      : '<path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 14H4V6h16v12zM6 10h2v2H6zm0 4h8v2H6zm10 0h2v2h-2zm-6-4h8v2h-8z" />';

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="38" height="48" viewBox="0 0 38 48">
      <defs>
        <filter id="pinShadow" x="-20%" y="-10%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="2" flood-color="#0f172a" flood-opacity="0.28"/>
        </filter>
      </defs>
      <path d="M19 2C10.7 2 4 8.7 4 17c0 10.5 15 27 15 27s15-16.5 15-27C34 8.7 27.3 2 19 2z" fill="${pinColor}" stroke="${strokeRing}" stroke-width="${isSelected ? "2.5" : "2"}" filter="url(#pinShadow)"/>
      <circle cx="19" cy="17" r="9" fill="#ffffff"/>
      <g transform="translate(11.5, 9.5) scale(0.625)" fill="${innerColor}">
        ${innerPath}
      </g>
    </svg>
  `.trim();

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export default function LongdoMap({
  items,
  routes,
  showRoutes,
  selectedCamera,
  selectedRoute,
  onSelectCamera,
  onSelectRoute,
  onEditCamera,
  onEditRoute,
  onDeletedCamera,
  onDeletedRoute,
  focusTarget,
}: LongdoMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const markerMapRef = useRef<Map<any, CameraItem>>(new Map());
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const routeMapRef = useRef<Map<any, RouteItem>>(new Map());
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const popupRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const userMarkerRef = useRef<any>(null);

  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [popupEl, setPopupEl] = useState<HTMLElement | null>(null);
  const [routeClickPos, setRouteClickPos] = useState<{ lon: number; lat: number } | null>(null);

  const onSelectCameraRef = useRef(onSelectCamera);
  onSelectCameraRef.current = onSelectCamera;
  const onSelectRouteRef = useRef(onSelectRoute);
  onSelectRouteRef.current = onSelectRoute;

  const mapKey = process.env.NEXT_PUBLIC_LONGDO_MAP_KEY?.trim() || "";
  const selectedId = selectedCamera?.id ?? null;
  const selectedRouteId = selectedRoute?.id ?? null;

  useEffect(() => {
    if (!mapKey) {
      setMapError("ยังไม่ได้ตั้งค่า NEXT_PUBLIC_LONGDO_MAP_KEY ใน .env.local");
      return;
    }

    const initMap = () => {
      if (!containerRef.current || !window.longdo || mapRef.current) return;

      try {
        const map = new window.longdo.Map({
          placeholder: containerRef.current,
          language: "th",
          location: APP_CONFIG.defaultCenter,
          zoom: APP_CONFIG.defaultZoom,
        });

        map.Ui.DPad.visible(false);
        map.Ui.Zoombar.visible(false);
        map.Ui.Geolocation.visible(false);
        map.Ui.Toolbar.visible(false);
        map.Ui.LayerSelector.visible(false);
        map.Ui.Crosshair.visible(false);

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        map.Event.bind("overlayClick", (overlay: any) => {
          const camera = markerMapRef.current.get(overlay);
          if (camera) {
            setRouteClickPos(null);
            onSelectRouteRef.current(null);
            onSelectCameraRef.current(camera);
            return;
          }
          const route = routeMapRef.current.get(overlay);
          if (route) {
            const clickLoc = map.location(window.longdo.LocationMode.Pointer);
            if (clickLoc && typeof clickLoc.lat === "number" && typeof clickLoc.lon === "number") {
              setRouteClickPos({ lon: clickLoc.lon, lat: clickLoc.lat });
            } else {
              setRouteClickPos(null);
            }
            onSelectCameraRef.current(null);
            onSelectRouteRef.current(route);
          }
        });

        mapRef.current = map;
        setMapReady(true);
      } catch (err) {
        setMapError(err instanceof Error ? err.message : "ไม่สามารถโหลด Longdo Map ได้");
      }
    };

    if (window.longdo) {
      initMap();
      return;
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[data-longdo-map="true"]'
    );
    if (existingScript) {
      existingScript.addEventListener("load", initMap);
      return () => existingScript.removeEventListener("load", initMap);
    }

    const script = document.createElement("script");
    script.src = `https://api.longdo.com/map/?key=${encodeURIComponent(mapKey)}`;
    script.async = true;
    script.dataset.longdoMap = "true";
    script.onload = initMap;
    script.onerror = () => setMapError("ไม่สามารถโหลด Longdo Map API ได้");
    document.head.appendChild(script);
  }, [mapKey]);

  // Render routes & markers without clearing active popup or user marker
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !window.longdo) return;

    // Remove only previous markers & polylines so popup DOM stays intact
    markerMapRef.current.forEach((_val, overlay) => {
      map.Overlays.remove(overlay);
    });
    routeMapRef.current.forEach((_val, overlay) => {
      map.Overlays.remove(overlay);
    });
    markerMapRef.current.clear();
    routeMapRef.current.clear();

    // 1. Signal Cable Routes Layer (under markers)
    if (showRoutes) {
      const hasAnySelected = Boolean(selectedRouteId);
      routes.forEach((route) => {
        if (!route.path || route.path.length < 2) return;
        const isSelected = route.id === selectedRouteId;
        const polyline = new window.longdo.Polyline(
          route.path.map(([lat, lng]) => ({ lon: lng, lat })),
          {
            title: route.name,
            lineWidth: isSelected ? 8 : 5,
            lineColor: getRouteStrokeColor(route.color || "#f97316", isSelected, hasAnySelected),
            lineStyle:
              route.lineStyle === "dashed"
                ? window.longdo.LineStyle.Dashed
                : window.longdo.LineStyle.Solid,
            weight: isSelected ? window.longdo.OverlayWeight.Top : 0,
            pointer: true,
          }
        );
        routeMapRef.current.set(polyline, route);
        map.Overlays.add(polyline);
      });
    }

    // 2. Camera & Node markers
    items.forEach((item) => {
      if (!item.lat && !item.lng) return;
      const isSelected = item.id === selectedId;
      const marker = new window.longdo.Marker(
        { lon: item.lng, lat: item.lat },
        {
          title: `${item.deviceId} — ${item.locationName}`,
          icon: {
            url: createPinSvg(item.type, isSelected),
            offset: { x: 19, y: 46 },
          },
          weight: isSelected ? window.longdo.OverlayWeight.Top : 0,
        }
      );
      markerMapRef.current.set(marker, item);
      map.Overlays.add(marker);
    });
  }, [items, routes, showRoutes, selectedId, selectedRouteId, mapReady]);

  // Anchor Longdo Popup near clicked pin OR exact clicked point on route
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !window.longdo) return;

    if (popupRef.current) {
      map.Overlays.remove(popupRef.current);
      popupRef.current = null;
    }
    setPopupEl(null);

    let anchor: { lon: number; lat: number } | null = null;
    if (selectedCamera) {
      anchor = { lon: selectedCamera.lng, lat: selectedCamera.lat };
    } else if (selectedRoute && selectedRoute.path.length > 0) {
      if (routeClickPos) {
        anchor = routeClickPos;
      } else {
        const mid = selectedRoute.path[Math.floor(selectedRoute.path.length / 2)];
        anchor = { lon: mid[1], lat: mid[0] };
      }
    }

    if (!anchor) return;

    const portalId = `longdo-react-popup-${Date.now()}`;
    const popup = new window.longdo.Popup(anchor, {
      html: `<div id="${portalId}"></div>`,
      closable: false,
    });

    popupRef.current = popup;
    map.Overlays.add(popup);

    let attempts = 0;
    let rafId = 0;
    const findPortalTarget = () => {
      const el = document.getElementById(portalId);
      if (el) {
        setPopupEl(el);
      } else if (attempts < 30) {
        attempts++;
        rafId = requestAnimationFrame(findPortalTarget);
      }
    };
    rafId = requestAnimationFrame(findPortalTarget);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [selectedCamera, selectedRoute, routeClickPos, mapReady]);

  // Pan to focus target when triggered
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !focusTarget) return;
    map.location({ lon: focusTarget.lng, lat: focusTarget.lat }, true);
    if (map.zoom() < 15) {
      map.zoom(16, true);
    }
  }, [focusTarget, mapReady]);

  const handleZoomIn = () => {
    if (mapRef.current) mapRef.current.zoom(mapRef.current.zoom() + 1, true);
  };

  const handleZoomOut = () => {
    if (mapRef.current) mapRef.current.zoom(mapRef.current.zoom() - 1, true);
  };

  const handleFitAll = () => {
    const map = mapRef.current;
    if (!map) return;

    const lats: number[] = [];
    const lngs: number[] = [];

    items.forEach((i) => {
      if (i.lat !== 0 || i.lng !== 0) {
        lats.push(i.lat);
        lngs.push(i.lng);
      }
    });

    if (showRoutes) {
      routes.forEach((r) => {
        r.path.forEach(([lat, lng]) => {
          lats.push(lat);
          lngs.push(lng);
        });
      });
    }

    if (lats.length === 0) return;

    map.bound({
      minLat: Math.min(...lats) - 0.01,
      maxLat: Math.max(...lats) + 0.01,
      minLon: Math.min(...lngs) - 0.01,
      maxLon: Math.max(...lngs) + 0.01,
    });
  };

  const handleMyLocation = () => {
    if (!navigator.geolocation || !mapRef.current || !window.longdo) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        if (userMarkerRef.current) {
          mapRef.current.Overlays.remove(userMarkerRef.current);
        }
        const marker = new window.longdo.Marker(
          { lon: longitude, lat: latitude },
          {
            title: "ตำแหน่งของคุณ",
            icon: {
              html: '<div style="width:16px;height:16px;border-radius:9999px;background:#0284c7;border:3px solid #fff;box-shadow:0 0 0 4px rgba(2,132,199,0.25);"></div>',
              offset: { x: 8, y: 8 },
            },
          }
        );
        userMarkerRef.current = marker;
        mapRef.current.Overlays.add(marker);
        mapRef.current.location({ lon: longitude, lat: latitude }, true);
        mapRef.current.zoom(16, true);
      },
      () => {
        // Ignore geolocation errors
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="relative w-full h-full bg-slate-200 dark:bg-slate-900">
      <div ref={containerRef} className="w-full h-full" />

      {selectedCamera &&
        popupEl &&
        createPortal(
          <CameraDetailPanel
            camera={selectedCamera}
            onClose={() => onSelectCamera(null)}
            onEdit={onEditCamera}
            onDeleted={onDeletedCamera}
          />,
          popupEl
        )}

      {!selectedCamera &&
        selectedRoute &&
        popupEl &&
        createPortal(
          <RouteDetailPanel
            route={selectedRoute}
            onClose={() => onSelectRoute(null)}
            onEdit={onEditRoute}
            onDeleted={onDeletedRoute}
          />,
          popupEl
        )}

      {mapError && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-100/90 dark:bg-slate-900/90 p-6 z-20">
          <div className="max-w-sm rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-lg border border-slate-200 dark:border-slate-700 text-center">
            <p className="text-sm font-semibold text-rose-600 dark:text-rose-400">
              ไม่สามารถแสดงแผนที่ได้
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{mapError}</p>
          </div>
        </div>
      )}

      {/* Floating Map Controls */}
      <div className="absolute right-3 md:right-4 top-20 md:top-24 flex flex-col gap-2 z-10">
        <button
          onClick={handleZoomIn}
          title="ขยายแผนที่"
          className="w-10 h-10 rounded-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 shadow-md flex items-center justify-center text-slate-700 dark:text-slate-200 hover:text-sky-600 active:scale-95 transition"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          onClick={handleZoomOut}
          title="ย่อแผนที่"
          className="w-10 h-10 rounded-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 shadow-md flex items-center justify-center text-slate-700 dark:text-slate-200 hover:text-sky-600 active:scale-95 transition"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          onClick={handleFitAll}
          title="ดูข้อมูลทั้งหมด"
          className="w-10 h-10 rounded-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 shadow-md flex items-center justify-center text-sky-600 dark:text-sky-400 hover:bg-white active:scale-95 transition"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
        <button
          onClick={handleMyLocation}
          title="ตำแหน่งของฉัน"
          className="w-10 h-10 rounded-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 shadow-md flex items-center justify-center text-emerald-600 dark:text-emerald-400 hover:bg-white active:scale-95 transition"
        >
          <LocateFixed className="w-4 h-4" />
        </button>
      </div>

      {/* Minimalist Glass Legend */}
      <div className="hidden sm:flex absolute left-4 bottom-4 items-center gap-4 px-3.5 py-2 rounded-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 shadow-md z-10 text-xs font-medium">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-lime-500 ring-2 ring-lime-200 dark:ring-lime-900" />
          <span className="text-slate-700 dark:text-slate-200">กล้อง CCTV</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-sky-600 ring-2 ring-sky-200 dark:ring-sky-900" />
          <span className="text-slate-700 dark:text-slate-200">ตู้ Node</span>
        </div>
        {showRoutes && (
          <div className="flex items-center gap-2">
            <span className="w-5 h-1 rounded-full bg-orange-500" />
            <span className="text-slate-700 dark:text-slate-200">แนวสายสัญญาณ</span>
          </div>
        )}
      </div>
    </div>
  );
}
