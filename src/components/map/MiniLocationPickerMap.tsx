"use client";

import { useEffect, useRef, useState } from "react";
import MapStyleToggle from "@/components/map/MapStyleToggle";
import { APP_CONFIG } from "@/lib/constants";
import { applyMapBaseLayer, type MapStyleType } from "@/lib/map-layers";
import type { DeviceType } from "@/lib/types";

interface MiniLocationPickerMapProps {
  lat: number | null;
  lng: number | null;
  deviceType: DeviceType;
  onChangeCoords: (lat: number, lng: number) => void;
  heightClass?: string;
  focusSignal?: number;
  showHint?: boolean;
}

function createPickerPinSvg(type: DeviceType): string {
  const color = type === "cctv" ? "#84cc16" : "#0284c7";
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="34" height="44" viewBox="0 0 34 44">
      <path d="M17 2C9.8 2 4 7.8 4 15c0 9.5 13 25 13 25s13-15.5 13-25C30 7.8 24.2 2 17 2z" fill="${color}" stroke="#0f172a" stroke-width="2"/>
      <circle cx="17" cy="15" r="5" fill="#ffffff"/>
    </svg>
  `.trim();
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export default function MiniLocationPickerMap({
  lat,
  lng,
  deviceType,
  onChangeCoords,
  heightClass = "h-60 sm:h-72",
  focusSignal = 0,
  showHint = true,
}: MiniLocationPickerMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const markerRef = useRef<any>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapStyle, setMapStyle] = useState<MapStyleType>("normal");

  const onChangeRef = useRef(onChangeCoords);
  onChangeRef.current = onChangeCoords;
  const lastEmittedRef = useRef<{ lat: number; lng: number } | null>(null);
  const isDraggingMapRef = useRef(false);

  const hasCoords =
    lat !== null &&
    lng !== null &&
    !Number.isNaN(lat) &&
    !Number.isNaN(lng) &&
    (lat !== 0 || lng !== 0);

  const mapKey = process.env.NEXT_PUBLIC_LONGDO_MAP_KEY?.trim() || "";

  useEffect(() => {
    if (!mapKey) return;

    const initMap = () => {
      if (!containerRef.current || !window.longdo || mapRef.current) return;

      const initialLocation = hasCoords
        ? { lon: lng as number, lat: lat as number }
        : APP_CONFIG.defaultCenter;

      const map = new window.longdo.Map({
        placeholder: containerRef.current,
        language: "th",
        location: initialLocation,
        zoom: hasCoords ? 17 : APP_CONFIG.defaultZoom,
      });

      map.Ui.DPad.visible(false);
      map.Ui.Geolocation.visible(false);
      map.Ui.Toolbar.visible(false);
      map.Ui.LayerSelector.visible(false);
      map.Ui.Crosshair.visible(false);

      const marker = new window.longdo.Marker(initialLocation, {
        draggable: true,
        icon: {
          url: createPickerPinSvg(deviceType),
          offset: { x: 17, y: 42 },
        },
      });
      markerRef.current = marker;
      map.Overlays.add(marker);

      // Track map pan/drag so releasing a pan does not accidentally fire a click
      map.Event.bind("drag", () => {
        isDraggingMapRef.current = true;
      });
      map.Event.bind("drop", () => {
        setTimeout(() => {
          isDraggingMapRef.current = false;
        }, 150);
      });

      // Update coordinates when marker is dragged
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      map.Event.bind("overlayDrop", (overlay: any) => {
        if (overlay === markerRef.current) {
          const loc = overlay.location();
          if (loc) {
            const nextLat = Number(loc.lat.toFixed(6));
            const nextLng = Number(loc.lon.toFixed(6));
            lastEmittedRef.current = { lat: nextLat, lng: nextLng };
            onChangeRef.current(nextLat, nextLng);
          }
        }
      });

      // Allow clicking/tapping anywhere on the mini map to move the pin (without snapping/locking pan)
      map.Event.bind("click", () => {
        if (isDraggingMapRef.current) return;
        const loc = map.location(window.longdo.LocationMode.Pointer);
        if (loc && markerRef.current) {
          const nextLat = Number(loc.lat.toFixed(6));
          const nextLng = Number(loc.lon.toFixed(6));
          lastEmittedRef.current = { lat: nextLat, lng: nextLng };
          markerRef.current.move({ lon: nextLng, lat: nextLat }, false);
          onChangeRef.current(nextLat, nextLng);
        }
      });

      mapRef.current = map;
      setMapReady(true);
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
    document.head.appendChild(script);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapKey]);

  // Sync pin position & icon when gps input or deviceType changes externally
  const prevTypeRef = useRef<DeviceType>(deviceType);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!mapReady || !map || !marker || !window.longdo) return;

    const target = hasCoords
      ? { lon: lng as number, lat: lat as number }
      : marker.location();

    // Longdo Marker has no .icon() setter; recreate marker if deviceType changed
    if (prevTypeRef.current !== deviceType) {
      prevTypeRef.current = deviceType;
      map.Overlays.remove(marker);
      const nextMarker = new window.longdo.Marker(target, {
        draggable: true,
        icon: {
          url: createPickerPinSvg(deviceType),
          offset: { x: 17, y: 42 },
        },
      });
      markerRef.current = nextMarker;
      map.Overlays.add(nextMarker);
    } else if (hasCoords) {
      // Skip recentering if this coordinate update came from clicking/dragging inside this map
      const last = lastEmittedRef.current;
      const isInternalChange =
        last !== null &&
        Math.abs(last.lat - (lat as number)) < 0.000005 &&
        Math.abs(last.lng - (lng as number)) < 0.000005;

      if (isInternalChange) return;

      const current = marker.location();
      const moved =
        !current ||
        Math.abs(current.lat - target.lat) > 0.00001 ||
        Math.abs(current.lon - target.lon) > 0.00001;

      if (moved) {
        marker.move(target, false);
        map.location(target, true);
        if (map.zoom() < 16) {
          map.zoom(17, true);
        }
      }
    }
  }, [lat, lng, hasCoords, deviceType, mapReady]);

  // Apply base map style (normal / satellite / dark)
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    applyMapBaseLayer(mapRef.current, mapStyle);
  }, [mapStyle, mapReady]);

  // Explicit recenter trigger from parent toolbar ("ไปที่หมุด")
  useEffect(() => {
    if (!mapReady || !mapRef.current || !focusSignal || !hasCoords) return;
    mapRef.current.location({ lon: lng as number, lat: lat as number }, true);
    if (mapRef.current.zoom() < 16) {
      mapRef.current.zoom(17, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusSignal]);

  if (!mapKey) return null;

  return (
    <div className="space-y-1.5">
      <div
        className={`relative ${heightClass} w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800`}
      >
        <div ref={containerRef} className="w-full h-full" />
        <div className="absolute top-2 left-2 z-10">
          <MapStyleToggle value={mapStyle} onChange={setMapStyle} compact />
        </div>
      </div>
      {showHint && (
        <p className="text-[11px] text-slate-400">
          ลากหมุดหรือคลิก/แตะบนแผนที่เพื่อปรับตำแหน่งพิกัด GPS ได้ทันที
        </p>
      )}
    </div>
  );
}
