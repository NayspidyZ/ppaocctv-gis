"use client";

import { Map as MapIcon, Moon, Satellite } from "lucide-react";
import type { MapStyleType } from "@/lib/map-layers";

interface MapStyleToggleProps {
  value: MapStyleType;
  onChange: (style: MapStyleType) => void;
  compact?: boolean;
}

export default function MapStyleToggle({
  value,
  onChange,
  compact = false,
}: MapStyleToggleProps) {
  const btnBase = compact
    ? "px-2 py-1 text-[10px] gap-1"
    : "px-2.5 py-1.5 text-[11px] gap-1.5";

  return (
    <div
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="inline-flex items-center p-0.5 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-700/90 shadow-md"
    >
      <button
        type="button"
        onClick={() => onChange("normal")}
        title="แผนที่ถนนปกติ"
        className={`${btnBase} rounded-lg font-semibold inline-flex items-center transition ${
          value === "normal"
            ? "bg-sky-600 text-white shadow-xs"
            : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        }`}
      >
        <MapIcon className="w-3.5 h-3.5 shrink-0" />
        <span>แผนที่</span>
      </button>

      <button
        type="button"
        onClick={() => onChange("satellite")}
        title="ภาพถ่ายดาวเทียม"
        className={`${btnBase} rounded-lg font-semibold inline-flex items-center transition ${
          value === "satellite"
            ? "bg-emerald-600 text-white shadow-xs"
            : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        }`}
      >
        <Satellite className="w-3.5 h-3.5 shrink-0" />
        <span>ดาวเทียม</span>
      </button>

      <button
        type="button"
        onClick={() => onChange("dark")}
        title="แผนที่โหมดมืด"
        className={`${btnBase} rounded-lg font-semibold inline-flex items-center transition ${
          value === "dark"
            ? "bg-slate-800 dark:bg-slate-700 text-white shadow-xs"
            : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        }`}
      >
        <Moon className="w-3.5 h-3.5 shrink-0" />
        {!compact && <span>โหมดมืด</span>}
      </button>
    </div>
  );
}
