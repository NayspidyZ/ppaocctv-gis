"use client";

import { useEffect, useRef, useState } from "react";
import {
  Cable,
  Camera,
  CheckSquare,
  ChevronDown,
  Layers,
  Server,
  Square,
} from "lucide-react";

interface LayerMultiSelectProps {
  showCctv: boolean;
  showNode: boolean;
  showRoutes: boolean;
  cctvCount: number;
  nodeCount: number;
  routeCount: number;
  onToggleCctv: () => void;
  onToggleNode: () => void;
  onToggleRoutes: () => void;
  onToggleAll: () => void;
}

export default function LayerMultiSelect({
  showCctv,
  showNode,
  showRoutes,
  cctvCount,
  nodeCount,
  routeCount,
  onToggleCctv,
  onToggleNode,
  onToggleRoutes,
  onToggleAll,
}: LayerMultiSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [open]);

  const allOn = showCctv && showNode && showRoutes;
  const activeLabels: string[] = [];
  if (showCctv) activeLabels.push("CCTV");
  if (showNode) activeLabels.push("Node");
  if (showRoutes) activeLabels.push("แนวสาย");

  const summaryText = allOn
    ? "ชั้นข้อมูล: ทั้งหมด"
    : activeLabels.length === 0
      ? "ชั้นข้อมูล: ปิดทั้งหมด"
      : activeLabels.join(", ");

  return (
    <div ref={containerRef} className="relative flex-1 sm:flex-initial">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full sm:w-auto h-8 px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 hover:border-sky-400 text-[11px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-between gap-2 transition"
      >
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <Layers className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
          <span className="truncate">{summaryText}</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="animate-popup-enter absolute left-0 top-full mt-1.5 w-60 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-1.5 z-40 space-y-0.5">
          {/* Select All */}
          <button
            type="button"
            onClick={onToggleAll}
            className="w-full px-2.5 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 mb-0.5"
          >
            <span className="inline-flex items-center gap-2">
              {allOn ? (
                <CheckSquare className="w-4 h-4 text-sky-600" />
              ) : (
                <Square className="w-4 h-4 text-slate-400" />
              )}
              <span>เลือกทั้งหมด</span>
            </span>
          </button>

          {/* CCTV */}
          <button
            type="button"
            onClick={onToggleCctv}
            className="w-full px-2.5 py-2 rounded-xl hover:bg-lime-50/70 dark:hover:bg-lime-950/30 flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <span className="inline-flex items-center gap-2">
              {showCctv ? (
                <CheckSquare className="w-4 h-4 text-lime-600" />
              ) : (
                <Square className="w-4 h-4 text-slate-400" />
              )}
              <Camera className="w-3.5 h-3.5 text-lime-600" />
              <span>กล้อง CCTV</span>
            </span>
            <span className="text-[11px] font-semibold text-slate-400">
              {cctvCount}
            </span>
          </button>

          {/* Node */}
          <button
            type="button"
            onClick={onToggleNode}
            className="w-full px-2.5 py-2 rounded-xl hover:bg-sky-50/70 dark:hover:bg-sky-950/30 flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <span className="inline-flex items-center gap-2">
              {showNode ? (
                <CheckSquare className="w-4 h-4 text-sky-600" />
              ) : (
                <Square className="w-4 h-4 text-slate-400" />
              )}
              <Server className="w-3.5 h-3.5 text-sky-600" />
              <span>ตู้ Node</span>
            </span>
            <span className="text-[11px] font-semibold text-slate-400">
              {nodeCount}
            </span>
          </button>

          {/* Signal Cable Routes */}
          <button
            type="button"
            onClick={onToggleRoutes}
            className="w-full px-2.5 py-2 rounded-xl hover:bg-orange-50/70 dark:hover:bg-orange-950/30 flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <span className="inline-flex items-center gap-2">
              {showRoutes ? (
                <CheckSquare className="w-4 h-4 text-orange-500" />
              ) : (
                <Square className="w-4 h-4 text-slate-400" />
              )}
              <Cable className="w-3.5 h-3.5 text-orange-500" />
              <span>แนวสายสัญญาณ</span>
            </span>
            <span className="text-[11px] font-semibold text-slate-400">
              {routeCount}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
