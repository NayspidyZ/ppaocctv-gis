"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import {
  Camera,
  Check,
  Clock,
  Copy,
  Edit3,
  MapPin,
  Navigation,
  Server,
  User,
  X,
} from "lucide-react";
import { getPhaseLabel } from "@/lib/constants";
import type { CameraItem } from "@/lib/types";

interface CameraFullDetailModalProps {
  camera: CameraItem | null;
  onClose: () => void;
  onEdit: (camera: CameraItem) => void;
  onViewOnMap?: (camera: CameraItem) => void;
}

export default function CameraFullDetailModal({
  camera,
  onClose,
  onEdit,
  onViewOnMap,
}: CameraFullDetailModalProps) {
  const [copied, setCopied] = useState(false);

  if (!camera || typeof document === "undefined") return null;

  const isCctv = camera.type === "cctv";
  const gpsText = `${camera.lat}, ${camera.lng}`;
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${camera.lat},${camera.lng}`;

  const borderAccentClass = isCctv
    ? "border-2 border-lime-500 dark:border-lime-500/80"
    : "border-2 border-sky-500 dark:border-sky-500/80";

  const handleCopyGps = async () => {
    try {
      await navigator.clipboard.writeText(gpsText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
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
        className={`w-full max-w-lg max-h-[90vh] flex flex-col rounded-3xl overflow-hidden bg-white dark:bg-slate-900 ${borderAccentClass} shadow-2xl text-slate-900 dark:text-slate-100`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow-xs ${
                isCctv ? "bg-lime-500 text-white" : "bg-sky-600 text-white"
              }`}
            >
              {isCctv ? <Camera className="w-3 h-3" /> : <Server className="w-3 h-3" />}
              {isCctv ? "CCTV" : "Node"}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 shadow-xs">
              {getPhaseLabel(camera.phase)}
            </span>
            <span className="text-xs font-mono text-slate-400">{camera.id}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {camera.imageUrl ? (
            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={camera.imageUrl}
                alt={camera.locationName}
                className="w-full max-h-72 object-cover"
              />
            </div>
          ) : (
            <div className="h-32 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 flex items-center justify-center text-xs text-slate-400">
              ไม่มีรูปภาพประกอบ
            </div>
          )}

          <div>
            <div className="text-xs font-semibold text-slate-400">รหัสอุปกรณ์</div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {camera.deviceId}
            </h3>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-400">ชื่อจุดติดตั้ง</div>
            <p className="text-sm font-medium text-slate-800 dark:text-slate-100 mt-0.5">
              {camera.locationName}
            </p>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-400">รายละเอียดสถานที่</div>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
              {camera.details || "-"}
            </p>
          </div>

          <div className="rounded-2xl bg-slate-100 dark:bg-slate-800 p-3.5 space-y-2.5 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200">
                <MapPin className="w-4 h-4 text-emerald-500 shrink-0" />
                <span className="font-mono">{gpsText}</span>
              </div>
              <button
                type="button"
                onClick={handleCopyGps}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-xs font-semibold text-slate-600 dark:text-slate-200"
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
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/80 dark:border-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                ผู้บันทึก: {camera.recorder || "-"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {camera.timestamp || "-"}
              </span>
            </div>
          </div>
        </div>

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
                onViewOnMap(camera);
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
              onEdit(camera);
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
