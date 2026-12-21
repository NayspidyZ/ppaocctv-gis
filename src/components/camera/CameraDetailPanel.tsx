"use client";

import { useState } from "react";
import {
  Camera,
  Check,
  Copy,
  Edit3,
  Eye,
  MapPin,
  Navigation,
  Server,
  Trash2,
  X,
} from "lucide-react";
import { getPhaseLabel } from "@/lib/constants";
import { confirmDelete, showErrorAlert, showSuccessAlert } from "@/lib/swal";
import type { CameraItem } from "@/lib/types";
import CameraFullDetailModal from "./CameraFullDetailModal";

interface CameraDetailPanelProps {
  camera: CameraItem;
  onClose: () => void;
  onEdit: (camera: CameraItem) => void;
  onDeleted: () => void;
}

export default function CameraDetailPanel({
  camera,
  onClose,
  onEdit,
  onDeleted,
}: CameraDetailPanelProps) {
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showFullModal, setShowFullModal] = useState(false);

  const isCctv = camera.type === "cctv";
  const gpsText = `${camera.lat}, ${camera.lng}`;
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${camera.lat},${camera.lng}`;

  const handleCopyGps = async () => {
    try {
      await navigator.clipboard.writeText(gpsText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleDelete = async () => {
    const confirmed = await confirmDelete(
      "ยืนยันการลบจุดติดตั้ง?",
      `ต้องการลบ "${camera.deviceId} — ${camera.locationName}" ออกจากระบบใช่หรือไม่?`
    );
    if (!confirmed) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/cameras/${encodeURIComponent(camera.id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setShowFullModal(false);
        onDeleted();
        onClose();
        await showSuccessAlert("ลบข้อมูลสำเร็จ");
      } else {
        await showErrorAlert("ไม่สามารถลบข้อมูลได้");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveImage = async () => {
    const confirmed = await confirmDelete(
      "ยืนยันการลบรูปภาพ?",
      "ต้องการลบรูปภาพประกอบของจุดนี้ใช่หรือไม่?",
      "ลบรูปภาพ"
    );
    if (!confirmed) return;
    setBusy(true);
    try {
      const res = await fetch(
        `/api/v1/cameras/${encodeURIComponent(camera.id)}/image`,
        { method: "DELETE" }
      );
      if (res.ok) {
        onDeleted();
        await showSuccessAlert("ลบรูปภาพสำเร็จ");
      } else {
        await showErrorAlert("ไม่สามารถลบรูปภาพได้");
      }
    } finally {
      setBusy(false);
    }
  };

  const typeBadge = (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow-xs ${
        isCctv ? "bg-lime-500 text-white" : "bg-sky-600 text-white"
      }`}
    >
      {isCctv ? <Camera className="w-3 h-3" /> : <Server className="w-3 h-3" />}
      {isCctv ? "CCTV" : "Node"}
    </span>
  );

  const phaseBadge = (
    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 shadow-xs">
      {getPhaseLabel(camera.phase)}
    </span>
  );

  const borderAccentClass = isCctv
    ? "border-2 border-lime-500 dark:border-lime-500/80"
    : "border-2 border-sky-500 dark:border-sky-500/80";

  return (
    <>
      <div
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className={`animate-popup-enter w-[300px] sm:w-[340px] flex flex-col rounded-3xl overflow-hidden bg-white dark:bg-slate-900 ${borderAccentClass} shadow-2xl text-slate-900 dark:text-slate-100 font-sans select-text`}
      >
        {/* Top Visual Header */}
        {camera.imageUrl ? (
          <div className="relative h-32 w-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={camera.imageUrl}
              alt={camera.locationName}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-slate-950/40 pointer-events-none" />

            <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
              {typeBadge}
              {phaseBadge}
            </div>

            <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleRemoveImage}
                disabled={busy}
                title="ลบรูปภาพ"
                className="w-7 h-7 rounded-full bg-slate-950/65 hover:bg-rose-600 text-white flex items-center justify-center transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onClose}
                title="ปิด"
                className="w-7 h-7 rounded-full bg-slate-950/65 hover:bg-slate-950/90 text-white flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="absolute bottom-2 left-3 right-3 text-white">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold truncate drop-shadow-xs">
                  {camera.deviceId}
                </h2>
                <span className="text-[10px] font-mono text-white/90 bg-black/40 px-1.5 py-0.5 rounded-md shrink-0">
                  {camera.id}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div
            className={`relative px-4 pt-3.5 pb-3 border-b border-slate-100 dark:border-slate-800 ${
              isCctv
                ? "bg-lime-50/70 dark:bg-lime-950/25"
                : "bg-sky-50/70 dark:bg-sky-950/25"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                {typeBadge}
                {phaseBadge}
                <span className="text-[10px] font-mono text-slate-400">{camera.id}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                title="ปิด"
                className="w-7 h-7 -mt-1 -mr-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 flex items-center justify-center transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <h2 className="mt-2 text-sm font-bold text-slate-900 dark:text-white truncate">
              {camera.deviceId}
            </h2>
          </div>
        )}

        {/* Body Content */}
        <div className="p-3.5 space-y-2.5">
          <div>
            <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 leading-snug line-clamp-2">
              {camera.locationName}
            </div>
            {camera.details && (
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                {camera.details}
              </p>
            )}
          </div>

          {/* GPS Card */}
          <div className="rounded-2xl bg-slate-100 dark:bg-slate-800 p-2.5 flex items-center justify-between gap-2 border border-slate-200/80 dark:border-slate-700">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-200 min-w-0">
              <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span className="font-mono truncate">{gpsText}</span>
            </div>
            <button
              type="button"
              onClick={handleCopyGps}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-[10px] font-semibold text-slate-600 dark:text-slate-200 hover:border-sky-400 transition shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400">คัดลอกแล้ว</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>คัดลอก</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Footer Action Bar */}
        <div className="px-3.5 pb-3.5 pt-0.5 grid grid-cols-[1fr_1fr_auto_auto] gap-1.5">
          <button
            type="button"
            onClick={() => setShowFullModal(true)}
            className="py-2 px-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-semibold flex items-center justify-center gap-1 shadow-sm shadow-sky-600/20 active:scale-[0.98] transition"
          >
            <Eye className="w-3.5 h-3.5" />
            ดูรายละเอียด
          </button>

          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold flex items-center justify-center gap-1 shadow-sm shadow-emerald-600/20 active:scale-[0.98] transition"
          >
            <Navigation className="w-3.5 h-3.5" />
            นำทาง
          </a>

          <button
            type="button"
            onClick={() => onEdit(camera)}
            disabled={busy}
            title="แก้ไข"
            className="py-2 px-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-amber-400 text-slate-700 dark:text-slate-200 text-[11px] font-semibold flex items-center justify-center gap-1 active:scale-[0.98] transition"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleDelete}
            disabled={busy}
            title="ลบจุดติดตั้ง"
            className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/60 active:scale-[0.98] transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Full Details Modal */}
      {showFullModal && (
        <CameraFullDetailModal
          camera={camera}
          onClose={() => setShowFullModal(false)}
          onEdit={onEdit}
        />
      )}
    </>
  );
}
