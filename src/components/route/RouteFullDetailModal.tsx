"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import {
  Cable,
  Check,
  Clock,
  Copy,
  Edit3,
  MapPin,
  Navigation,
  Ruler,
  User,
  X,
} from "lucide-react";
import { formatDistance, getCableTypeLabel, getPhaseLabel } from "@/lib/constants";
import type { RouteItem } from "@/lib/types";

interface RouteFullDetailModalProps {
  route: RouteItem | null;
  onClose: () => void;
  onEdit: (route: RouteItem) => void;
  onViewOnMap?: (route: RouteItem) => void;
}

export default function RouteFullDetailModal({
  route,
  onClose,
  onEdit,
  onViewOnMap,
}: RouteFullDetailModalProps) {
  const [copied, setCopied] = useState(false);

  if (!route || typeof document === "undefined") return null;

  const startPt = route.path[0] || [0, 0];
  const endPt = route.path[route.path.length - 1] || startPt;
  const startGpsText = `${startPt[0]}, ${startPt[1]}`;
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${startPt[0]},${startPt[1]}`;

  const handleCopyStartGps = async () => {
    try {
      await navigator.clipboard.writeText(startGpsText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  return createPortal(
    <div
      onMouseDown={(e) => e.stopPropagation()}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ borderColor: route.color || "#f97316" }}
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-3xl overflow-hidden bg-white dark:bg-slate-900 border-2 shadow-2xl text-slate-900 dark:text-slate-100"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              style={{ backgroundColor: route.color || "#f97316" }}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white shadow-xs"
            >
              <Cable className="w-3 h-3" />
              {getCableTypeLabel(route.cableType)}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700">
              {getPhaseLabel(route.phase)}
            </span>
            <span className="text-xs font-mono text-slate-400">{route.id}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div>
            <div className="text-xs font-semibold text-slate-400">ชื่อแนวสายสัญญาณ</div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
              {route.name}
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-slate-100 dark:bg-slate-800 p-3 border border-slate-200 dark:border-slate-700">
              <div className="text-[11px] text-slate-400 flex items-center gap-1">
                <Ruler className="w-3.5 h-3.5 text-orange-500" />
                ความยาวรวม
              </div>
              <div className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                {formatDistance(route.lengthMeters)}
              </div>
            </div>
            <div className="rounded-2xl bg-slate-100 dark:bg-slate-800 p-3 border border-slate-200 dark:border-slate-700">
              <div className="text-[11px] text-slate-400">รูปแบบเส้น / จำนวนจุด</div>
              <div className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                {route.lineStyle === "dashed" ? "เส้นประ" : "เส้นทึบ"} · {route.path.length} จุด
              </div>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-400">รายละเอียดเพิ่มเติม</div>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
              {route.details || "-"}
            </p>
          </div>

          <div className="rounded-2xl bg-slate-100 dark:bg-slate-800 p-3.5 space-y-2.5 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs text-slate-700 dark:text-slate-200 min-w-0">
                <div className="text-[10px] text-slate-400 mb-0.5">พิกัดจุดเริ่มต้น</div>
                <div className="flex items-center gap-1.5 font-mono">
                  <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span className="truncate">{startGpsText}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyStartGps}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-xs font-semibold text-slate-600 dark:text-slate-200 shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="text-emerald-600 dark:text-emerald-400">คัดลอกแล้ว</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>คัดลอก</span>
                  </>
                )}
              </button>
            </div>

            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
              ปลายทาง: {endPt[0]}, {endPt[1]}
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/80 dark:border-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                ผู้บันทึก: {route.recorder || "-"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {route.timestamp || "-"}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
          >
            <Navigation className="w-4 h-4" />
            นำทาง
          </a>
          {onViewOnMap && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onViewOnMap(route);
              }}
              className="py-2.5 px-3.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <MapPin className="w-4 h-4" />
              ดูบนแผนที่
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(route);
            }}
            className="py-2.5 px-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
          >
            <Edit3 className="w-4 h-4" />
            แก้ไข
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
