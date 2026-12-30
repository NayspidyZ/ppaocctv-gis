"use client";

import { FormEvent, useEffect, useState } from "react";
import {
  Camera,
  Crosshair,
  ImagePlus,
  LocateFixed,
  Server,
  Trash2,
  X,
} from "lucide-react";
import MiniLocationPickerMap from "@/components/map/MiniLocationPickerMap";
import { compressImageFile, PHASE_OPTIONS } from "@/lib/constants";
import { confirmDelete, showErrorAlert, showSuccessAlert } from "@/lib/swal";
import type { CameraItem, DeviceType } from "@/lib/types";

interface CameraFormModalProps {
  open: boolean;
  editingCamera: CameraItem | null;
  initialDeviceType?: DeviceType;
  onClose: () => void;
  onSaved: () => void;
}

export default function CameraFormModal({
  open,
  editingCamera,
  initialDeviceType = "cctv",
  onClose,
  onSaved,
}: CameraFormModalProps) {
  const [deviceType, setDeviceType] = useState<DeviceType>("cctv");
  const [deviceId, setDeviceId] = useState("");
  const [locationName, setLocationName] = useState("");
  const [locationDetails, setLocationDetails] = useState("");
  const [phase, setPhase] = useState("53");
  const [gps, setGps] = useState("");
  const [focusSignal, setFocusSignal] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imagePayload, setImagePayload] = useState<{
    base64: string;
    mimeType: string;
    name: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setImagePayload(null);
    setFocusSignal(0);

    if (editingCamera) {
      setDeviceType(editingCamera.type);
      setDeviceId(editingCamera.deviceId);
      setLocationName(editingCamera.locationName);
      setLocationDetails(editingCamera.details || "");
      setPhase(editingCamera.phase || "53");
      setGps(`${editingCamera.lat}, ${editingCamera.lng}`);
      setPreviewUrl(editingCamera.imageUrl || null);
    } else {
      setDeviceType(initialDeviceType);
      setDeviceId("");
      setLocationName("");
      setLocationDetails("");
      setPhase("53");
      setGps("");
      setPreviewUrl(null);
    }
  }, [open, editingCamera, initialDeviceType]);

  if (!open) return null;

  const isCctv = deviceType === "cctv";

  const parsedCoords = (() => {
    const parts = gps.split(",");
    if (parts.length < 2) return { lat: null, lng: null };
    const lat = parseFloat(parts[0].trim());
    const lng = parseFloat(parts[1].trim());
    if (Number.isNaN(lat) || Number.isNaN(lng)) return { lat: null, lng: null };
    return { lat, lng };
  })();

  const hasValidCoords =
    parsedCoords.lat !== null &&
    parsedCoords.lng !== null &&
    (parsedCoords.lat !== 0 || parsedCoords.lng !== 0);

  const handleGetGps = () => {
    if (!navigator.geolocation) {
      setError("อุปกรณ์ไม่รองรับการดึงพิกัด GPS");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGps(`${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`);
        setError(null);
      },
      () => setError("ไม่สามารถดึงพิกัด GPS ปัจจุบันได้ กรุณาอนุญาตสิทธิ์ตำแหน่ง"),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setImagePayload(compressed);
      setPreviewUrl(compressed.base64);
    } catch (err) {
      setError(err instanceof Error ? err.message : "อัปโหลดรูปไม่สำเร็จ");
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const res = await fetch("/api/v1/cameras", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingCamera?.id,
          deviceType,
          deviceId,
          locationName,
          locationDetails,
          phase,
          gps,
          imageBase64: imagePayload?.base64,
          imageMimeType: imagePayload?.mimeType,
          imageName: imagePayload?.name,
        }),
      });

      const json = (await res.json()) as {
        success: boolean;
        error?: { message?: string };
      };

      if (!res.ok || !json.success) {
        setError(json.error?.message || "บันทึกข้อมูลไม่สำเร็จ");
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

  const handleDelete = async () => {
    if (!editingCamera) return;
    const confirmed = await confirmDelete(
      "ยืนยันการลบจุดติดตั้ง?",
      `ต้องการลบ "${editingCamera.deviceId} — ${editingCamera.locationName}" ออกจากระบบใช่หรือไม่?`
    );
    if (!confirmed) return;

    setSaving(true);
    try {
      const res = await fetch(
        `/api/v1/cameras/${encodeURIComponent(editingCamera.id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        onSaved();
        onClose();
        await showSuccessAlert("ลบข้อมูลสำเร็จ");
      } else {
        await showErrorAlert("ลบข้อมูลไม่สำเร็จ", "กรุณาลองใหม่อีกครั้ง");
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
        {/* Header (matched to RouteFormModal) */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isCctv
                  ? "bg-lime-100 dark:bg-lime-950/60 text-lime-600 dark:text-lime-400"
                  : "bg-sky-100 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400"
              }`}
            >
              {isCctv ? <Camera className="w-5 h-5" /> : <Server className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingCamera ? "แก้ไขข้อมูลจุดติดตั้ง" : "เพิ่มจุดติดตั้งใหม่"}
              </h2>
              <p className="text-xs text-slate-400">
                ลากหมุด คลิกบนแผนที่ หรือกดดึง GPS เพื่อกำหนดตำแหน่งจุดติดตั้ง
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {error && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* Map-First Section + GPS Toolbar */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-1 min-w-[220px]">
                <input
                  type="text"
                  required
                  value={gps}
                  onChange={(e) => setGps(e.target.value)}
                  placeholder="พิกัด GPS เช่น 7.890590, 98.398100"
                  className="flex-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-sky-500/40"
                />
                <button
                  type="button"
                  onClick={handleGetGps}
                  title="ดึงพิกัดปัจจุบัน"
                  className="px-2.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-semibold inline-flex items-center gap-1 shadow-xs transition shrink-0"
                >
                  <LocateFixed className="w-3.5 h-3.5" />
                  <span>ดึง GPS</span>
                </button>
              </div>

              {hasValidCoords && (
                <button
                  type="button"
                  onClick={() => setFocusSignal((n) => n + 1)}
                  title="ซูมกลับไปที่หมุด"
                  className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 transition shrink-0"
                >
                  <Crosshair className="w-3.5 h-3.5 text-sky-500" />
                  <span>ไปที่หมุด</span>
                </button>
              )}
            </div>

            <MiniLocationPickerMap
              lat={parsedCoords.lat}
              lng={parsedCoords.lng}
              deviceType={deviceType}
              heightClass="h-60 sm:h-72"
              focusSignal={focusSignal}
              showHint={false}
              onChangeCoords={(newLat, newLng) =>
                setGps(`${newLat.toFixed(6)}, ${newLng.toFixed(6)}`)
              }
            />

            <p className="text-[11px] text-slate-400">
              ลากหมุดหรือคลิก/แตะบนแผนที่เพื่อปรับตำแหน่งพิกัด GPS ได้ทันที (สามารถสลับดูภาพถ่ายดาวเทียมที่มุมขวาบน)
            </p>
          </div>

          {/* Row 1: Device Type + Phase Dropdown */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                ประเภทอุปกรณ์
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDeviceType("cctv")}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                    deviceType === "cctv"
                      ? "bg-lime-500 border-lime-500 text-white shadow-xs"
                      : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  กล้อง CCTV
                </button>
                <button
                  type="button"
                  onClick={() => setDeviceType("node")}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                    deviceType === "node"
                      ? "bg-sky-600 border-sky-600 text-white shadow-xs"
                      : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  <Server className="w-3.5 h-3.5" />
                  ตู้ Node
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                เฟสโครงการ
              </label>
              <select
                value={phase}
                onChange={(e) => setPhase(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold outline-none h-[38px]"
              >
                {PHASE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: Device ID + Location Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                รหัสกล้อง / ตู้ <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={deviceId}
                onChange={(e) => setDeviceId(e.target.value)}
                placeholder="เช่น CAM-001"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:ring-2 focus:ring-sky-500/40"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                ชื่อจุดติดตั้ง <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="เช่น แยกหน้าหาดป่าตอง"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:ring-2 focus:ring-sky-500/40"
              />
            </div>
          </div>

          {/* Row 3: Details (Left) + Photo Upload (Right) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                รายละเอียดสถานที่
              </label>
              <textarea
                rows={4}
                value={locationDetails}
                onChange={(e) => setLocationDetails(e.target.value)}
                placeholder="เช่น เสาไฟฟ้าฝั่งซ้ายหน้าศูนย์บริการนักท่องเที่ยว"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:ring-2 focus:ring-sky-500/40 resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                รูปถ่ายหน้างาน
              </label>
              <div className="space-y-2">
                {previewUrl && (
                  <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt="Preview"
                      className="w-full h-24 object-cover"
                    />
                  </div>
                )}
                <label className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition">
                  <ImagePlus className="w-4 h-4 text-sky-500 shrink-0" />
                  <span>{previewUrl ? "เปลี่ยนรูปภาพ" : "เลือกรูปภาพ / ถ่ายรูปหน้างาน"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFileChange(e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="pt-1 flex gap-2">
            {editingCamera && (
              <button
                type="button"
                disabled={saving}
                onClick={handleDelete}
                className="py-2.5 px-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/60 disabled:opacity-60 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
              >
                <Trash2 className="w-4 h-4" />
                ลบ
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-[2] py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs font-semibold shadow-lg shadow-sky-600/20"
            >
              {saving ? "กำลังบันทึก..." : editingCamera ? "อัปเดตข้อมูล" : "บันทึกจุดติดตั้ง"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
