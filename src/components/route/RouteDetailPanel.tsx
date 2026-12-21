"use client";

import { useState } from "react";
import {
  Cable,
  Clock,
  Edit3,
  Ruler,
  Trash2,
  User,
  X,
} from "lucide-react";
import { formatDistance, getCableTypeLabel, getPhaseLabel } from "@/lib/constants";
import { confirmDelete, showErrorAlert, showSuccessAlert } from "@/lib/swal";
import type { RouteItem } from "@/lib/types";

interface RouteDetailPanelProps {
  route: RouteItem;
  onClose: () => void;
  onEdit: (route: RouteItem) => void;
  onDeleted: () => void;
}

export default function RouteDetailPanel({
  route,
  onClose,
  onEdit,
  onDeleted,
}: RouteDetailPanelProps) {
  const [busy, setBusy] = useState(false);

  const handleDelete = async () => {
    const confirmed = await confirmDelete(
      "ยืนยันการลบแนวสายสัญญาณ?",
      `ต้องการลบ "${route.name}" ออกจากระบบใช่หรือไม่?`
    );
    if (!confirmed) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/routes/${encodeURIComponent(route.id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        onDeleted();
        onClose();
        await showSuccessAlert("ลบแนวสายสัญญาณสำเร็จ");
      } else {
        await showErrorAlert("ไม่สามารถลบแนวสายสัญญาณได้");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      style={{ borderColor: route.color || "#f97316" }}
      className="animate-popup-enter w-[300px] sm:w-[340px] flex flex-col rounded-3xl overflow-hidden bg-white dark:bg-slate-900 border-2 shadow-2xl text-slate-900 dark:text-slate-100 font-sans select-text"
    >
      {/* Header */}
      <div className="px-4 pt-3.5 pb-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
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
            <span className="text-[10px] font-mono text-slate-400">{route.id}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 -mt-1 -mr-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 flex items-center justify-center transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <h2 className="mt-2 text-sm font-bold text-slate-900 dark:text-white leading-snug">
          {route.name}
        </h2>
      </div>

      {/* Body */}
      <div className="p-3.5 space-y-2.5">
        {route.details && (
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {route.details}
          </p>
        )}

        <div className="rounded-2xl bg-slate-100 dark:bg-slate-800 p-2.5 space-y-2 border border-slate-200/80 dark:border-slate-700">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">
              <Ruler className="w-3.5 h-3.5 text-sky-500" />
              ระยะทางรวม
            </span>
            <span className="font-bold text-slate-900 dark:text-white">
              {formatDistance(route.lengthMeters)} ({route.path.length} จุด)
            </span>
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1.5 border-t border-slate-200/80 dark:border-slate-700">
            <span className="inline-flex items-center gap-1 truncate">
              <User className="w-3 h-3 shrink-0" />
              {route.recorder || "-"}
            </span>
            <span className="inline-flex items-center gap-1 shrink-0">
              <Clock className="w-3 h-3 shrink-0" />
              {route.timestamp || "-"}
            </span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="px-3.5 pb-3.5 pt-0.5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onEdit(route)}
          disabled={busy}
          className="flex-1 py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 transition"
        >
          <Edit3 className="w-3.5 h-3.5" />
          แก้ไขแนวสาย
        </button>
        <button
          type="button"
          onClick={handleDelete}
          disabled={busy}
          title="ลบแนวสายสัญญาณ"
          className="py-2 px-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-[11px] font-semibold flex items-center gap-1 transition"
        >
          <Trash2 className="w-3.5 h-3.5" />
          ลบ
        </button>
      </div>
    </div>
  );
}
